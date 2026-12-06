'use strict';
(() => {
  const JOURNAL_KEY = "general";
  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const money = (value) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dateValue = (value) => {
    if (!value) return null;
    const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const ordered = (records) => records.slice().sort((a, b) => (dateValue(a.createdAt)?.getTime() || 0) - (dateValue(b.createdAt)?.getTime() || 0));
  const SPECIAL_JOURNALS = new Set([
    'IN|SALES',
    'OUT|SALES RETURN',
    'OUT|PURCHASES',
    'IN|PURCHASE RETURN'
  ]);
  const accountName = (category) => String(category || 'Other Transaction').trim().replace(/\s+/g, ' ') + ' A/C';

  function generalJournalEntries(records) {
    return ordered(records).flatMap((record) => {
      const group = String(record.group || '').trim().toUpperCase();
      const category = String(record.category || '').trim().toUpperCase();
      const method = String(record.method || '').trim().toUpperCase();
      const amount = Number(record.amount);
      if (!Number.isFinite(amount) || amount <= 0 || SPECIAL_JOURNALS.has(group + '|' + category)) return [];
      const isLoanReceived = group === 'IN' && category === 'LOAN RECEIVED';
      // The four dedicated journals own their transactions. The General Journal
      // receives every other credit transaction, plus loans received even when
      // the money is received directly through cash or bank.
      if (!isLoanReceived && method !== 'CREDIT') return [];

      let debitAccount = '';
      let creditAccount = '';
      if (isLoanReceived) {
        debitAccount = method === 'BANK' ? 'Bank A/C' : 'Cash A/C';
        creditAccount = 'Loan Payable A/C';
      } else if (group === 'IN') {
        debitAccount = 'Debtors A/C';
        creditAccount = accountName(category);
      } else if (group === 'OUT') {
        debitAccount = accountName(category);
        creditAccount = 'Creditors A/C';
      } else {
        return [];
      }

      const counterparty = String(record.counterpartyName || record.name || '').trim();
      const detail = String(record.description || category || 'Transaction').trim();
      return [{
        date: dateValue(record.createdAt),
        detail,
        counterparty,
        debitAccount,
        creditAccount,
        amount
      }];
    });
  }

  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES['journal-' + JOURNAL_KEY] = {
    render(main) {
      main.innerHTML = '<section class="journal-page" aria-label="General Journal">' +
        '<p class="journal-status" data-journal-status role="status" aria-live="polite">No other credit transactions found.</p>' +
        '<div class="journal-table-wrap"><table class="journal-table journal-table--general">' +
        '<thead><tr><th colspan="4" class="journal-debit-heading">DEBIT (DR)</th><th colspan="4" class="journal-credit-heading">CREDIT (CR)</th></tr>' +
        '<tr><th>S/N</th><th>Details / Account</th><th>Name</th><th>Amount</th><th>S/N</th><th>Details / Account</th><th>Name</th><th>Amount</th></tr></thead>' +
        '<tbody data-journal-body><tr><td colspan="8" class="journal-empty">No other credit transactions found.</td></tr></tbody>' +
        '<tfoot><tr><th colspan="3">TOTAL DR</th><th class="journal-amount" data-journal-debit-total>0.00</th><th colspan="3">TOTAL CR</th><th class="journal-amount" data-journal-credit-total>0.00</th></tr></tfoot>' +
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
        const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
        body.innerHTML = entries.length
          ? entries.map((entry, index) => {
              const date = entry.date ? entry.date.toLocaleDateString() + ' · ' : '';
              const detail = date + entry.detail + (entry.counterparty ? ' — ' + entry.counterparty : '');
              return '<tr>' +
                '<td>' + (index + 1) + '</td><td>' + escapeHtml(entry.debitAccount + ' · ' + detail) + '</td>' +
                '<td>' + escapeHtml(entry.counterparty) + '</td><td class="journal-amount">' + money(entry.amount) + '</td>' +
                '<td>' + (index + 1) + '</td><td>' + escapeHtml(entry.creditAccount + ' · ' + detail) + '</td>' +
                '<td>' + escapeHtml(entry.counterparty) + '</td><td class="journal-amount">' + money(entry.amount) + '</td></tr>';
            }).join('')
          : '<tr><td colspan="8" class="journal-empty">No other credit transactions found.</td></tr>';
        status.textContent = entries.length + ' General Journal transaction(s). The four dedicated journals are excluded; loan receipts are included.';
        debitTotal.textContent = money(total);
        creditTotal.textContent = money(total);
      }).catch((error) => {
        if (!main.isConnected || !status.isConnected) return;
        status.textContent = error.message || 'Could not load General Journal records.';
        body.innerHTML = '<tr><td colspan="8" class="journal-error" role="alert">General Journal records could not be loaded.</td></tr>';
      });
    }
  };
})();