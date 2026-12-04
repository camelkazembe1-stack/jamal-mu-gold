'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.cashBookSingle = {
    render(main) {
      main.innerHTML = "<section class=\"cash-book-page\" aria-label=\"Cash Book\">\n  <div class=\"cash-book-heading\">\n    <h1>Cash Book</h1>\n    <p class=\"cash-book-status\" data-cash-book-status role=\"status\" aria-live=\"polite\"></p>\n  </div>\n  <div class=\"cash-book-table-wrap\">\n    <table class=\"cash-book-table\">\n      <thead>\n        <tr>\n          <th colspan=\"4\" class=\"cash-book-side-heading cash-book-dr-heading\">DR — MONEY IN</th>\n          <th colspan=\"4\" class=\"cash-book-side-heading cash-book-cr-heading\">CR — MONEY OUT</th>\n        </tr>\n        <tr>\n          <th>Date</th><th>Details</th><th>Folio</th><th>Amount</th>\n          <th>Date</th><th>Details</th><th>Folio</th><th>Amount</th>\n        </tr>\n      </thead>\n      <tbody data-cash-book-body>\n        <tr><td colspan=\"8\" class=\"cash-book-empty\">No transactions yet.</td></tr>\n      </tbody>\n      <tfoot data-cash-book-foot></tfoot>\n    </table>\n  </div>\n</section>";

      const status = main.querySelector('[data-cash-book-status]');
      const body = main.querySelector('[data-cash-book-body]');
      const foot = main.querySelector('[data-cash-book-foot]');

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

      function renderBook(records) {
        // Cash Book is a cash ledger: exclude credit, bank, and every non-cash method.
        const cashRecords = records.filter((record) => {
          const group = String(record.group || '').trim().toUpperCase();
          const method = String(record.method || '').trim().toUpperCase();
          // Contra transfers always affect the cash column.
          return method === 'CASH' || group === 'CONTRA' ||
            group === 'DEPOSIT' || group === 'CASH WITHDRAWAL';
        });
        const datedRecords = cashRecords.map((record) => ({ ...record, cashBookDate: toDate(record.createdAt) }))
          .sort((a, b) => (dateKey(a.cashBookDate) - dateKey(b.cashBookDate)) ||
            ((a.cashBookDate && a.cashBookDate.getTime()) || 0) - ((b.cashBookDate && b.cashBookDate.getTime()) || 0));

        const debit = [];
        const credit = [];
        const folioByName = new Map();
        let nextFolio = 1;
        datedRecords.forEach((record) => {
          const group = String(record.group || '').toUpperCase();
          const amount = Number(record.amount);
          if (!Number.isFinite(amount) || amount < 0) return;
          const transactionName = String(record.category || record.name || record.description || 'Transaction').trim();
          const folioKey = transactionName.toLocaleLowerCase();
          if (!folioByName.has(folioKey)) folioByName.set(folioKey, String(nextFolio++));
          const row = {
            date: record.cashBookDate,
            details: transactionName,
            folio: folioByName.get(folioKey),
            amount
          };
          if (group === 'IN') debit.push(row);
          else if (group === 'CONTRA' || group === 'DEPOSIT') {
            const category = String(record.category || '').trim().toUpperCase();
            if (category === 'WITHDRAWAL' || category === 'CASH WITHDRAWAL') debit.push(row);
            else credit.push(row);
          } else if (group === 'OUT' || group === 'CASH WITHDRAWAL') credit.push(row);
        });

        const totalDebit = debit.reduce((sum, row) => sum + row.amount, 0);
        const totalCredit = credit.reduce((sum, row) => sum + row.amount, 0);
        const difference = Math.abs(totalDebit - totalCredit);
        const lastDate = datedRecords.reduce((latest, record) => {
          if (!record.cashBookDate) return latest;
          return !latest || record.cashBookDate > latest ? record.cashBookDate : latest;
        }, null);
        const cdSide = totalDebit < totalCredit ? 'debit' : 'credit';
        const bdSide = cdSide === 'debit' ? 'credit' : 'debit';
        const cdRow = difference > 0 ? {
          date: lastDate, details: 'Balance', folio: 'C/D', amount: difference
        } : null;
        const nextDate = lastDate ? new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate() + 1) : null;
        const bdRow = difference > 0 ? {
          date: nextDate, details: 'Balance', folio: 'B/D', amount: difference
        } : null;

        // One folio per transaction name across both sides; repeated names reuse it.
        const debitRows = debit;
        const creditRows = credit;
        if (cdRow && cdSide === 'debit') debitRows.push(cdRow);
        if (cdRow && cdSide === 'credit') creditRows.push(cdRow);

        const rowCount = Math.max(debitRows.length, creditRows.length, 1);
        const rowsMarkup = Array.from({ length: rowCount }, (_, index) => {
          const left = debitRows[index];
          const right = creditRows[index];
          return '<tr>' + renderSide(left) + renderSide(right) + '</tr>';
        }).join('');

        const totalMarkup = '<tr class="cash-book-total-row">' +
          '<td></td><td><strong>TOTAL</strong></td><td></td><td><strong>' + money(totalDebit + (cdSide === 'debit' ? difference : 0)) + '</strong></td>' +
          '<td></td><td><strong>TOTAL</strong></td><td></td><td><strong>' + money(totalCredit + (cdSide === 'credit' ? difference : 0)) + '</strong></td>' +
          '</tr>';
        const bdMarkup = bdRow
          ? '<tr class="cash-book-balance-row">' +
            (bdSide === 'debit' ? renderSide(bdRow) : emptySide()) +
            (bdSide === 'credit' ? renderSide(bdRow) : emptySide()) +
            '</tr>'
          : '';

        body.innerHTML = rowsMarkup || '<tr><td colspan="8" class="cash-book-empty">No transactions found.</td></tr>';
        foot.innerHTML = totalMarkup + bdMarkup;
        status.textContent = debit.length + ' cash money-in record(s), ' + credit.length + ' cash money-out record(s).';
      }

      function renderSide(row) {
        if (!row) return emptySide();
        return '<td>' + escapeHtml(dateText(row.date)) + '</td>' +
          '<td>' + escapeHtml(row.details || '') + '</td>' +
          '<td class="cash-book-folio">' + escapeHtml(row.folio || '') + '</td>' +
          '<td class="cash-book-amount">' + escapeHtml(money(row.amount)) + '</td>';
      }
      function emptySide() { return '<td></td><td></td><td></td><td></td>'; }

      async function load() {
        try {
          if (!window.JAMAL || !window.JAMAL.getBusinessTransactions) {
            throw new Error('Transaction service is not ready. Please try again.');
          }
          // Start the database request immediately. The data service manages its own
          // Firebase readiness internally; the page must not add a second wait.
          const recordsPromise = window.JAMAL.getBusinessTransactions();
          const records = await recordsPromise;
          renderBook(records);
        } catch (error) {
          status.textContent = error.message || 'Could not load the Cash Book.';
          body.innerHTML = '<tr><td colspan="8" class="cash-book-empty">Cash Book could not be loaded.</td></tr>';
          foot.innerHTML = '';
        }
      }

      load();
    }
  };

  window.JAMAL_PAGES.cashBook = {
    render(main) {
      main.innerHTML = `
        <section class="cash-book-shell" aria-label="Cash Book">
          <div class="cash-book-toolbar">
            <button type="button" class="cash-book-export" data-export-cash-book>⬇ Download PDF</button>
          </div>
          <nav class="cash-book-tabs" aria-label="Cash Book type">
            <button type="button" class="cash-book-tab is-active" data-book-type="single" aria-pressed="true">Single Column</button>
            <button type="button" class="cash-book-tab" data-book-type="double" aria-pressed="false">Double Column</button>
            <button type="button" class="cash-book-tab" data-book-type="petty" aria-pressed="false">Petty Cash Book</button>
            <button type="button" class="cash-book-tab" data-book-type="triple" aria-pressed="false">Triple Column</button>
          </nav>
          <div class="cash-book-view" data-cash-book-view></div>
        </section>`;
      const panel = main.querySelector('[data-cash-book-view]');
      const tabs = Array.from(main.querySelectorAll('[data-book-type]'));
      const renderers = {
        single: window.JAMAL_PAGES.cashBookSingle,
        double: window.JAMAL_PAGES.doubleCashBook,
        petty: window.JAMAL_PAGES.pettyCashBook,
        triple: window.JAMAL_PAGES.tripleCashBook
      };
      function select(type) {
        tabs.forEach((tab) => {
          const active = tab.dataset.bookType === type;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-pressed', String(active));
        });
        const renderer = renderers[type];
        if (!renderer || typeof renderer.render !== 'function') {
          panel.innerHTML = '<p class="cash-book-inline-error" role="alert">This Cash Book view is not available.</p>';
          return;
        }
        renderer.render(panel);
      }
      tabs.forEach((tab) => tab.addEventListener('click', () => select(tab.dataset.bookType)));

      const exportButton = main.querySelector('[data-export-cash-book]');
      exportButton.addEventListener('click', async () => {
        const originalLabel = exportButton.textContent;
        const target = panel.querySelector(
          '.cash-book-page, .double-cash-book-page, .petty-cash-page, .triple-cash-book-page'
        );
        if (!target) {
          window.alert('The Cash Book view is not ready to export.');
          return;
        }
        if (typeof window.html2canvas !== 'function' || !window.jspdf || !window.jspdf.jsPDF) {
          window.alert('PDF export is unavailable. Please check your internet connection and try again.');
          return;
        }

        exportButton.disabled = true;
        exportButton.textContent = 'Preparing PDF…';
        try {
          const canvas = await window.html2canvas(target, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            scrollX: 0,
            scrollY: 0,
            windowWidth: Math.max(target.scrollWidth, target.clientWidth)
          });
          const orientation = canvas.width > canvas.height ? 'landscape' : 'portrait';
          const pdf = new window.jspdf.jsPDF({ orientation, unit: 'mm', format: 'a4' });
          const pageWidth = pdf.internal.pageSize.getWidth();
          const pageHeight = pdf.internal.pageSize.getHeight();
          const sourcePageHeight = Math.floor(pageHeight * canvas.width / pageWidth);
          let sourceY = 0;
          let pageNumber = 0;

          while (sourceY < canvas.height) {
            const sliceHeight = Math.min(sourcePageHeight, canvas.height - sourceY);
            const pageCanvas = document.createElement('canvas');
            pageCanvas.width = canvas.width;
            pageCanvas.height = sliceHeight;
            pageCanvas.getContext('2d').drawImage(
              canvas, 0, sourceY, canvas.width, sliceHeight,
              0, 0, canvas.width, sliceHeight
            );
            if (pageNumber > 0) pdf.addPage();
            const renderedHeight = sliceHeight * pageWidth / canvas.width;
            pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.96), 'JPEG', 0, 0, pageWidth, renderedHeight);
            sourceY += sliceHeight;
            pageNumber += 1;
          }

          const activeType = main.querySelector('[data-book-type].is-active')?.dataset.bookType || 'single';
          const cashBookFileNames = {
            single: 'Cash-Book',
            double: 'Double-Cash-Book',
            petty: 'Petty-Cash-Book',
            triple: 'Triple-Cash-Book'
          };
          pdf.save((cashBookFileNames[activeType] || 'Cash-Book') + '.pdf');
        } catch (error) {
          console.error('Cash Book PDF export failed:', error);
          window.alert('Could not export the Cash Book PDF. Please try again.');
        } finally {
          exportButton.disabled = false;
          exportButton.textContent = originalLabel;
        }
      });

      select('single');
    }
  };

})();