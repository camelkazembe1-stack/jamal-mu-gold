'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => Number(value || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const dateOf = value => { const d = value && typeof value.toDate === 'function' ? value.toDate() : value ? new Date(value) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };
  const dateText = value => value ? value.toLocaleDateString() : '—';
  const key = value => String(value || '').trim().toUpperCase();

  function postings(record, folio) {
    const group=key(record.group), category=key(record.category), method=key(record.method);
    const amount=Number(record.amount);
    if(!Number.isFinite(amount)||amount<=0)return [];
    const party=String(record.counterpartyName||record.name||'').trim();
    const detail=String(record.description||party||category||'Transaction').trim();
    const date=dateOf(record.createdAt);
    const result=[];
    const add=(account,side,label)=>result.push({account,side,amount,date,detail:label||detail,folio});
    const cashBank=method==='BANK'?'Bank A/C':'Cash A/C';
    const debtorAccount=party?party+' — Debtor A/C':'Debtors Control A/C';
    const creditorAccount=party?party+' — Creditor A/C':'Creditors Control A/C';
    if(group==='IN'){
      if(category==='DEBTORS RECOVER'){add(cashBank,'DR',detail);add(debtorAccount,'CR',detail);}
      else if(method==='CREDIT'){add(debtorAccount,'DR',detail);add(category+' A/C','CR',detail);}
      else {add(cashBank,'DR',detail);add(category==='LOAN RECEIVED'?(party?party+' — Loan Payable A/C':'Loan Payable A/C'):category+' A/C','CR',detail);}
    } else if(group==='OUT'){
      if(category==='CREDITORS RECOVER'){add(creditorAccount,'DR',detail);add(cashBank,'CR',detail);}
      else if(method==='CREDIT'){add(category+' A/C','DR',detail);add(creditorAccount,'CR',detail);}
      else {add(category+' A/C','DR',detail);add(cashBank,'CR',detail);}
    } else if(group==='CONTRA'||group==='DEPOSIT'||group==='CASH WITHDRAWAL'){
      const withdrawal=category==='WITHDRAWAL'||category==='CASH WITHDRAWAL'||group==='CASH WITHDRAWAL';
      if(withdrawal){add('Cash A/C','DR');add('Bank A/C','CR');}
      else {add('Bank A/C','DR');add('Cash A/C','CR');}
    }
    return result;
  }

  window.JAMAL_ACCOUNTING = window.JAMAL_ACCOUNTING || {};
  window.JAMAL_ACCOUNTING.postings = postings;

  window.JAMAL_PAGES.ledger = {
    render(main) {
      main.innerHTML=`<section class="ledger-page" aria-label="Ledger">
        <div class="ledger-heading"><h1>Ledger</h1><p class="ledger-status" data-ledger-status role="status" aria-live="polite">Ledger accounts will appear here.</p></div>
        <nav class="ledger-account-tabs" data-ledger-accounts aria-label="Ledger accounts"></nav>
        <div class="ledger-account-tools"><input type="search" data-ledger-search placeholder="Search ledger accounts..." aria-label="Search ledger accounts"><span data-ledger-match-count></span></div>
        <div class="ledger-table-wrap"><table class="ledger-table">
          <thead><tr><th colspan="4" class="ledger-side-heading ledger-dr-heading">DR — DEBIT</th><th colspan="4" class="ledger-side-heading ledger-cr-heading">CR — CREDIT</th></tr>
          <tr><th>Date</th><th>Details</th><th>Folio</th><th>Amount</th><th>Date</th><th>Details</th><th>Folio</th><th>Amount</th></tr></thead>
          <tbody data-ledger-body><tr><td colspan="8" class="ledger-empty">Select a ledger account.</td></tr></tbody>
          <tfoot data-ledger-foot></tfoot>
        </table></div>
        <div class="ledger-status ledger-balance-summary" data-ledger-balance-summary aria-live="polite"></div>
      </section>`;
      const status=main.querySelector('[data-ledger-status]');
      const tabs=main.querySelector('[data-ledger-accounts]');
      const search=main.querySelector('[data-ledger-search]');
      const matchCount=main.querySelector('[data-ledger-match-count]');
      const body=main.querySelector('[data-ledger-body]');
      const foot=main.querySelector('[data-ledger-foot]');
      const balanceSummary=main.querySelector('[data-ledger-balance-summary]');
      let ledgers=new Map(),active='',filter='';
      const renderSide=row=>row
        ? '<td>'+esc(dateText(row.date))+'</td><td>'+esc(row.detail||'')+'</td><td class="ledger-folio">'+esc(row.folio||'')+'</td><td class="ledger-amount">'+money(row.amount)+'</td>'
        : '<td></td><td></td><td></td><td></td>';
      function renderAccount(account){
        active=account;
        const rows=(ledgers.get(account)||[]).slice().sort((a,b)=>(a.date?.getTime()||0)-(b.date?.getTime()||0));
        const debit=rows.filter(row=>row.side==='DR');
        const credit=rows.filter(row=>row.side==='CR');
        const totalDebit=debit.reduce((sum,row)=>sum+row.amount,0);
        const totalCredit=credit.reduce((sum,row)=>sum+row.amount,0);
        const difference=Math.abs(totalDebit-totalCredit);
        const cdSide=totalDebit<totalCredit?'debit':'credit';
        const bdSide=cdSide==='debit'?'credit':'debit';
        const lastDate=rows.reduce((latest,row)=>row.date&&(!latest||row.date>latest)?row.date:latest,null);
        const nextDate=lastDate?new Date(lastDate.getFullYear(),lastDate.getMonth(),lastDate.getDate()+1):null;
        const cd=difference>0?{date:lastDate,detail:'Balance',folio:'C/D',amount:difference}:null;
        const bd=difference>0?{date:nextDate,detail:'Balance',folio:'B/D',amount:difference}:null;
        const debitRows=debit.slice(),creditRows=credit.slice();
        if(cd&&cdSide==='debit')debitRows.push(cd);
        if(cd&&cdSide==='credit')creditRows.push(cd);
        const rowCount=Math.max(debitRows.length,creditRows.length,1);
        body.innerHTML=Array.from({length:rowCount},(_,index)=>'<tr>'+renderSide(debitRows[index])+renderSide(creditRows[index])+'</tr>').join('');
        const balancedDebit=totalDebit+(cdSide==='debit'?difference:0);
        const balancedCredit=totalCredit+(cdSide==='credit'?difference:0);
        foot.innerHTML='<tr class="ledger-total-row"><td></td><td><strong>TOTAL</strong></td><td></td><td class="ledger-amount"><strong>'+money(balancedDebit)+'</strong></td><td></td><td><strong>TOTAL</strong></td><td></td><td class="ledger-amount"><strong>'+money(balancedCredit)+'</strong></td></tr>'+
          (bd?'<tr class="ledger-balance-row">'+(bdSide==='debit'?renderSide(bd):'<td></td><td></td><td></td><td></td>')+(bdSide==='credit'?renderSide(bd):'<td></td><td></td><td></td><td></td>')+'</tr>':'');
        balanceSummary.textContent='Account: '+account+' · Debit: '+money(totalDebit)+' · Credit: '+money(totalCredit)+' · Difference: '+money(difference)+' · Closing balance: '+money(difference)+' '+(totalDebit>totalCredit?'DR':totalCredit>totalDebit?'CR':'BALANCED');
        tabs.querySelectorAll('[data-ledger-account]').forEach(button=>button.classList.toggle('is-active',button.dataset.ledgerAccount===account));
      }
      function renderTabs(){
        const names=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b));
        const filtered=names.filter(name=>name.toLocaleLowerCase().includes(filter.toLocaleLowerCase()));
        matchCount.textContent=filtered.length+' of '+names.length+' accounts';
        tabs.innerHTML=filtered.length?filtered.map(name=>'<button type="button" class="ledger-account-tab'+(name===active?' is-active':'')+'" data-ledger-account="'+esc(name)+'">'+esc(name)+'</button>').join(''):'<p class="ledger-empty">No ledger accounts found.</p>';
        tabs.querySelectorAll('[data-ledger-account]').forEach(button=>button.addEventListener('click',()=>renderAccount(button.dataset.ledgerAccount)));
      }
      search.addEventListener('input',()=>{filter=search.value.trim();renderTabs();});
      function load(records){
        ledgers=new Map();let folio=0,totalDr=0,totalCr=0;
        records.slice().sort((a,b)=>(dateOf(a.createdAt)?.getTime()||0)-(dateOf(b.createdAt)?.getTime()||0)).forEach(record=>{
          folio+=1;
          postings(record,String(folio)).forEach(entry=>{
            if(!ledgers.has(entry.account))ledgers.set(entry.account,[]);
            ledgers.get(entry.account).push(entry);
            if(entry.side==='DR')totalDr+=entry.amount;else totalCr+=entry.amount;
          });
        });
        renderTabs();
        const first=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b))[0];
        if(first)renderAccount(first);
        else {body.innerHTML='<tr><td colspan="8" class="ledger-empty">No saved transactions available for the ledger.</td></tr>';foot.innerHTML='';balanceSummary.textContent='';}
        status.textContent=records.length+' saved transaction(s) processed. Total postings: DR '+money(totalDr)+' / CR '+money(totalCr)+'.';
      }
      Promise.resolve().then(async()=>{
        if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw new Error('Transaction service is not ready.');
        const records=await window.JAMAL.getBusinessTransactions();
        if(!main.isConnected)return;
        load(Array.isArray(records)?records:[]);
      }).catch(error=>{
        if(!main.isConnected)return;
        status.textContent=error.message||'Could not load ledger transactions.';
        body.innerHTML='<tr><td colspan="8" class="ledger-empty">Ledger records could not be loaded.</td></tr>';foot.innerHTML='';
      });
    }
  };
})();
