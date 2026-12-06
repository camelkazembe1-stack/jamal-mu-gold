'use strict';
(() => {
  window.JAMAL_PAGES=window.JAMAL_PAGES||{};
  const EPS=0.000001, clean=s=>String(s||'').replace(/\s*A\/C\s*$/i,'').trim().toUpperCase();
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const nz=n=>Math.abs(Number(n)||0)>EPS;
  const matches=(name,aliases)=>aliases.some(a=>name===a||name.startsWith(a+' ')||name.startsWith(a+' —'));
  const balance=(map,aliases,side)=>{let n=0;map.forEach((v,k)=>{if(matches(k,aliases))n+=side==='DR'?v.dr-v.cr:v.cr-v.dr;});return Math.max(0,n);};
  const assets=[
    {title:'A. NON-CURRENT ASSETS',items:[
      ['Land and Buildings',['LAND','BUILDINGS']],['Plant and Machinery',['PLANT','MACHINERY']],
      ['Motor Vehicles',['MOTOR VEHICLES','VEHICLES']],['Furniture and Fittings',['FURNITURE','FITTINGS']],
      ['Equipment and Computers',['EQUIPMENT','COMPUTERS']],['Intangible Assets',['INTANGIBLE ASSETS','GOODWILL','PATENTS','SOFTWARE']]]},
    {title:'B. CURRENT ASSETS',items:[
      ['Cash in Hand',['CASH']],['Bank',['BANK']],['Debtors / Trade Receivables',['DEBTORS','TRADE RECEIVABLES']],
      ['Inventory / Stock',['INVENTORY','STOCK']],['Prepayments',['PREPAID','PREPAYMENTS']],
      ['Accrued Income',['ACCRUED INCOME']],['Other Receivables',['OTHER RECEIVABLES']]]}
  ];
  const debts=[
    {title:'B. NON-CURRENT LIABILITIES',items:[
      ['Loans Payable',['LOAN PAYABLE','LOANS PAYABLE','LOAN RECEIVED','BANK LOAN','BORROWINGS']]]},
    {title:'C. CURRENT LIABILITIES',items:[
      ['Creditors / Trade Payables',['CREDITORS','TRADE PAYABLES']],['Accrued Expenses',['ACCRUED EXPENSES','EXPENSES PAYABLE']],
      ['Tax Payable',['TAX PAYABLE','VAT PAYABLE','PAYE PAYABLE']],['Other Payables',['OTHER PAYABLES']]]}
  ];
  const incomeNames=['SALES','DISCOUNT RECEIVED','COMMISSION RECEIVED','RENT RECEIVED','INTEREST RECEIVED','DIVIDEND RECEIVED','SERVICE INCOME','OTHER INCOME'];
  const expenseNames=['PURCHASES','CARRIAGE INWARDS','FREIGHT INWARDS','IMPORT DUTY','CUSTOMS DUTY','DIRECT WAGES','FACTORY WAGES','SALARIES','WAGES','RENT EXPENSE','ELECTRICITY','WATER','TELEPHONE','INTERNET','STATIONERY','REPAIRS','INSURANCE EXPENSE','FUEL EXPENSE','ADVERTISING','BANK CHARGES','DEPRECIATION','AMORTISATION','LOAN INTEREST','INTEREST ON LOAN','BAD DEBTS'];
  const cell=(a,p,d,v,cls='')=>'<td>'+esc(a||'')+'</td><td>'+esc(p)+'</td><td class="num">'+(nz(d)?money(d):'')+'</td><td class="num '+cls+'">'+(nz(v)?money(v):'')+'</td>';
  const section=(title,side,rows)=>rows.length?['<tr class="bs-section"><td colspan="4">'+side+' — '+esc(title)+'</td><td colspan="4"></td></tr>',...rows]:[];
  window.JAMAL_PAGES.balanceSheet={render(main){
    main.innerHTML="<section class=\"balance-sheet-page\" aria-label=\"Balance Sheet\">\n<div class=\"balance-sheet-toolbar\"><label for=\"bs-date\">As at</label><input id=\"bs-date\" type=\"date\" data-bs-date></div>\n<p class=\"balance-sheet-status\" data-bs-status role=\"status\" aria-live=\"polite\">No non-zero balances to display.</p>\n<div class=\"balance-sheet-wrap\"><table class=\"balance-sheet-table\">\n<thead><tr><th colspan=\"4\">DR — ASSETS</th><th colspan=\"4\">CR — CAPITAL &amp; LIABILITIES</th></tr>\n<tr><th>ADD / LESS</th><th>PARTICULARS</th><th>DR (TZS)</th><th>AMOUNT (TZS)</th><th>ADD / LESS</th><th>PARTICULARS</th><th>CR (TZS)</th><th>AMOUNT (TZS)</th></tr></thead>\n<tbody data-bs-body><tr><td colspan=\"8\" class=\"bs-empty\">No non-zero balances to display.</td></tr></tbody><tfoot data-bs-foot></tfoot>\n</table></div></section>";
    const body=main.querySelector('[data-bs-body]'),foot=main.querySelector('[data-bs-foot]'),status=main.querySelector('[data-bs-status]'),date=main.querySelector('[data-bs-date]');
    const now=new Date();date.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    Promise.resolve().then(async()=>{
      if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw Error('Transaction service is not ready.');
      if(!window.JAMAL_ACCOUNTING||typeof window.JAMAL_ACCOUNTING.postings!=='function')throw Error('Ledger posting rules are not available.');
      const records=await window.JAMAL.getBusinessTransactions();if(!main.isConnected)return;
      const map=new Map();
      (Array.isArray(records)?records:[]).forEach((r,i)=>window.JAMAL_ACCOUNTING.postings(r,String(i+1)).forEach(p=>{
        const k=clean(p.account);if(!k)return;const v=map.get(k)||{dr:0,cr:0};
        if(p.side==='DR')v.dr+=Number(p.amount)||0;else v.cr+=Number(p.amount)||0;map.set(k,v);
      }));
      const used=new Set(),left=[],right=[];let totalAssets=0,totalLiabilities=0;
      assets.forEach(group=>{
        const rows=[];let total=0;
        group.items.forEach(([label,aliases])=>{
          const cost=balance(map,aliases,'DR');if(!nz(cost))return;
          aliases.forEach(a=>used.add(a));
          const depAliases=aliases.flatMap(a=>['ACCUMULATED DEPRECIATION '+a,'LESS DEPRECIATION '+a,'PROVISION FOR DEPRECIATION '+a]);
          const dep=balance(map,depAliases,'CR'),net=Math.max(0,cost-dep);total+=net;
          if(nz(dep))rows.push('<tr>'+cell('Less','Accumulated Depreciation — '+label,dep,0)+'</tr>');
          rows.push('<tr>'+cell('',label+(nz(dep)?' — Cost':''),cost,net,'bs-answer')+'</tr>');
        });
        if(rows.length){left.push(...section(group.title,'DR',rows));left.push('<tr>'+cell('','TOTAL '+group.title.replace(/^[A-Z]\. /,''),0,total,'bs-answer')+'</tr>');totalAssets+=total;}
      });
      // Add unmatched debit-balance asset accounts, including named customer/debtor accounts.
      map.forEach((v,k)=>{
        if(used.has(k)||v.dr-v.cr<=EPS)return;
        if(/ASSET|RECEIVABLE|DEBTOR|CASH|BANK|STOCK|INVENTORY|PREPAID|EQUIPMENT|VEHICLE|BUILDING|LAND|MACHINERY|FURNITURE|COMPUTER|INVESTMENT/.test(k)){
          const n=v.dr-v.cr;left.push('<tr>'+cell('',k,n,n,'bs-answer')+'</tr>');totalAssets+=n;used.add(k);
        }
      });
      let income=0,expenses=0;
      map.forEach((v,k)=>{
        if(matches(k,incomeNames))income+=Math.max(0,v.cr-v.dr);
        if(matches(k,expenseNames))expenses+=Math.max(0,v.dr-v.cr);
        if(k.includes('SALES RETURN'))expenses+=Math.max(0,v.dr-v.cr);
        if(k.includes('PURCHASE RETURN'))expenses-=Math.max(0,v.cr-v.dr);
      });
      const profit=income-expenses,capital=balance(map,['CAPITAL','OWNER CAPITAL','OWNER EQUITY'],'CR');
      const opening=balance(map,['OPENING CAPITAL','CAPITAL BROUGHT FORWARD'],'CR');
      const drawings=balance(map,['DRAWINGS','OWNER DRAWINGS'],'DR');
      const additional=Math.max(0,capital-opening),closing=Math.max(0,opening+additional+profit-drawings);
      const equity=[];
      if(nz(opening))equity.push('<tr>'+cell('','Opening Capital',opening,0)+'</tr>');
      if(nz(additional))equity.push('<tr>'+cell('Add','Additional Capital',additional,0)+'</tr>');
      if(nz(profit))equity.push('<tr>'+cell(profit>=0?'Add':'Less','Net Profit / (Loss) for the Year',Math.abs(profit),0)+'</tr>');
      if(nz(drawings))equity.push('<tr>'+cell('Less','Drawings',drawings,0)+'</tr>');
      if(nz(closing))equity.push('<tr>'+cell('','CLOSING CAPITAL',0,closing,'bs-answer')+'</tr>');
      if(equity.length){right.push(...section('A. CAPITAL / EQUITY','CR',equity));totalLiabilities+=closing;}
      debts.forEach(group=>{
        const rows=[];let total=0;
        group.items.forEach(([label,aliases])=>{
          const n=balance(map,aliases,'CR');if(!nz(n))return;aliases.forEach(a=>used.add(a));total+=n;
          rows.push('<tr>'+cell('',label,n,n,'bs-answer')+'</tr>');
        });
        if(rows.length){right.push(...section(group.title,'CR',rows));right.push('<tr>'+cell('','TOTAL '+group.title.replace(/^[A-Z]\. /,''),0,total,'bs-answer')+'</tr>');totalLiabilities+=total;}
      });
      map.forEach((v,k)=>{
        if(used.has(k)||v.cr-v.dr<=EPS)return;
        if(/LIABILIT|PAYABLE|CREDITOR|LOAN|BORROW|TAX PAYABLE|ACCRUED/.test(k)){
          const n=v.cr-v.dr;right.push('<tr>'+cell('',k,n,n,'bs-answer')+'</tr>');totalLiabilities+=n;
        }
      });
      const count=Math.max(left.length,right.length,1);
      body.innerHTML=Array.from({length:count},(_,i)=>'<tr>'+ (left[i]?left[i].replace(/^<tr>|<\/tr>$/g,''):'<td></td><td></td><td></td><td></td>')+(right[i]?right[i].replace(/^<tr>|<\/tr>$/g,''):'<td></td><td></td><td></td><td></td>')+'</tr>').join('');
      foot.innerHTML='<tr class="bs-grand"><td colspan="2">TOTAL ASSETS</td><td></td><td class="num">'+money(totalAssets)+'</td><td colspan="2">TOTAL CAPITAL &amp; LIABILITIES</td><td></td><td class="num">'+money(totalLiabilities)+'</td></tr><tr class="bs-check"><td colspan="6">BALANCE CHECK</td><td colspan="2" class="num">'+(Math.abs(totalAssets-totalLiabilities)<=0.01?'BALANCED':'DIFFERENCE: '+money(totalAssets-totalLiabilities))+'</td></tr>';
      if(!left.length&&!right.length)body.innerHTML='<tr><td colspan="8" class="bs-empty">No non-zero balances found.</td></tr>';
      status.textContent=records.length+' transaction(s) processed. Zero-value rows are hidden.';
      date.addEventListener('change',()=>{status.textContent='Statement date: '+date.value+' · Transactions currently retrieved from the system.';});
    }).catch(error=>{if(!main.isConnected)return;status.textContent=error.message||'Could not retrieve Balance Sheet.';body.innerHTML='<tr><td colspan="8" class="bs-empty">Balance Sheet data could not be retrieved.</td></tr>';foot.innerHTML='';});
  }};
})();