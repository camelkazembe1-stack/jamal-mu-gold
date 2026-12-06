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
      if(category==='DEBTORS RECOVER'){
        add(cashBank,'DR',detail);
        add(debtorAccount,'CR',detail);
      } else if(method==='CREDIT'){
        add(debtorAccount,'DR',detail);
        add(category+' A/C','CR',detail);
      } else {
        add(cashBank,'DR',detail);
        add(category==='LOAN RECEIVED'?(party?party+' — Loan Payable A/C':'Loan Payable A/C'):category+' A/C','CR',detail);
      }
    } else if(group==='OUT'){
      if(category==='CREDITORS RECOVER'){
        add(creditorAccount,'DR',detail);
        add(cashBank,'CR',detail);
      } else if(method==='CREDIT'){
        add(category+' A/C','DR',detail);
        add(creditorAccount,'CR',detail);
      } else {
        add(category+' A/C','DR',detail);
        add(cashBank,'CR',detail);
      }
    } else if(group==='CONTRA'||group==='DEPOSIT'||group==='CASH WITHDRAWAL'){
      const withdrawal=category==='WITHDRAWAL'||category==='CASH WITHDRAWAL'||group==='CASH WITHDRAWAL';
      if(withdrawal){add('Cash A/C','DR');add('Bank A/C','CR');}
      else {add('Bank A/C','DR');add('Cash A/C','CR');}
    }
    return result;
  }

  window.JAMAL_PAGES.ledger = {
    render(main) {
      main.innerHTML=`<section class="ledger-page" aria-label="Ledger">
        <header class="ledger-heading"><h1>Ledger</h1><p class="ledger-status" data-ledger-status role="status" aria-live="polite">Ledger accounts will appear here.</p></header>
        <section class="ledger-summary" aria-label="Ledger totals">
          <article><span>Total Debit</span><strong data-ledger-total-dr>0.00</strong></article>
          <article><span>Total Credit</span><strong data-ledger-total-cr>0.00</strong></article>
          <article><span>Difference</span><strong data-ledger-difference>0.00</strong></article>
          <article><span>Ledger Accounts</span><strong data-ledger-account-count>0</strong></article>
        </section>
        <div class="ledger-account-tools"><input type="search" data-ledger-search placeholder="Search debtors, creditors or accounts..." aria-label="Search ledger accounts"><span data-ledger-match-count></span></div><nav class="ledger-account-tabs" data-ledger-accounts aria-label="Ledger accounts"></nav>
        <section class="ledger-detail">
          <header class="ledger-detail-heading"><h2 data-ledger-account-title>Select a ledger account</h2><p data-ledger-account-balance></p></header>
          <div class="ledger-cashbook">
            <section class="ledger-side ledger-debit-side"><h3>DEBIT (DR)</h3><div class="ledger-table-wrap"><table class="ledger-table"><thead><tr><th>Date</th><th>Details</th><th>Folio</th><th>Amount</th></tr></thead><tbody data-ledger-debit><tr><td colspan="4" class="ledger-empty">No debit entries.</td></tr></tbody><tfoot><tr><th colspan="3">Total Debit</th><th data-ledger-debit-total>0.00</th></tr></tfoot></table></div></section>
            <section class="ledger-side ledger-credit-side"><h3>CREDIT (CR)</h3><div class="ledger-table-wrap"><table class="ledger-table"><thead><tr><th>Date</th><th>Details</th><th>Folio</th><th>Amount</th></tr></thead><tbody data-ledger-credit><tr><td colspan="4" class="ledger-empty">No credit entries.</td></tr></tbody><tfoot><tr><th colspan="3">Total Credit</th><th data-ledger-credit-total>0.00</th></tr></tfoot></table></div></section>
          </div>
          <div class="ledger-closing" aria-live="polite"><span>Difference: <strong data-ledger-account-difference>0.00</strong></span><span>Closing balance: <strong data-ledger-account-closing>0.00</strong></span></div>
        </section>
      </section>`;
      const status=main.querySelector('[data-ledger-status]');
      const tabs=main.querySelector('[data-ledger-accounts]');
      const accountSearch=main.querySelector('[data-ledger-search]');
      const matchCount=main.querySelector('[data-ledger-match-count]');
      const debitBody=main.querySelector('[data-ledger-debit]');
      const creditBody=main.querySelector('[data-ledger-credit]');
      let ledgers=new Map(),active='',accountFilter='';
      const rowMarkup=row=>'<tr><td>'+esc(dateText(row.date))+'</td><td>'+esc(row.detail)+'</td><td>'+esc(row.folio)+'</td><td class="ledger-amount">'+money(row.amount)+'</td></tr>';
      function renderAccount(account){
        active=account;
        const rows=(ledgers.get(account)||[]).slice().sort((a,b)=>(a.date?.getTime()||0)-(b.date?.getTime()||0));
        const drRows=rows.filter(row=>row.side==='DR'),crRows=rows.filter(row=>row.side==='CR');
        const dr=drRows.reduce((sum,row)=>sum+row.amount,0),cr=crRows.reduce((sum,row)=>sum+row.amount,0);
        const diff=Math.abs(dr-cr),net=dr-cr;
        debitBody.innerHTML=drRows.length?drRows.map(rowMarkup).join(''):'<tr><td colspan="4" class="ledger-empty">No debit entries.</td></tr>';
        creditBody.innerHTML=crRows.length?crRows.map(rowMarkup).join(''):'<tr><td colspan="4" class="ledger-empty">No credit entries.</td></tr>';
        main.querySelector('[data-ledger-debit-total]').textContent=money(dr);
        main.querySelector('[data-ledger-credit-total]').textContent=money(cr);
        main.querySelector('[data-ledger-account-title]').textContent=account;
        main.querySelector('[data-ledger-account-balance]').textContent=rows.length+' transaction posting(s)';
        main.querySelector('[data-ledger-account-difference]').textContent=money(diff);
        main.querySelector('[data-ledger-account-closing]').textContent=money(diff)+' '+(net>0?'DR':net<0?'CR':'BALANCED');
        tabs.querySelectorAll('[data-ledger-account]').forEach(button=>button.classList.toggle('is-active',button.dataset.ledgerAccount===account));
      }
      function renderTabs(){
        const names=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b));
        const filtered=names.filter(name=>name.toLocaleLowerCase().includes(accountFilter.toLocaleLowerCase()));
        matchCount.textContent=filtered.length+' of '+names.length+' accounts';
        tabs.innerHTML=filtered.length?filtered.map(name=>'<button type="button" class="ledger-account-tab'+(name===active?' is-active':'')+'" data-ledger-account="'+esc(name)+'">'+esc(name)+'</button>').join(''):'<p class="ledger-empty">No ledger accounts are available yet.</p>';
        tabs.querySelectorAll('[data-ledger-account]').forEach(button=>button.addEventListener('click',()=>renderAccount(button.dataset.ledgerAccount)));
      }
      accountSearch.addEventListener('input',()=>{accountFilter=accountSearch.value.trim();renderTabs();});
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
        main.querySelector('[data-ledger-total-dr]').textContent=money(totalDr);
        main.querySelector('[data-ledger-total-cr]').textContent=money(totalCr);
        main.querySelector('[data-ledger-difference]').textContent=money(Math.abs(totalDr-totalCr));
        main.querySelector('[data-ledger-account-count]').textContent=String(ledgers.size);
        renderTabs();
        const first=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b))[0];
        if(first)renderAccount(first);
        else{
          main.querySelector('[data-ledger-account-title]').textContent='No ledger accounts';
          main.querySelector('[data-ledger-account-balance]').textContent='';
          debitBody.innerHTML='<tr><td colspan="4" class="ledger-empty">No saved debit entries.</td></tr>';
          creditBody.innerHTML='<tr><td colspan="4" class="ledger-empty">No saved credit entries.</td></tr>';
        }
        status.textContent=records.length+' saved transaction(s) processed.';
      }
      Promise.resolve().then(async()=>{
        if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw new Error('Transaction service is not ready.');
        const records=await window.JAMAL.getBusinessTransactions();
        if(!main.isConnected)return;
        load(Array.isArray(records)?records:[]);
      }).catch(error=>{
        if(!main.isConnected)return;
        status.textContent=error.message||'Could not load ledger transactions.';
        debitBody.innerHTML='<tr><td colspan="4" class="ledger-empty">Ledger records could not be loaded.</td></tr>';
        creditBody.innerHTML='<tr><td colspan="4" class="ledger-empty">Ledger records could not be loaded.</td></tr>';
      });
    }
  };
})();
