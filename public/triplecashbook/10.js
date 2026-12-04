'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.tripleCashBook = {
    render(main) {
      main.innerHTML = `
        <section class="triple-cash-book-page" aria-label="Triple Column Cash Book">
          <div class="triple-cash-book-heading"><h1>Triple Column Cash Book</h1><p data-triple-status role="status" aria-live="polite"></p></div>
          <div class="triple-cash-book-table-wrap"><table class="triple-cash-book-table">
            <thead>
              <tr><th colspan="6" class="triple-side-heading triple-dr">DR — RECEIPTS</th><th colspan="6" class="triple-side-heading triple-cr">CR — PAYMENTS</th></tr>
              <tr><th>Date</th><th>Details</th><th>Folio</th><th>Discount Allowed</th><th>Cash</th><th>Bank</th><th>Date</th><th>Details</th><th>Folio</th><th>Discount Received</th><th>Cash</th><th>Bank</th></tr>
            </thead>
            <tbody data-triple-body><tr><td colspan="12" class="triple-empty">No transactions yet.</td></tr></tbody><tfoot data-triple-foot></tfoot>
          </table></div>
        </section>`;
      const status=main.querySelector('[data-triple-status]'), body=main.querySelector('[data-triple-body]'), foot=main.querySelector('[data-triple-foot]');
      const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const dateOf=v=>{if(!v)return null;const d=typeof v.toDate==='function'?v.toDate():new Date(v);return Number.isNaN(d.getTime())?null:d;};
      const dateText=d=>d?d.toLocaleDateString():'—';
      const money=v=>Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
      const empty=()=>'<td></td>'.repeat(6);
      const side=row=>row?'<td>'+esc(dateText(row.date))+'</td><td>'+esc(row.details)+'</td><td class="triple-folio">'+esc(row.folio)+'</td><td class="triple-money">'+(row.discount?esc(money(row.discount)):'')+'</td><td class="triple-money">'+(row.cash?esc(money(row.cash)):'')+'</td><td class="triple-money">'+(row.bank?esc(money(row.bank)):'')+'</td>':empty();
      function renderBook(records){
        const sorted=records.map(r=>({...r,bookDate:dateOf(r.createdAt)})).sort((a,b)=>(a.bookDate?.getTime()||0)-(b.bookDate?.getTime()||0));
        const debit=[],credit=[],folios=new Map();let nextFolio=1;
        sorted.forEach(r=>{
          const group=String(r.group||'').trim().toUpperCase(),method=String(r.method||'').trim().toUpperCase(),category=String(r.category||'').trim().toUpperCase(),amount=Number(r.amount);
          if(!Number.isFinite(amount)||amount<=0)return;
          const name=String(r.category||r.name||r.description||'Transaction').trim(),key=name.toLocaleLowerCase();
          if(!folios.has(key))folios.set(key,String(nextFolio++));
          const base={date:r.bookDate,details:name,folio:folios.get(key)},row=(discount,cash,bank)=>({...base,discount,cash,bank});
          if(category==='DISCOUNTS ALLOWED'||category==='DISCOUNT ALLOWED'){debit.push(row(amount,0,0));return;}
          if(category==='DISCOUNT RECEIVED'||category==='DISCOUNTS RECEIVED'){credit.push(row(amount,0,0));return;}
          if(method==='CREDIT')return;
          if(group==='IN'&&method==='CASH')debit.push(row(0,amount,0));
          else if(group==='IN'&&method==='BANK')debit.push(row(0,0,amount));
          else if(group==='OUT'&&method==='CASH')credit.push(row(0,amount,0));
          else if(group==='OUT'&&method==='BANK')credit.push(row(0,0,amount));
          else if(group==='CONTRA'||group==='DEPOSIT'||group==='CASH WITHDRAWAL'){
            const withdrawal=group==='CASH WITHDRAWAL'||category==='WITHDRAWAL'||category==='CASH WITHDRAWAL';
            if(withdrawal){debit.push(row(0,amount,0));credit.push(row(0,0,amount));}
            else{debit.push(row(0,0,amount));credit.push(row(0,amount,0));}
          }
        });
        const sum=(rows,key)=>rows.reduce((s,r)=>s+Number(r[key]||0),0);
        const totals={dd:sum(debit,'discount'),cd:sum(credit,'discount'),dc:sum(debit,'cash'),cc:sum(credit,'cash'),db:sum(debit,'bank'),cb:sum(credit,'bank')};
        const last=sorted.reduce((v,r)=>r.bookDate&&(!v||r.bookDate>v)?r.bookDate:v,null),next=last?new Date(last.getFullYear(),last.getMonth(),last.getDate()+1):null;
        const cashDiff=Math.abs(totals.dc-totals.cc),bankDiff=Math.abs(totals.db-totals.cb),cashCd=totals.dc>=totals.cc?'credit':'debit',bankCd=totals.db>=totals.cb?'credit':'debit';
        if(cashDiff>0)(cashCd==='debit'?debit:credit).push({date:last,details:'Balance',folio:'C/D',discount:0,cash:cashDiff,bank:0});
        if(bankDiff>0)(bankCd==='debit'?debit:credit).push({date:last,details:'Balance',folio:'C/D',discount:0,cash:0,bank:bankDiff});
        body.innerHTML=Array.from({length:Math.max(debit.length,credit.length,1)},(_,i)=>'<tr>'+side(debit[i])+side(credit[i])+'</tr>').join('');
        const dct=totals.dc+(cashCd==='debit'?cashDiff:0),cct=totals.cc+(cashCd==='credit'?cashDiff:0),dbt=totals.db+(bankCd==='debit'?bankDiff:0),cbt=totals.cb+(bankCd==='credit'?bankDiff:0);
        const total='<tr class="triple-total"><td></td><td><strong>TOTAL</strong></td><td></td><td class="triple-money"><strong>'+money(totals.dd)+'</strong></td><td class="triple-money"><strong>'+money(dct)+'</strong></td><td class="triple-money"><strong>'+money(dbt)+'</strong></td><td></td><td><strong>TOTAL</strong></td><td></td><td class="triple-money"><strong>'+money(totals.cd)+'</strong></td><td class="triple-money"><strong>'+money(cct)+'</strong></td><td class="triple-money"><strong>'+money(cbt)+'</strong></td></tr>';
        const balances=[];
        if(cashDiff>0){const x={date:next,details:'Balance',folio:'B/D',discount:0,cash:cashDiff,bank:0};balances.push(cashCd==='credit'?{d:x}:{c:x});}
        if(bankDiff>0){const x={date:next,details:'Balance',folio:'B/D',discount:0,cash:0,bank:bankDiff};balances.push(bankCd==='credit'?{d:x}:{c:x});}
        foot.innerHTML=total+balances.map(x=>'<tr class="triple-balance">'+side(x.d)+side(x.c)+'</tr>').join('');
        status.textContent=debit.length+' debit and '+credit.length+' credit entries. Cash and Bank balances are carried forward separately; discount totals are shown separately.';
      }
      async function load(){try{if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw new Error('Transaction service is not ready.');renderBook(await window.JAMAL.getBusinessTransactions());}catch(e){status.textContent=e.message||'Could not load the Triple Column Cash Book.';body.innerHTML='<tr><td colspan="12" class="triple-empty">Triple Column Cash Book could not be loaded.</td></tr>';foot.innerHTML='';}}
      load();
    }
  };
})();