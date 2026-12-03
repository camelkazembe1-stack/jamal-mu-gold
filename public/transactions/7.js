'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.doubleCashBook = {
    render(main) {
      main.innerHTML = `
        <section class="double-cash-book-page" aria-label="Double Column Cash Book">
          <div class="double-cash-book-heading">
            <h1>Double Column Cash Book</h1>
            <p class="double-cash-book-status" data-double-book-status role="status" aria-live="polite"></p>
          </div>
          <div class="double-cash-book-table-wrap">
            <table class="double-cash-book-table">
              <thead>
                <tr>
                  <th colspan="5" class="double-book-side-heading double-book-dr">DR — MONEY IN</th>
                  <th colspan="5" class="double-book-side-heading double-book-cr">CR — MONEY OUT</th>
                </tr>
                <tr>
                  <th>Date</th><th>Details</th><th>Folio</th><th>Cash</th><th>Bank</th>
                  <th>Date</th><th>Details</th><th>Folio</th><th>Cash</th><th>Bank</th>
                </tr>
              </thead>
              <tbody data-double-book-body>
                <tr><td colspan="10" class="double-book-empty">No transactions yet.</td></tr>
              </tbody>
              <tfoot data-double-book-foot></tfoot>
            </table>
          </div>
        </section>`;

      const status = main.querySelector('[data-double-book-status]');
      const body = main.querySelector('[data-double-book-body]');
      const foot = main.querySelector('[data-double-book-foot]');

      const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[char]));
      const toDate = (value) => {
        if (!value) return null;
        const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
      };
      const dateKey = (date) => date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() : 0;
      const dateText = (date) => date ? date.toLocaleDateString() : '—';
      const money = (value) => Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2, maximumFractionDigits: 2
      });

      function emptySide() {
        return '<td></td><td></td><td></td><td></td><td></td>';
      }

      function renderSide(row) {
        if (!row) return emptySide();
        return '<td>' + escapeHtml(dateText(row.date)) + '</td>' +
          '<td>' + escapeHtml(row.details || '') + '</td>' +
          '<td class="double-book-folio">' + escapeHtml(row.folio || '') + '</td>' +
          '<td class="double-book-money">' + (row.cash ? escapeHtml(money(row.cash)) : '') + '</td>' +
          '<td class="double-book-money">' + (row.bank ? escapeHtml(money(row.bank)) : '') + '</td>';
      }

      function renderBook(records) {
        const datedRecords = records.map((record) => ({ ...record, bookDate: toDate(record.createdAt) }))
          .sort((a, b) => (dateKey(a.bookDate) - dateKey(b.bookDate)) ||
            ((a.bookDate && a.bookDate.getTime()) || 0) - ((b.bookDate && b.bookDate.getTime()) || 0));

        const debit = [];
        const credit = [];
        const folioByName = new Map();
        let nextFolio = 1;

        datedRecords.forEach((record) => {
          const group = String(record.group || '').trim().toUpperCase();
          const method = String(record.method || '').trim().toUpperCase();
          const amount = Number(record.amount);
          if (!Number.isFinite(amount) || amount < 0) return;
          // Credit transactions are not cash-book entries.
          if (method === 'CREDIT') return;

          const name = String(record.category || record.name || record.description || 'Transaction').trim();
          const folioKey = name.toLocaleLowerCase();
          if (!folioByName.has(folioKey)) folioByName.set(folioKey, String(nextFolio++));
          const base = { date: record.bookDate, details: name, folio: folioByName.get(folioKey) };
          const cashRow = (cash, bank) => ({ ...base, cash, bank });

          if (group === 'IN' && method === 'CASH') {
            debit.push(cashRow(amount, 0));
          } else if (group === 'IN' && method === 'BANK') {
            debit.push(cashRow(0, amount));
          } else if (group === 'OUT' && method === 'CASH') {
            credit.push(cashRow(amount, 0));
          } else if (group === 'OUT' && method === 'BANK') {
            credit.push(cashRow(0, amount));
          } else if (group === 'CONTRA' || group === 'DEPOSIT' || group === 'CASH WITHDRAWAL') {
            const category = String(record.category || '').trim().toUpperCase();
            const isWithdrawal = group === 'CASH WITHDRAWAL' ||
              category === 'WITHDRAWAL' || category === 'CASH WITHDRAWAL';
            if (isWithdrawal) {
              // Withdraw: cash increases and bank decreases.
              debit.push(cashRow(amount, 0));
              credit.push(cashRow(0, amount));
            } else {
              // Deposit: cash decreases and bank increases.
              debit.push(cashRow(0, amount));
              credit.push(cashRow(amount, 0));
            }
          }
        });

        const sum = (rows, field) => rows.reduce((total, row) => total + Number(row[field] || 0), 0);
        const totals = {
          debitCash: sum(debit, 'cash'), creditCash: sum(credit, 'cash'),
          debitBank: sum(debit, 'bank'), creditBank: sum(credit, 'bank')
        };
        const lastDate = datedRecords.reduce((latest, record) => {
          if (!record.bookDate) return latest;
          return !latest || record.bookDate > latest ? record.bookDate : latest;
        }, null);
        const nextDate = lastDate
          ? new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate() + 1)
          : null;

        const cashDifference = Math.abs(totals.debitCash - totals.creditCash);
        const bankDifference = Math.abs(totals.debitBank - totals.creditBank);
        const cashCdSide = totals.debitCash >= totals.creditCash ? 'credit' : 'debit';
        const bankCdSide = totals.debitBank >= totals.creditBank ? 'credit' : 'debit';

        if (cashDifference > 0) {
          const row = { date: lastDate, details: 'Balance', folio: 'C/D', cash: cashDifference, bank: 0 };
          (cashCdSide === 'debit' ? debit : credit).push(row);
        }
        if (bankDifference > 0) {
          const row = { date: lastDate, details: 'Balance', folio: 'C/D', cash: 0, bank: bankDifference };
          (bankCdSide === 'debit' ? debit : credit).push(row);
        }

        const rowCount = Math.max(debit.length, credit.length, 1);
        const rowsMarkup = Array.from({ length: rowCount }, (_, index) =>
          '<tr>' + renderSide(debit[index]) + renderSide(credit[index]) + '</tr>'
        ).join('');

        const debitCashTotal = totals.debitCash + (cashCdSide === 'debit' ? cashDifference : 0);
        const creditCashTotal = totals.creditCash + (cashCdSide === 'credit' ? cashDifference : 0);
        const debitBankTotal = totals.debitBank + (bankCdSide === 'debit' ? bankDifference : 0);
        const creditBankTotal = totals.creditBank + (bankCdSide === 'credit' ? bankDifference : 0);
        const totalMarkup = '<tr class="double-book-total">' +
          '<td></td><td><strong>TOTAL</strong></td><td></td>' +
          '<td class="double-book-money"><strong>' + money(debitCashTotal) + '</strong></td>' +
          '<td class="double-book-money"><strong>' + money(debitBankTotal) + '</strong></td>' +
          '<td></td><td><strong>TOTAL</strong></td><td></td>' +
          '<td class="double-book-money"><strong>' + money(creditCashTotal) + '</strong></td>' +
          '<td class="double-book-money"><strong>' + money(creditBankTotal) + '</strong></td></tr>';

        const bdDebit = [];
        const bdCredit = [];
        if (cashDifference > 0) {
          const row = { date: nextDate, details: 'Balance', folio: 'B/D', cash: cashDifference, bank: 0 };
          (cashCdSide === 'credit' ? bdDebit : bdCredit).push(row);
        }
        if (bankDifference > 0) {
          const row = { date: nextDate, details: 'Balance', folio: 'B/D', cash: 0, bank: bankDifference };
          (bankCdSide === 'credit' ? bdDebit : bdCredit).push(row);
        }
        const bdRowCount = Math.max(bdDebit.length, bdCredit.length);
        const bdMarkup = Array.from({ length: bdRowCount }, (_, index) =>
          '<tr class="double-book-balance">' + renderSide(bdDebit[index]) + renderSide(bdCredit[index]) + '</tr>'
        ).join('');

        body.innerHTML = rowsMarkup;
        foot.innerHTML = totalMarkup + bdMarkup;
        status.textContent = debit.filter((row) => row.folio !== 'C/D').length +
          ' debit entry/entries and ' + credit.filter((row) => row.folio !== 'C/D').length +
          ' credit entry/entries. Cash and Bank balances are calculated separately.';
      }

      async function load() {
        try {
          if (!window.JAMAL || !window.JAMAL.getBusinessTransactions) {
            throw new Error('Transaction service is not ready.');
          }
          // The data service handles Firebase readiness; do not add a page-level wait.
          const records = await window.JAMAL.getBusinessTransactions();
          renderBook(records);
        } catch (error) {
          status.textContent = error.message || 'Could not load the Double Column Cash Book.';
          body.innerHTML = '<tr><td colspan="10" class="double-book-empty">Double Column Cash Book could not be loaded.</td></tr>';
          foot.innerHTML = '';
        }
      }

      load();
    }
  };
})();