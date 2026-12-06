'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.allTransactions = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="all-transactions-page" aria-label="All transactions">
          <div class="all-transactions-toolbar">
            <label class="all-transactions-select"><input type="checkbox" data-select-all> ${tr('Select All')}</label>
            <button type="button" class="all-transactions-delete-selected" data-delete-selected disabled>🗑 ${tr('Delete Selected')} (<span data-selected-count>0</span>)</button>
          </div>
          <p class="all-transactions-feedback" role="status" aria-live="polite"></p>
          <div class="all-transactions-table-wrap">
            <table class="all-transactions-table">
              <thead><tr><th>${tr('Select')}</th><th>S/N</th><th>${tr('Date')}</th><th>${tr('Transaction Name')}</th><th>${tr('Amount')}</th><th>${tr('Flow Method')}</th><th>${tr('Type')}</th><th>${tr('Actions')}</th></tr></thead>
              <tbody data-transactions-body></tbody>
            </table>
          </div>
        </section>`;

      const body = main.querySelector('[data-transactions-body]');
      const feedback = main.querySelector('.all-transactions-feedback');
      const selectAll = main.querySelector('[data-select-all]');
      const deleteSelected = main.querySelector('[data-delete-selected]');
      const selectedCount = main.querySelector('[data-selected-count]');
      let records = [];

      const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[char]));
      const dateText = (value) => {
        const date = value && value.toDate ? value.toDate() : value ? new Date(value) : null;
        return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(swahili ? 'sw-TZ' : undefined) : '—';
      };
      const money = (value) => Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2, maximumFractionDigits: 2
      });

      const language = (() => { try { return localStorage.getItem('jamal-language') || 'en'; } catch (_) { return 'en'; } })();
      const swahili = language === 'sw';
      const words = {
        'Select All':'Chagua Zote','Delete Selected':'Futa Zilizochaguliwa','Select':'Chagua',
        'Date':'Tarehe','Transaction Name':'Jina la Muamala','Amount':'Kiasi',
        'Flow Method':'Mbinu ya Mtiririko','Type':'Aina','Actions':'Vitendo',
        'No transactions found for this business.':'Hakuna miamala iliyopatikana kwa biashara hii.',
        'Transactions could not be loaded.':'Miamala haikuweza kupakiwa.',
        'Transaction':'Muamala','transaction(s) found.':'muamala zimepatikana.',
        'Enter the transaction amount:':'Weka kiasi cha muamala:',
        'Enter transaction description:':'Weka maelezo ya muamala:',
        'Enter a valid amount greater than zero.':'Weka kiasi sahihi kinachozidi sifuri.',
        'Transaction updated successfully.':'Muamala umesasishwa kikamilifu.',
        'Could not update transaction.':'Muamala haukuweza kusasishwa.',
        'Delete this transaction?':'Unataka kufuta muamala huu?',
        'Transaction deleted successfully.':'Muamala umefutwa kikamilifu.',
        'Could not delete transaction.':'Muamala haukuweza kufutwa.',
        'Permanently delete ':'Futa kabisa ',
        ' selected transaction(s)?':' miamala iliyochaguliwa?',
        ' transaction(s) deleted successfully.':' miamala imefutwa kikamilifu.',
        'Could not delete selected transactions.':'Miamala iliyochaguliwa haikuweza kufutwa.',
        'CASH':'TASLIMU','CREDIT':'MKOPO','IN':'INGIA','OUT':'TOA',
        'SALES':'MAUZO','SALE':'UZAJI','SALARIES':'MISHAHARA','SALARY':'MSHAHARA',
        'REFUNDS RECEIVED':'MAREJESHO YALIYOPOKELEWA','CAPITAL INTRODUCED':'MTAJI ULIOINGIZWA',
        'PURCHASES':'MANUNUZI','PURCHASE':'UNUNUZI','SALES RETURN':'MAREJESHO YA MAUZO',
        'PURCHASES RETURN':'MAREJESHO YA MANUNUZI','GENERAL JOURNAL':'JARIDA LA JUMLA',
        'RENT':'KODI','TRANSPORT':'USAFIRI','UTILITIES':'HUDUMA ZA MIUNDOMBINU',
        'DRAWINGS':'MATUMIZI BINAFSI','LOAN':'MKOP0','INTEREST':'RIBA',
        'OTHER INCOME':'MAPATO MENGINE','OTHER EXPENSES':'MATUMIZI MENGINE'
      };
      const tr = (value) => swahili ? (words[String(value)] || String(value)) : String(value);
      const transactionName = (record) => {
        const raw = record.category || record.name || 'Transaction';
        return swahili ? (words[String(raw).trim().toUpperCase()] || raw) : raw;
      };

      const selectedIds = () => [...body.querySelectorAll('[data-row-select]:checked')].map((input) => input.value);

      function updateSelection() {
        const ids = selectedIds();
        selectedCount.textContent = String(ids.length);
        deleteSelected.disabled = ids.length === 0;
        const checks = [...body.querySelectorAll('[data-row-select]')];
        selectAll.checked = checks.length > 0 && checks.every((input) => input.checked);
        selectAll.indeterminate = ids.length > 0 && ids.length < checks.length;
      }

      function renderRows() {
        if (!records.length) {
          body.innerHTML = `<tr><td colspan="8" class="all-transactions-empty">${tr('No transactions found for this business.')}</td></tr>`;
          updateSelection();
          return;
        }
        body.innerHTML = records.map((record, index) => `
          <tr data-record-row="${escapeHtml(record.id)}">
            <td><input type="checkbox" data-row-select value="${escapeHtml(record.id)}" aria-label="${swahili ? 'Chagua muamala' : 'Select transaction'} ${index + 1}"></td>
            <td>${index + 1}</td>
            <td>${escapeHtml(dateText(record.createdAt))}</td>
            <td><strong>${escapeHtml(transactionName(record))}</strong>${record.description ? `<small>${escapeHtml(record.description)}</small>` : ''}</td>
            <td>${escapeHtml(money(record.amount))}</td>
            <td>${escapeHtml(tr(record.method || '—').toUpperCase())}</td>
            <td>${escapeHtml(tr(record.group || '—').toUpperCase())}</td>
            <td class="all-transactions-actions">
              <button type="button" data-edit-record="${escapeHtml(record.id)}" aria-label="Edit transaction">✏️</button>
              <button type="button" data-delete-record="${escapeHtml(record.id)}" aria-label="Delete transaction">🗑️</button>
            </td>
          </tr>`).join('');
        updateSelection();
      }

      async function loadRecords() {
        try {
          if (!window.JAMAL || !window.JAMAL.getBusinessTransactions) {
            throw new Error('Transaction service is not ready.');
          }
          if (window.JAMAL.ready) await window.JAMAL.ready;
          records = await window.JAMAL.getBusinessTransactions();
          renderRows();
          feedback.textContent = records.length + (swahili ? ' miamala imepatikana.' : ' transaction(s) found.');
        } catch (error) {
          feedback.textContent = error.message || 'Could not load transactions.';
          body.innerHTML = `<tr><td colspan="8" class="all-transactions-empty">${tr('Transactions could not be loaded.')}</td></tr>`;
        }
      }

      body.addEventListener('change', (event) => {
        if (event.target.matches('[data-row-select]')) updateSelection();
      });
      selectAll.addEventListener('change', () => {
        body.querySelectorAll('[data-row-select]').forEach((input) => { input.checked = selectAll.checked; });
        updateSelection();
      });

      body.addEventListener('click', async (event) => {
        const editButton = event.target.closest('[data-edit-record]');
        const deleteButton = event.target.closest('[data-delete-record]');
        if (editButton) {
          const record = records.find((item) => item.id === editButton.dataset.editRecord);
          if (!record) return;
          const amountText = window.prompt(tr('Enter the transaction amount:'), String(record.amount));
          if (amountText === null) return;
          const description = window.prompt(tr('Enter transaction description:'), record.description || '');
          if (description === null) return;
          const amount = Number(amountText);
          if (!Number.isFinite(amount) || amount <= 0) {
            feedback.textContent = tr('Enter a valid amount greater than zero.');
            return;
          }
          try {
            await window.JAMAL.updateBusinessTransaction(record.id, { amount, description });
            feedback.textContent = tr('Transaction updated successfully.');
            await loadRecords();
          } catch (error) { feedback.textContent = error.message || tr('Could not update transaction.'); }
        }
        if (deleteButton) {
          const record = records.find((item) => item.id === deleteButton.dataset.deleteRecord);
          if (!record || !window.confirm(tr('Delete this transaction?'))) return;
          try {
            await window.JAMAL.deleteBusinessTransactions([record.id]);
            feedback.textContent = tr('Transaction deleted successfully.');
            await loadRecords();
          } catch (error) { feedback.textContent = error.message || tr('Could not delete transaction.'); }
        }
      });

      deleteSelected.addEventListener('click', async () => {
        const ids = selectedIds();
        if (!ids.length) return;
        if (!window.confirm((swahili ? 'Futa kabisa ' : 'Permanently delete ') + ids.length + (swahili ? ' miamala iliyochaguliwa?' : ' selected transaction(s)?'))) return;
        deleteSelected.disabled = true;
        try {
          const result = await window.JAMAL.deleteBusinessTransactions(ids);
          feedback.textContent = result.deleted + (swahili ? ' miamala imefutwa kikamilifu.' : ' transaction(s) deleted successfully.');
          await loadRecords();
        } catch (error) {
          feedback.textContent = error.message || tr('Could not delete selected transactions.');
          updateSelection();
        }
      });

      loadRecords();
    }
  };
})();
