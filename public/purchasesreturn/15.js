'use strict';
(() => {
  const JOURNAL_KEY = "purchasesreturn";
  const CONFIG = { group: "IN", category: "PURCHASE RETURN" };
  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const money = (value) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dateValue = (value) => {
    if (!value) return null;
    const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const isCredit = (record) => String(record.method || '').trim().toUpperCase() === 'CREDIT';
  const ordered = (records) => records.slice().sort((a, b) => (dateValue(a.createdAt)?.getTime() || 0) - (dateValue(b.createdAt)?.getTime() || 0));
  const nameOf = (record) => String(record.counterpartyName || record.category || record.name || record.description || 'Transaction').trim();
  const general = JOURNAL_KEY === 'general';
  const columns = general ? 8 : 3;
  const markup = general
    ? '<section class="journal-page" aria-label="General Journal"><p class="journal-status" data-journal-status role="status" aria-live="polite">No credit transactions found.</p><div class="journal-table-wrap"><table class="journal-table journal-table--general"><thead><tr><th colspan="4" class="journal-debit-heading">DEBIT (DR)</th><th colspan="4" class="journal-credit-heading">CREDIT (CR)</th></tr><tr><th>S/N</th><th>Details</th><th>Name</th><th>Amount</th><th>S/N</th><th>Details</th><th>Name</th><th>Amount</th></tr></thead><tbody data-journal-body><tr><td colspan="8" class="journal-empty">No credit transactions found.</td></tr></tbody><tfoot><tr><th colspan="3">TOTAL DR</th><th class="journal-amount" data-journal-debit-total>0.00</th><th colspan="3">TOTAL CR</th><th class="journal-amount" data-journal-credit-total>0.00</th></tr></tfoot></table></div></section>'
    : '<section class="journal-page" aria-label="Journal"><p class="journal-status" data-journal-status role="status" aria-live="polite">No credit transactions found.</p><div class="journal-table-wrap"><table class="journal-table"><thead><tr><th>S/N</th><th>Name</th><th>Amount</th></tr></thead><tbody data-journal-body><tr><td colspan="3" class="journal-empty">No credit transactions found.</td></tr></tbody><tfoot><tr><th colspan="2">TOTAL</th><th class="journal-amount" data-journal-total>0.00</th></tr></tfoot></table></div></section>';

  function renderStandard(main, records) {
    const rows = ordered(records.filter((record) =>
      String(record.group || '').trim().toUpperCase() === CONFIG.group &&
      String(record.category || '').trim().toUpperCase() === CONFIG.category &&
      isCredit(record)
    ));
    main.querySelector('[data-journal-body]').innerHTML = rows.length
      ? rows.map((record, index) => '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(nameOf(record)) + '</td><td class="journal-amount">' + money(record.amount) + '</td></tr>').join('')
      : '<tr><td colspan="3" class="journal-empty">No credit transactions found.</td></tr>';
    main.querySelector('[data-journal-status]').textContent = rows.length + ' credit transaction(s)';
    main.querySelector('[data-journal-total]').textContent = money(rows.reduce((sum, record) => sum + Number(record.amount || 0), 0));
  }

  function renderGeneral(main, records) {
    const excluded = new Set(['IN|SALES', 'OUT|SALES RETURN', 'OUT|PURCHASES', 'IN|PURCHASE RETURN']);
    const rows = ordered(records.filter((record) => isCredit(record) && !excluded.has(
      String(record.group || '').trim().toUpperCase() + '|' + String(record.category || '').trim().toUpperCase()
    )));
    const debit = [], credit = [];
    rows.forEach((record) => {
      const group = String(record.group || '').trim().toUpperCase();
      const category = String(record.category || '').trim().toUpperCase();
      const row = {
        details: String(record.category || record.description || 'Transaction').trim(),
        name: String(record.counterpartyName || record.name || '').trim(),
        amount: Number(record.amount || 0)
      };
      if (group === 'IN' || group === 'DEPOSIT' || (group === 'CONTRA' && category === 'DEPOSIT')) debit.push(row);
      else credit.push(row);
    });
    const rowCount = Math.max(debit.length, credit.length, 1);
    const side = (row, index) => row
      ? '<td>' + (index + 1) + '</td><td>' + escapeHtml(row.details) + '</td><td>' + escapeHtml(row.name) + '</td><td class="journal-amount">' + money(row.amount) + '</td>'
      : '<td></td><td></td><td></td><td></td>';
    main.querySelector('[data-journal-body]').innerHTML = rows.length
      ? Array.from({ length: rowCount }, (_, index) => '<tr>' + side(debit[index], index) + side(credit[index], index) + '</tr>').join('')
      : '<tr><td colspan="8" class="journal-empty">No credit transactions found.</td></tr>';
    main.querySelector('[data-journal-status]').textContent = rows.length + ' credit transaction(s); the four special credit journals are excluded.';
    main.querySelector('[data-journal-debit-total]').textContent = money(debit.reduce((sum, row) => sum + row.amount, 0));
    main.querySelector('[data-journal-credit-total]').textContent = money(credit.reduce((sum, row) => sum + row.amount, 0));
  }

  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES['journal-' + JOURNAL_KEY] = {
    render(main) {
      main.innerHTML = markup;
      const status = main.querySelector('[data-journal-status]');
      const body = main.querySelector('[data-journal-body]');
      Promise.resolve().then(async () => {
        if (!window.JAMAL || typeof window.JAMAL.getBusinessTransactions !== 'function') {
          throw new Error('Transaction service is not ready.');
        }
        const records = await window.JAMAL.getBusinessTransactions();
        if (!main.isConnected || !body.isConnected) return;
        if (general) renderGeneral(main, Array.isArray(records) ? records : []);
        else renderStandard(main, Array.isArray(records) ? records : []);
      }).catch((error) => {
        if (!main.isConnected || !status.isConnected) return;
        status.textContent = error.message || 'Could not load journal records.';
        body.innerHTML = '<tr><td colspan="' + columns + '" class="journal-error" role="alert">Journal records could not be loaded.</td></tr>';
      });
    }
  };
})();
