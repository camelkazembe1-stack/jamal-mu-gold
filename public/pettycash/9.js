'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.pettyCashBook = {
    render(main) {
      main.innerHTML = `
        <section class="petty-cash-page" aria-label="Petty Cash Book">
          <div class="petty-cash-heading">
            <h1>Petty Cash Book</h1>
            <p data-petty-status role="status" aria-live="polite"></p>
          </div>
          <div class="petty-cash-table-wrap">
            <table class="petty-cash-table">
              <thead><tr><th>Date</th><th>Particulars</th><th>Voucher No.</th><th>Folio</th><th>Receipts</th><th>Payments</th><th>Balance</th></tr></thead>
              <tbody data-petty-body><tr><td colspan="7" class="petty-cash-empty">No transactions yet.</td></tr></tbody>
              <tfoot data-petty-foot></tfoot>
            </table>
          </div>
        </section>`;
      const status = main.querySelector('[data-petty-status]');
      const body = main.querySelector('[data-petty-body]');
      const foot = main.querySelector('[data-petty-foot]');
      const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[char]));
      const money = (value) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const toDate = (value) => {
        if (!value) return null;
        const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
      };
      const dateText = (date) => date ? date.toLocaleDateString() : '—';
      async function load() {
        try {
          if (!window.JAMAL || typeof window.JAMAL.getBusinessTransactions !== 'function') throw new Error('Transaction service is not ready.');
          const records = await window.JAMAL.getBusinessTransactions();
          const entries = records.map((record) => ({...record, pettyDate: toDate(record.createdAt)}))
            .filter((record) => {
              const method = String(record.method || '').trim().toUpperCase();
              const group = String(record.group || '').trim().toUpperCase();
              return method === 'CASH' && (group === 'IN' || group === 'OUT');
            })
            .filter((record) => Number.isFinite(Number(record.amount)) && Number(record.amount) > 0)
            .sort((a,b) => (a.pettyDate?.getTime() || 0) - (b.pettyDate?.getTime() || 0));
          let balance=0, totalReceipts=0, totalPayments=0, nextFolio=1;
          const folios=new Map();
          body.innerHTML = entries.length ? entries.map((record) => {
            const isReceipt=String(record.group).toUpperCase()==='IN';
            const amount=Number(record.amount);
            if(isReceipt){totalReceipts+=amount;balance+=amount;} else {totalPayments+=amount;balance-=amount;}
            const name=String(record.category||record.name||record.description||'Transaction').trim();
            const key=name.toLocaleLowerCase();
            if(!folios.has(key))folios.set(key,String(nextFolio++));
            const voucher=String(record.voucherNumber||record.reference||record.id||'').slice(0,12);
            return '<tr><td>'+escapeHtml(dateText(record.pettyDate))+'</td><td>'+escapeHtml(name)+'</td><td>'+escapeHtml(voucher||'—')+'</td><td class="petty-cash-folio">'+folios.get(key)+'</td><td class="petty-cash-money">'+(isReceipt?money(amount):'')+'</td><td class="petty-cash-money">'+(!isReceipt?money(amount):'')+'</td><td class="petty-cash-money">'+money(balance)+'</td></tr>';
          }).join('') : '<tr><td colspan="7" class="petty-cash-empty">No cash transactions found.</td></tr>';
          foot.innerHTML='<tr><td colspan="4"><strong>TOTAL</strong></td><td class="petty-cash-money"><strong>'+money(totalReceipts)+'</strong></td><td class="petty-cash-money"><strong>'+money(totalPayments)+'</strong></td><td class="petty-cash-money"><strong>'+money(balance)+'</strong></td></tr>';
          status.textContent=entries.length+' cash transaction(s). Running balance starts at 0.00.';
        } catch(error) {
          status.textContent=error.message||'Could not load the Petty Cash Book.';
          body.innerHTML='<tr><td colspan="7" class="petty-cash-empty">Petty Cash Book could not be loaded.</td></tr>';
          foot.innerHTML='';
        }
      }
      load();
    }
  };
})();
