'use strict';
(() => {
  window.JAMAL_PAGES=window.JAMAL_PAGES||{};
  const EPS=0.000001;
  const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const dateOf=v=>{const d=v&&typeof v.toDate==='function'?v.toDate():v?new Date(v):null;return d&&!Number.isNaN(d.getTime())?d:null;};
  const isAsset=c=>/EQUIPMENT|FURNITURE|TOOLS|MOTOR VEHICLE|VEHICLE|MACHINERY|LAND|BUILDING|COMPUTER|INVESTMENT/.test(c);
  const isAssetSale=c=>/SALE OF (ASSET|INVESTMENT)|ASSET DISPOSAL|INVESTMENT DISPOSAL/.test(c);
  const isFinancing=c=>/CAPITAL INTRODUCED|LOAN RECEIVED|LOAN REPAYMENT|LOAN REPAID|DRAWINGS|DIVIDEND PAID/.test(c);
  const row=(label,amount,cls='')=>'<tr class="'+cls+'"><td>'+esc(label)+'</td><td class="amount">'+(Math.abs(amount)>EPS?money(amount):'—')+'</td></tr>';
  window.JAMAL_PAGES.cashFlowStatement={render(main){
    main.innerHTML=`<section class="cash-flow-page" aria-label="Cash Flow Statement">
  <p class="cash-flow-status" data-cf-status role="status" aria-live="polite">Cash Flow Statement</p>
  <p class="cash-flow-period" data-cf-period></p>
  <div class="cash-flow-wrap"><table class="cash-flow-table">
    <thead><tr><th>PARTICULARS</th><th class="amount">AMOUNT (TZS)</th></tr></thead>
    <tbody data-cf-body><tr class="cash-flow-empty"><td colspan="2">No cash movements to display.</td></tr></tbody>
    <tfoot data-cf-foot></tfoot>
  </table></div>
</section>`;
    const status=main.querySelector('[data-cf-status]'),period=main.querySelector('[data-cf-period]'),body=main.querySelector('[data-cf-body]'),foot=main.querySelector('[data-cf-foot]');
    Promise.resolve().then(async()=>{
      if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw Error('Transaction service is not ready.');
      if(!window.JAMAL_ACCOUNTING||typeof window.JAMAL_ACCOUNTING.postings!=='function')throw Error('Ledger posting rules are not available.');
      const records=await window.JAMAL.getBusinessTransactions();if(!main.isConnected)return;
      let operating=0,investing=0,financing=0;const dates=[];
      (Array.isArray(records)?records:[]).forEach((record,index)=>{
        const date=dateOf(record.createdAt);if(date)dates.push(date);
        const category=String(record.category||record.name||'').trim().toUpperCase();
        const group=String(record.group||'').trim().toUpperCase();
        if(group==='CONTRA'||group==='DEPOSIT'||group==='CASH WITHDRAWAL')return;
        const movement=window.JAMAL_ACCOUNTING.postings(record,String(index+1)).reduce((sum,p)=>{
          const account=String(p.account||'').trim().toUpperCase();
          if(!/^(CASH|BANK)( A\/C)?$/.test(account))return sum;
          return sum+(p.side==='DR'?1:-1)*(Number(p.amount)||0);
        },0);
        if(Math.abs(movement)<=EPS)return;
        if(isFinancing(category))financing+=movement;
        else if(isAsset(category)||isAssetSale(category))investing+=movement;
        else operating+=movement;
      });
      dates.sort((a,b)=>a-b);
      period.textContent=dates.length?'Transactions from '+dates[0].toLocaleDateString()+' to '+dates[dates.length-1].toLocaleDateString():'All available transaction records';
      const net=operating+investing+financing,rows=[];
      rows.push('<tr class="cash-flow-section"><td colspan="2">A. CASH FLOW FROM OPERATING ACTIVITIES</td></tr>',row('Net cash from operating activities',operating,'cash-flow-total'));
      rows.push('<tr class="cash-flow-section"><td colspan="2">B. CASH FLOW FROM INVESTING ACTIVITIES</td></tr>',row('Net cash from investing activities',investing,'cash-flow-total'));
      rows.push('<tr class="cash-flow-section"><td colspan="2">C. CASH FLOW FROM FINANCING ACTIVITIES</td></tr>',row('Net cash from financing activities',financing,'cash-flow-total'));
      rows.push(row('NET INCREASE / (DECREASE) IN CASH',net,'cash-flow-net'),row('Opening cash and cash equivalents',0),row('CLOSING CASH AND CASH EQUIVALENTS',net,'cash-flow-net'));
      body.innerHTML=rows.join('');foot.innerHTML='';
      status.textContent=(Array.isArray(records)?records.length:0)+' transaction(s) reviewed. Cash and bank movements are classified from saved ledger postings.';
    }).catch(error=>{if(!main.isConnected)return;status.textContent=error.message||'Could not load Cash Flow Statement.';body.innerHTML='<tr class="cash-flow-empty"><td colspan="2">Cash Flow Statement data could not be retrieved.</td></tr>';foot.innerHTML='';});
  }};
})();