'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => Number(value || 0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const cleanName = value => String(value || '').replace(new RegExp('\\\\s*A/C\\\\s*$','i'),'').trim();
  window.JAMAL_PAGES.trialBalance = {
    render(main) {
      main.innerHTML = `<section class="trial-balance-page" aria-label="Trial Balance"><p class="trial-balance-status" data-trial-balance-status role="status" aria-live="polite">Trial Balance records will appear here.</p><div class="trial-balance-table-wrap"><table class="trial-balance-table"><thead><tr><th>S/N</th><th>Details</th><th>CR</th><th>DR</th></tr></thead><tbody data-trial-balance-body><tr><td colspan="4" class="trial-balance-empty">No balances available.</td></tr></tbody><tfoot data-trial-balance-foot></tfoot></table></div></section>`;
      const status=main.querySelector('[data-trial-balance-status]'), body=main.querySelector('[data-trial-balance-body]'), foot=main.querySelector('[data-trial-balance-foot]');
      Promise.resolve().then(async()=>{
        if(!window.JAMAL||typeof window.JAMAL.getBusinessTransactions!=='function')throw new Error('Transaction service is not ready.');
        if(!window.JAMAL_ACCOUNTING||typeof window.JAMAL_ACCOUNTING.postings!=='function')throw new Error('Ledger posting rules are not available.');
        const records=await window.JAMAL.getBusinessTransactions(); if(!main.isConnected)return;
        const balances=new Map();
        (Array.isArray(records)?records:[]).forEach((record,index)=>window.JAMAL_ACCOUNTING.postings(record,String(index+1)).forEach(entry=>{
          const name=cleanName(entry.account); if(!name)return;
          const b=balances.get(name)||{dr:0,cr:0}; if(entry.side==='DR')b.dr+=Number(entry.amount)||0; else if(entry.side==='CR')b.cr+=Number(entry.amount)||0; balances.set(name,b);
        }));
        const rows=[...balances.entries()].map(([name,b])=>({name,dr:Math.max(0,b.dr-b.cr),cr:Math.max(0,b.cr-b.dr)})).filter(r=>r.dr>0.000001||r.cr>0.000001).sort((a,b)=>a.name.localeCompare(b.name));
        const totalDr=rows.reduce((s,r)=>s+r.dr,0),totalCr=rows.reduce((s,r)=>s+r.cr,0);
        body.innerHTML=rows.length?rows.map((r,i)=>`<tr><td class="trial-balance-number">${i+1}</td><td>${esc(r.name)}</td><td class="trial-balance-amount">${r.cr?money(r.cr):''}</td><td class="trial-balance-amount">${r.dr?money(r.dr):''}</td></tr>`).join(''):'<tr><td colspan="4" class="trial-balance-empty">No account balances found.</td></tr>';
        foot.innerHTML=`<tr class="trial-balance-total"><td></td><td><strong>TOTAL</strong></td><td class="trial-balance-amount"><strong>${money(totalCr)}</strong></td><td class="trial-balance-amount"><strong>${money(totalDr)}</strong></td></tr>`;
        status.textContent=rows.length+' account balance(s) calculated from saved ledger postings.';
      }).catch(error=>{if(!main.isConnected)return;status.textContent=error.message||'Could not load Trial Balance.';body.innerHTML='<tr><td colspan="4" class="trial-balance-empty">Trial Balance could not be loaded.</td></tr>';foot.innerHTML='';});
    }
  };
})();
