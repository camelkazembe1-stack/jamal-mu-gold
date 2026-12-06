'use strict';
(() => {
  const JOURNAL_KEY = "general";
  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[char]));
  const money = (value) => Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const dateValue = (value) => {
    if (!value) return null;
    const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const ordered = (records) => records.slice().sort((a, b) =>
    (dateValue(a.createdAt)?.getTime() || 0) - (dateValue(b.createdAt)?.getTime() || 0)
  );

  // These four transaction types have their own dedicated journal pages.
  const SPECIAL_JOURNALS = new Set([
    'IN|SALES',
    'OUT|SALES RETURN',
    'OUT|PURCHASES',
    'IN|PURCHASE RETURN'
  ]);

  function generalJournalEntries(records) {
    if (!window.JAMAL_ACCOUNTING ||
        typeof window.JAMAL_ACCOUNTING.postings !== 'function') {
      throw new Error('Accounting posting service is not ready.');
    }

    return ordered(records).flatMap((record) => {
      const group = String(record.group || '').trim().toUpperCase();
      const category = String(record.category || '').trim().toUpperCase();
      const amount = Number(record.amount);
      if ((group !== 'IN' && group !== 'OUT') ||
          !Number.isFinite(amount) || amount <= 0 ||
          SPECIAL_JOURNALS.has(group + '|' + category)) return [];

      // Reuse the exact same double-entry postings as the Ledger module.
      // One source transaction becomes one journal row with one S/N.
      const postings = window.JAMAL_ACCOUNTING.postings(record, '');
      const debit = postings.find((entry) => entry.side === 'DR');
      const credit = postings.find((entry) => entry.side === 'CR');
      if (!debit || !credit) return [];

      const date = dateValue(record.createdAt);
      const dateText = date ? date.toLocaleDateString() : '—';
      const counterparty = String(
        record.counterpartyName || record.name || record.counterparty ||
        record.supplierName || record.creditorName || record.customerName ||
        record.lenderName || record.borrowerName || ''
      ).trim();

      return [{
        dateText,
        counterparty,
        debitAccount: debit.account,
        creditAccount: credit.account,
        debitAmount: debit.amount,
        creditAmount: credit.amount
      }];
    });
  }

  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES['journal-' + JOURNAL_KEY] = {
    render(main) {
      main.innerHTML = '<section class="journal-page" aria-label="General Journal">' +
        '<p class="journal-status" data-journal-status role="status" aria-live="polite">No General Journal transactions found.</p>' +
        '<div class="journal-table-wrap"><table class="journal-table journal-table--general">' +
        '<thead>' +
        '<tr><th rowspan="2">S/N</th><th colspan="3" class="journal-debit-heading">DEBIT (DR)</th><th colspan="3" class="journal-credit-heading">CREDIT (CR)</th></tr>' +
        '<tr><th>Details / Account</th><th>Name</th><th>Amount</th><th>Details / Account</th><th>Name</th><th>Amount</th></tr>' +
        '</thead>' +
        '<tbody data-journal-body><tr><td colspan="7" class="journal-empty">No General Journal transactions found.</td></tr></tbody>' +
        '<tfoot><tr><th colspan="3">TOTAL DR</th><th class="journal-amount" data-journal-debit-total>0.00</th>' +
        '<th colspan="2">TOTAL CR</th><th class="journal-amount" data-journal-credit-total>0.00</th></tr></tfoot>' +
        '</table></div></section>';

      const status = main.querySelector('[data-journal-status]');
      const body = main.querySelector('[data-journal-body]');
      const debitTotal = main.querySelector('[data-journal-debit-total]');
      const creditTotal = main.querySelector('[data-journal-credit-total]');

      Promise.resolve().then(async () => {
        if (!window.JAMAL || typeof window.JAMAL.getBusinessTransactions !== 'function') {
          throw new Error('Transaction service is not ready.');
        }
        const records = await window.JAMAL.getBusinessTransactions();
        if (!main.isConnected || !body.isConnected) return;
        const entries = generalJournalEntries(Array.isArray(records) ? records : []);

        body.innerHTML = entries.length
          ? entries.map((entry, index) =>
              '<tr><td>' + (index + 1) + '</td>' +
              '<td>' + escapeHtml(entry.debitAccount + ' · ' + entry.dateText) + '</td>' +
              '<td>' + escapeHtml(entry.counterparty || '—') + '</td>' +
              '<td class="journal-amount">' + money(entry.debitAmount) + '</td>' +
              '<td>' + escapeHtml(entry.creditAccount + ' · ' + entry.dateText) + '</td>' +
              '<td>' + escapeHtml(entry.counterparty || '—') + '</td>' +
              '<td class="journal-amount">' + money(entry.creditAmount) + '</td></tr>'
            ).join('')
          : '<tr><td colspan="7" class="journal-empty">No General Journal transactions found.</td></tr>';

        const totalDebit = entries.reduce((sum, entry) => sum + entry.debitAmount, 0);
        const totalCredit = entries.reduce((sum, entry) => sum + entry.creditAmount, 0);
        status.textContent = entries.length +
          ' General Journal transaction(s). One serial number per transaction; the four dedicated journals are excluded.';
        debitTotal.textContent = money(totalDebit);
        creditTotal.textContent = money(totalCredit);
      }).catch((error) => {
        if (!main.isConnected || !status.isConnected) return;
        status.textContent = error.message || 'Could not load General Journal records.';
        body.innerHTML = '<tr><td colspan="7" class="journal-error" role="alert">General Journal records could not be loaded.</td></tr>';
      });
    }
  };
})();
