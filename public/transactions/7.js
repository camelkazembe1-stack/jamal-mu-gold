'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.doubleCashBook = {
    render(main) {
      main.innerHTML = '<section class="double-cash-book-page" aria-label="Double Column Cash Book"><div class="double-cash-book-heading"><h1>Double Column Cash Book</h1><p data-double-book-status role="status" aria-live="polite"></p></div><div class="double-cash-book-table-wrap"><table class="double-cash-book-table"><thead><tr><th colspan="5" class="double-book-dr">DR — MONEY IN</th><th colspan="5" class="double-book-cr">CR — MONEY OUT</th></tr><tr><th>Date</th><th>Details</th><th>Folio</th><th>Cash</th><th>Bank</th><th>Date</th><th>Details</th><th>Folio</th><th>Cash</th><th>Bank</th></tr></thead><tbody data-double-book-body><tr><td colspan="10" class="double-book-empty">No transactions yet.</td></tr></tbody><tfoot data-double-book-foot></tfoot></table></div></section>';
      const status = main.querySelector('[data-double-book-status]');
      const body = main.querySelector('[data-double-book-body]');
      const foot = main.querySelector('[data-double-book-foot]');
      const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const dateOf = v => { if (!v) return null; const d = typeof v.toDate === 'function' ? v.toDate() : new Date(v); return Number.isNaN(d.getTime()) ? null : d; };
      const day = d => d ? new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime() : 0;
      const dateText = d => d ? d.toLocaleDateString() : '—';
      const money = v => Number(v || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
      const blankSide = () => '<td></td><td></td><td></td><td></td><td></td>';
      function side(row) {
        if (!row) return blankSide();
        return '<td>'+esc(dateText(row.date))+'</td><td>'+esc(row.details)+'</td><td class="double-book-folio">'+esc(row.folio)+'</td><td class="double-book-money">'+(row.column==='CASH'?esc(money(row.amount)):'')+'</td><td class="double-book-money">'+(row.column==='BANK'?esc(money(row.amount)):'')+'</td>';
      }
      function balanceSide(cashRow, bankRow) {
        const row = cashRow || bankRow;
        if (!row) return blankSide();
        return '<td>'+esc(dateText(row.date))+'</td><td>Balance</td><td class="double-book-folio">B/D</td><td class="double-book-money">'+(cashRow?esc(money(cashRow.amount)):'')+'</td><td class="double-book-money">'+(bankRow?esc(money(bankRow.amount)):'')+'</td>';
      }
      function render(records) {
        const rows = records.map(r=>({...r,bookDate:dateOf(r.createdAt)}))
          .filter(r=>['CASH','BANK'].includes(String(r.method||'').trim().toUpperCase()))
          .sort((a,b)=>(day(a.bookDate)-day(b.bookDate))||((a.bookDate?.getTime()||0)-(b.bookDate?.getTime()||0)));
        const dr=[],cr=[],folios=new Map(); let next=1;
        let cashIn=0,cashOut=0,bankIn=0,bankOut=0,ci=0,co=0,bi=0,bo=0;
        rows.forEach(r=>{
          const group=String(r.group||'').trim().toUpperCase(), method=String(r.method||'').trim().toUpperCase(), amount=Number(r.amount);
          if (!Number.isFinite(amount)||amount<0) return;
          const isDr=group==='IN', isCr=['OUT','CONTRA','CASH WITHDRAWAL'].includes(group);
          if (!isDr&&!isCr) return;
          const name=String(r.category||r.name||r.description||'Transaction').trim(), key=name.toLocaleLowerCase();
          if (!folios.has(key)) folios.set(key,String(next++));
          (isDr?dr:cr).push({date:r.bookDate,details:name,folio:folios.get(key),amount,column:method});
          if(method==='CASH'&&isDr){cashIn+=amount;ci++} if(method==='CASH'&&isCr){cashOut+=amount;co++}
          if(method==='BANK'&&isDr){bankIn+=amount;bi++} if(method==='BANK'&&isCr){bankOut+=amount;bo++}
        });
        const cashDiff=Math.abs(cashIn-cashOut), bankDiff=Math.abs(bankIn-bankOut);
        const last=rows.reduce((latest,r)=>!r.bookDate?latest:(!latest||r.bookDate>latest?r.bookDate:latest),null);
        const nextDate=last?new Date(last.getFullYear(),last.getMonth(),last.getDate()+1):null;
        const cashCdSide=cashIn<cashOut?'dr':'cr', bankCdSide=bankIn<bankOut?'dr':'cr';
        if(cashDiff>0)(cashCdSide==='dr'?dr:cr).push({date:last,details:'Balance',folio:'C/D',amount:cashDiff,column:'CASH'});
        if(bankDiff>0)(bankCdSide==='dr'?dr:cr).push({date:last,details:'Balance',folio:'C/D',amount:bankDiff,column:'BANK'});
        body.innerHTML=Array.from({length:Math.max(dr.length,cr.length,1)},(_,i)=>'<tr>'+side(dr[i])+side(cr[i])+'</tr>').join('');
        const drCash=cashIn+(cashCdSide==='dr'?cashDiff:0), crCash=cashOut+(cashCdSide==='cr'?cashDiff:0);
        const drBank=bankIn+(bankCdSide==='dr'?bankDiff:0), crBank=bankOut+(bankCdSide==='cr'?bankDiff:0);
        const total='<tr class="double-book-total"><td></td><td><strong>TOTAL</strong></td><td></td><td><strong>'+money(drCash)+'</strong></td><td><strong>'+money(drBank)+'</strong></td><td></td><td><strong>TOTAL</strong></td><td></td><td><strong>'+money(crCash)+'</strong></td><td><strong>'+money(crBank)+'</strong></td></tr>';
        const cashBdSide=cashCdSide==='dr'?'cr':'dr', bankBdSide=bankCdSide==='dr'?'cr':'dr';
        const cashBd=cashDiff?{date:nextDate,amount:cashDiff}:null, bankBd=bankDiff?{date:nextDate,amount:bankDiff}:null;
        const bdDr=balanceSide(cashBd&&cashBdSide==='dr'?cashBd:null,bankBd&&bankBdSide==='dr'?bankBd:null);
        const bdCr=balanceSide(cashBd&&cashBdSide==='cr'?cashBd:null,bankBd&&bankBdSide==='cr'?bankBd:null);
        const hasBd=cashBd||bankBd;
        foot.innerHTML=total+(hasBd?'<tr class="double-book-balance">'+bdDr+bdCr+'</tr>':'');
        status.textContent=ci+' cash money-in, '+co+' cash money-out, '+bi+' bank money-in, '+bo+' bank money-out record(s).';
      }
      async function load(){
        try{
          if(!window.JAMAL||!window.JAMAL.getBusinessTransactions)throw new Error('Transaction service is not ready. Please try again.');
          const records=await window.JAMAL.getBusinessTransactions(); render(records);
        }catch(error){status.textContent=error.message||'Could not load the Double Column Cash Book.';body.innerHTML='<tr><td colspan="10" class="double-book-empty">Double Column Cash Book could not be loaded.</td></tr>';foot.innerHTML='';}
      }
      load();
    }
  };
})();