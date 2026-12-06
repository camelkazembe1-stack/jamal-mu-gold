'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => Number(value || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const dateOf = value => { const d = value && typeof value.toDate === 'function' ? value.toDate() : value ? new Date(value) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };
  const dateText = value => value ? value.toLocaleDateString() : '—';
  const key = value => String(value || '').trim().toUpperCase();
  function postings(record, folio) {
    const group = key(record.group), category = key(record.category), method = key(record.method);
    const amount = Number(record.amount);
    if (!Number.isFinite(amount) || amount <= 0) return [];
    const detail = String(record.description || record.counterpartyName || category || 'Transaction').trim();
    const date = dateOf(record.createdAt);
    const result = [];
    const add = (account, side, label) => result.push({account,side,amount,date,detail:label || detail,folio});
    const settlementAccount = method === 'BANK' ? 'Bank A/C' : method === 'CREDIT' ? (group === 'OUT' ? 'Creditors A/C' : 'Debtors A/C') : 'Cash A/C';
    if (group === 'IN') {
      if (category === 'DEBTORS RECOVER') {
        add(settlementAccount,'DR',detail); add('Debtors A/C','CR',detail);
      } else {
        add(settlementAccount,'DR',detail); add(category === 'LOAN RECEIVED' ? 'Loan Payable A/C' : category + ' A/C','CR',detail);
      }
    } else if (group === 'OUT') {
      if (category === 'CREDITORS RECOVER') {
        add('Creditors A/C','DR',detail); add(settlementAccount,'CR',detail);
      } else {
        add(category + ' A/C','DR',detail); add(settlementAccount,'CR',detail);
      }
    } else if (group === 'CONTRA' || group === 'DEPOSIT' || group === 'CASH WITHDRAWAL') {
      const withdrawal = category === 'WITHDRAWAL' || category === 'CASH WITHDRAWAL' || group === 'CASH WITHDRAWAL';
      if (withdrawal) { add('Cash A/C','DR',detail); add('Bank A/C','CR',detail); }
      else { add('Bank A/C','DR',detail); add('Cash A/C','CR',detail); }
    }
    return result;
  }
  window.JAMAL_PAGES.ledger = {
    render(main) {
      main.innerHTML = `<section class="ledger-page" aria-label="Ledger">
        <header class="ledger-heading"><div><h1>Ledger</h1><p>Account-wise debit and credit records from your saved transactions.</p></div><p class="ledger-status" data-ledger-status role="status" aria-live="polite">Loading transactions...</p></header>
        <section class="ledger-summary"><article><span>Total Debit (all accounts)</span><strong data-ledger-total-dr>0.00</strong></article><article><span>Total Credit (all accounts)</span><strong data-ledger-total-cr>0.00</strong></article><article><span>Ledger Accounts</span><strong data-ledger-account-count>0</strong></article></section>
        <section class="ledger-workspace"><aside class="ledger-account-panel"><h2>Accounts</h2><input type="search" data-ledger-search placeholder="Search account..." aria-label="Search ledger accounts"><div data-ledger-accounts class="ledger-account-list"></div></aside>
        <section class="ledger-detail"><div class="ledger-detail-heading"><div><h2 data-ledger-account-title>Select an account</h2><p data-ledger-account-balance></p></div><label>Account<select data-ledger-select aria-label="Select ledger account"></select></label></div>
        <div class="ledger-table-wrap"><table class="ledger-table"><thead><tr><th>Date</th><th>Details</th><th>Folio</th><th>Debit (DR)</th><th>Credit (CR)</th><th>Balance</th></tr></thead><tbody data-ledger-body><tr><td colspan="6" class="ledger-empty">No ledger entries yet.</td></tr></tbody><tfoot data-ledger-foot></tfoot></table></div></section></section></section>`;
      const status=main.querySelector('[data-ledger-status]'),list=main.querySelector('[data-ledger-accounts]'),search=main.querySelector('[data-ledger-search]'),select=main.querySelector('[data-ledger-select]'),body=main.querySelector('[data-ledger-body]'),foot=main.querySelector('[data-ledger-foot]');
      let ledgers=new Map(),active='';
      function renderAccount(account) {
        active=account; const rows=(ledgers.get(account)||[]).slice().sort((a,b)=>(a.date?.getTime()||0)-(b.date?.getTime()||0));
        let dr=0,cr=0;
        const markup=rows.map(row=>{if(row.side==='DR')dr+=row.amount;else cr+=row.amount;const net=dr-cr;const balance=Math.abs(net);return '<tr><td>'+esc(dateText(row.date))+'</td><td>'+esc(row.detail)+'</td><td>'+esc(row.folio)+'</td><td class="ledger-dr">'+(row.side==='DR'?money(row.amount):'—')+'</td><td class="ledger-cr">'+(row.side==='CR'?money(row.amount):'—')+'</td><td>'+money(balance)+' <span class="ledger-balance-side">'+(net>0?'DR':net<0?'CR':'—')+'</span></td></tr>';}).join('');
        const net=dr-cr;
        main.querySelector('[data-ledger-account-title]').textContent=account;
        main.querySelector('[data-ledger-account-balance]').textContent='Closing balance: '+money(Math.abs(net))+' '+(net>0?'DR':net<0?'CR':'BALANCED')+' · '+rows.length+' entry/entries';
        body.innerHTML=markup||'<tr><td colspan="6" class="ledger-empty">No entries for this account.</td></tr>';
        foot.innerHTML='<tr><th colspan="3">TOTAL</th><th>'+money(dr)+'</th><th>'+money(cr)+'</th><th>'+money(Math.abs(net))+' '+(net>0?'DR':net<0?'CR':'—')+'</th></tr>';
        list.querySelectorAll('[data-ledger-account]').forEach(button=>button.classList.toggle('is-active',button.dataset.ledgerAccount===account));
        select.value=account;
      }
      function renderAccounts(filter='') {
        const names=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b));
        const filtered=names.filter(name=>name.toLowerCase().includes(filter.toLowerCase()));
        list.innerHTML=filtered.length?filtered.map(name=>'<button type="button" class="ledger-account-button'+(name===active?' is-active':'')+'" data-ledger-account="'+esc(name)+'"><span>'+esc(name)+'</span><small>'+ledgers.get(name).length+' entries</small></button>').join(''):'<p class="ledger-empty">No matching accounts.</p>';
        list.querySelectorAll('[data-ledger-account]').forEach(button=>button.addEventListener('click',()=>renderAccount(button.dataset.ledgerAccount)));
      }
      function load(records) {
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
        main.querySelector('[data-ledger-account-count]').textContent=String(ledgers.size);
        renderAccounts();const first=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b))[0];
        select.innerHTML=[...ledgers.keys()].sort((a,b)=>a.localeCompare(b)).map(name=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join('');
        if(first)renderAccount(first);else{main.querySelector('[data-ledger-account-title]').textContent='No ledger accounts';body.innerHTML='<tr><td colspan="6" class="ledger-empty">No saved transactions are available to post to the ledger.</td></tr>';foot.innerHTML='';}
        status.textContent=records.length+' saved transaction(s) processed. Debit and credit postings are balanced from each transaction.';
      }
      search.addEventListener('input',()=>renderAccounts(search.value));
      select.addEventListener('change',()=>{if(select.value)renderAccount(select.value);});
      Promise.resolve().then(async()=>{if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw new Error('Transaction service is not ready.');const records=await window.JAMAL.getBusinessTransactions();if(!main.isConnected)return;load(Array.isArray(records)?records:[]);}).catch(error=>{if(!main.isConnected)return;status.textContent=error.message||'Could not load ledger transactions.';body.innerHTML='<tr><td colspan="6" class="ledger-empty">Ledger records could not be loaded.</td></tr>';});
    }
  };
})();