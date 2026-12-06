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
    return ordered(records).flatMap((record) => {
      const group = String(record.group || '').trim().toUpperCase();
      const category = String(record.category || '').trim().toUpperCase();
      const amount = Number(record.amount);
      if ((group !== 'IN' && group !== 'OUT') ||
          !Number.isFinite(amount) || amount <= 0 ||
          SPECIAL_JOURNALS.has(group + '|' + category)) return [];

      // General Journal is presented like a cash book: each transaction appears
      // once, on the side specified by its IN/OUT group. Ledger postings remain
      // double-entry and are calculated separately by the Ledger module.
      const isDebtorRecovery = group === 'IN' &&
        ['DEBTORS RECOVER', 'DEBTOR RECOVERY'].includes(category);
      const isCreditorRecovery = group === 'OUT' &&
        ['CREDITORS RECOVER', 'CREDITOR RECOVERY'].includes(category);
      const isLoanReceived = group === 'IN' && category === 'LOAN RECEIVED';
      const counterparty = String(
        record.counterpartyName || record.name || record.counterparty ||
        record.supplierName || record.creditorName || record.customerName ||
        record.lenderName || record.borrowerName || ''
      ).trim();

      let detail = category
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
      if (isLoanReceived) detail = 'Loan Received';
      if (isDebtorRecovery) detail = 'Debtors Recover';
      if (isCreditorRecovery) detail = 'Creditors Recover';

      return [{
        side: group,
        date: dateValue(record.createdAt),
        detail,
        counterparty,
        amount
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
        '<tr><th colspan="4" class="journal-in-heading">IN — MONEY RECEIVED</th><th colspan="4" class="journal-out-heading">OUT — MONEY PAID</th></tr>' +
        '<tr><th>S/N</th><th>Date</th><th>Details / Account</th><th>Name</th><th>Amount</th>' +
        '<th>S/N</th><th>Date</th><th>Details / Account</th><th>Name</th><th>Amount</th></tr>' +
        '</thead>' +
        '<tbody data-journal-body><tr><td colspan="10" class="journal-empty">No General Journal transactions found.</td></tr></tbody>' +
        '<tfoot><tr><th colspan="4">TOTAL IN</th><th class="journal-amount" data-journal-in-total>0.00</th>' +
        '<th colspan="4">TOTAL OUT</th><th class="journal-amount" data-journal-out-total>0.00</th></tr></tfoot>' +
        '</table></div></section>';

      const status = main.querySelector('[data-journal-status]');
      const body = main.querySelector('[data-journal-body]');
      const inTotal = main.querySelector('[data-journal-in-total]');
      const outTotal = main.querySelector('[data-journal-out-total]');

      Promise.resolve().then(async () => {
        if (!window.JAMAL || typeof window.JAMAL.getBusinessTransactions !== 'function') {
          throw new Error('Transaction service is not ready.');
        }
        const records = await window.JAMAL.getBusinessTransactions();
        if (!main.isConnected || !body.isConnected) return;
        const entries = generalJournalEntries(Array.isArray(records) ? records : []);
        const incoming = entries.filter((entry) => entry.side === 'IN');
        const outgoing = entries.filter((entry) => entry.side === 'OUT');
        const rowCount = Math.max(incoming.length, outgoing.length, 1);
        const renderEntry = (entry, index) => entry
          ? '<td>' + (index + 1) + '</td>' +
            '<td>' + escapeHtml(entry.date ? entry.date.toLocaleDateString() : '—') + '</td>' +
            '<td>' + escapeHtml(entry.detail) + '</td>' +
            '<td>' + escapeHtml(entry.counterparty || '—') + '</td>' +
            '<td class="journal-amount">' + money(entry.amount) + '</td>'
          : '<td></td><td></td><td></td><td></td><td></td>';

        body.innerHTML = entries.length
          ? Array.from({ length: rowCount }, (_, index) =>
              '<tr>' + renderEntry(incoming[index], index) +
              renderEntry(outgoing[index], index) + '</tr>'
            ).join('')
          : '<tr><td colspan="10" class="journal-empty">No General Journal transactions found.</td></tr>';

        const totalIn = incoming.reduce((sum, entry) => sum + entry.amount, 0);
        const totalOut = outgoing.reduce((sum, entry) => sum + entry.amount, 0);
        status.textContent = entries.length +
          ' General Journal transaction(s). The four dedicated journals are excluded; loan receipts are included.';
        inTotal.textContent = money(totalIn);
        outTotal.textContent = money(totalOut);
      }).catch((error) => {
        if (!main.isConnected || !status.isConnected) return;
        status.textContent = error.message || 'Could not load General Journal records.';
        body.innerHTML = '<tr><td colspan="10" class="journal-error" role="alert">General Journal records could not be loaded.</td></tr>';
      });
    }
  };
})();