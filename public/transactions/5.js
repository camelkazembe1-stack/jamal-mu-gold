'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.allTransactions = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="all-transactions-page" aria-label="All transactions">
          <div class="all-transactions-toolbar">
            <label class="all-transactions-select"><input type="checkbox" data-select-all> Select All</label>
            <button type="button" class="all-transactions-delete-selected" data-delete-selected disabled>🗑 Delete Selected (<span data-selected-count>0</span>)</button>
          </div>
          <p class="all-transactions-feedback" role="status" aria-live="polite">Loading transactions...</p>
          <div class="all-transactions-table-wrap">
            <table class="all-transactions-table">
              <thead><tr><th>Select</th><th>S/N</th><th>Date</th><th>Transaction Name</th><th>Amount</th><th>Flow Method</th><th>Type</th><th>Actions</th></tr></thead>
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
        return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : '—';
      };
      const displayType = (record) => record.group === 'CASH WITHDRAWAL' ? 'NEUTRAL' : (record.group || '—');
      const displayName = (record) => String(record.category || record.name || 'Transaction').toLowerCase().split(' ').map((word) => word ? word[0].toUpperCase() + word.slice(1) : '').join(' ');
      const money = (value) => Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2, maximumFractionDigits: 2
      });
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
          body.innerHTML = '<tr><td colspan="8" class="all-transactions-empty">No transactions found for this business.</td></tr>';
          updateSelection();
          return;
        }
        body.innerHTML = records.map((record, index) => `
          <tr data-record-row="${escapeHtml(record.id)}">
            <td><input type="checkbox" data-row-select value="${escapeHtml(record.id)}" aria-label="Select transaction ${index + 1}"></td>
            <td>${index + 1}</td>
            <td>${escapeHtml(dateText(record.createdAt))}</td>
            <td><strong>${escapeHtml(displayName(record))}</strong>${record.description ? `<small>${escapeHtml(record.description)}</small>` : ''}</td>
            <td>${escapeHtml(money(record.amount))}</td>
            <td>${escapeHtml(record.method || '—')}</td>
            <td>${escapeHtml(displayType(record))}</td>
            <td class="all-transactions-actions">
              <button type="button" data-edit-record="${escapeHtml(record.id)}" aria-label="Edit transaction">✏️</button>
              <button type="button" data-delete-record="${escapeHtml(record.id)}" aria-label="Delete transaction">🗑️</button>
            </td>
          </tr>`).join('');
        updateSelection();
      }

      async function loadRecords() {
        feedback.textContent = 'Loading transactions...';
        try {
          if (!window.JAMAL || !window.JAMAL.getBusinessTransactions) {
            throw new Error('Transaction service is not ready. Refresh and try again.');
          }
          records = await window.JAMAL.getBusinessTransactions();
          renderRows();
          feedback.textContent = records.length + ' transaction(s) found.';
        } catch (error) {
          feedback.textContent = error.message || 'Could not load transactions.';
          body.innerHTML = '<tr><td colspan="8" class="all-transactions-empty">Transactions could not be loaded.</td></tr>';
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
          const amountText = window.prompt('Enter the transaction amount:', String(record.amount));
          if (amountText === null) return;
          const description = window.prompt('Enter transaction description:', record.description || '');
          if (description === null) return;
          const amount = Number(amountText);
          if (!Number.isFinite(amount) || amount <= 0) {
            feedback.textContent = 'Enter a valid amount greater than zero.';
            return;
          }
          try {
            await window.JAMAL.updateBusinessTransaction(record.id, { amount, description });
            feedback.textContent = 'Transaction updated successfully.';
            await loadRecords();
          } catch (error) { feedback.textContent = error.message || 'Could not update transaction.'; }
        }
        if (deleteButton) {
          const record = records.find((item) => item.id === deleteButton.dataset.deleteRecord);
          if (!record || !window.confirm('Delete this transaction?')) return;
          try {
            await window.JAMAL.deleteBusinessTransactions([record.id]);
            feedback.textContent = 'Transaction deleted successfully.';
            await loadRecords();
          } catch (error) { feedback.textContent = error.message || 'Could not delete transaction.'; }
        }
      });

      deleteSelected.addEventListener('click', async () => {
        const ids = selectedIds();
        if (!ids.length) return;
        if (!window.confirm('Permanently delete ' + ids.length + ' selected transaction(s)?')) return;
        deleteSelected.disabled = true;
        try {
          const result = await window.JAMAL.deleteBusinessTransactions(ids);
          feedback.textContent = result.deleted + ' transaction(s) deleted successfully.';
          await loadRecords();
        } catch (error) {
          feedback.textContent = error.message || 'Could not delete selected transactions.';
          updateSelection();
        }
      });

      loadRecords();
    }
  };
})();
