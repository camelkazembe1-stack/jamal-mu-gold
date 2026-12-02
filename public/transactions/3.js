'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.transactions = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page transaction-page" aria-labelledby="transaction-title">
          <header class="jamal-page__header">
            <button class="jamal-back" type="button" data-transaction-back>← Business</button>
            <h1 id="transaction-title">Add Transaction</h1>
            <p>Select a transaction group.</p>
          </header>
          <section class="transaction-groups" aria-label="Transaction categories">
            <section class="transaction-group" aria-labelledby="transaction-in-title">
              <h2 id="transaction-in-title">IN</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="SALES" type="button"><span class="transaction-button-label">Sales</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="COMMISSION RECEIVED" type="button"><span class="transaction-button-label">Commission Received</span></button>
              </div>
            </section>
            <section class="transaction-group" aria-labelledby="transaction-out-title">
              <h2 id="transaction-out-title">OUT</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="PURCHASES" type="button"><span class="transaction-button-label">Purchases</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="RENT" type="button"><span class="transaction-button-label">Rent</span></button>
              </div>
            </section>
            <section class="transaction-group" aria-labelledby="transaction-contra-title">
              <h2 id="transaction-contra-title">CONTRA</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="CONTRA" data-transaction-category="DEPOSIT" type="button"><span class="transaction-button-label">Deposit</span></button>
              </div>
            </section>
            <section class="transaction-group" aria-label="Other transaction">
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="CASH WITHDRAWAL" data-transaction-category="CASH WITHDRAWAL" type="button"><span class="transaction-button-label">Cash Withdrawal</span></button>
              </div>
            </section>
          </section>
          <section class="transaction-workflow" hidden aria-live="polite">
            <h2 class="transaction-step-title"></h2>
            <div class="transaction-step-content"></div>
            <p class="transaction-feedback" role="status" aria-live="polite"></p>
          </section>
        </section>`;

      main.querySelector('[data-transaction-back]').addEventListener('click', () => navigate('business'));
      const groups = main.querySelector('.transaction-groups');
      const workflow = main.querySelector('.transaction-workflow');
      const stepTitle = main.querySelector('.transaction-step-title');
      const content = main.querySelector('.transaction-step-content');
      const feedback = main.querySelector('.transaction-feedback');
      let group = '';
      let category = '';
      let amount = 0;
      let method = '';
      let counterpartyName = '';

      const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      })[char]);

      function showStep(title, markup) {
        workflow.hidden = false;
        stepTitle.textContent = title;
        content.innerHTML = markup;
        feedback.textContent = '';
      }

      function amountStep() {
        showStep(group + ' — ' + category + ' transaction', `
          <form class="transaction-step-form" data-amount-form>
            <label>Amount
              <input name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="Enter amount">
            </label>
            <label>Description (optional)
              <input name="description" type="text" maxlength="160" placeholder="Enter transaction details">
            </label>
            <button class="transaction-submit" type="submit">Continue</button>
          </form>`);
        content.querySelector('[data-amount-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (!form.reportValidity()) return;
          amount = Number(form.elements.amount.value);
          if (!Number.isFinite(amount) || amount <= 0) {
            form.elements.amount.setCustomValidity('Enter an amount greater than zero.');
            form.elements.amount.reportValidity();
            form.elements.amount.setCustomValidity('');
            return;
          }
          amount = Math.round(amount * 100) / 100;
          description = form.elements.description.value.trim();
          methodStep();
        });
      }

      let description = '';

      function methodStep() {
        showStep('Select payment method', `
          <div class="transaction-methods">
            <button type="button" class="transaction-choice" data-method="CASH"><span class="transaction-button-label">Cash</span></button>
            <button type="button" class="transaction-choice" data-method="CREDIT"><span class="transaction-button-label">Credit</span></button>
            <button type="button" class="transaction-choice" data-method="BANK"><span class="transaction-button-label">Bank</span></button>
          </div>`);
        content.querySelectorAll('[data-method]').forEach((button) => {
          button.addEventListener('click', () => {
            method = button.dataset.method;
            if (method === 'CASH') {
              saveRecords([{ group, amount, method, description }]);
            } else {
              nameStep();
            }
          });
        });
      }

      function nameStep() {
        showStep(method === 'BANK' && group === 'OUT' ? 'Enter name before bank charges choice' : 'Enter name', `
          <form class="transaction-step-form" data-name-form>
            <label>Name
              <input name="counterparty" type="text" maxlength="120" required autocomplete="name" placeholder="Enter person or business name">
            </label>
            <button class="transaction-submit" type="submit">Continue</button>
          </form>`);
        const nameInput = content.querySelector('[name="counterparty"]');
        content.querySelector('[data-name-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          if (!event.currentTarget.reportValidity()) return;
          counterpartyName = nameInput.value.trim();
          if (!counterpartyName) {
            nameInput.setCustomValidity('Enter a name.');
            nameInput.reportValidity();
            nameInput.setCustomValidity('');
            return;
          }
          if (group === 'OUT' && method === 'BANK') chargesChoiceStep();
          else saveRecords([{ group, amount, method, counterpartyName, description }]);
        });
      }

      function chargesChoiceStep() {
        showStep('Bank charges', `
          <p class="transaction-instruction">Name: <strong>${escapeHtml(counterpartyName)}</strong></p>
          <p>Are there bank charges?</p>
          <div class="transaction-methods">
            <button type="button" class="transaction-choice" data-charges="NO"><span class="transaction-button-label">Without charges</span></button>
            <button type="button" class="transaction-choice" data-charges="YES"><span class="transaction-button-label">With charges</span></button>
          </div>`);
        content.querySelector('[data-charges="NO"]').addEventListener('click', () => {
          saveRecords([{ group, amount, method, counterpartyName, description }]);
        });
        content.querySelector('[data-charges="YES"]').addEventListener('click', chargesAmountStep);
      }

      function chargesAmountStep() {
        showStep('Enter bank charges', `
          <p class="transaction-instruction">Name: <strong>${escapeHtml(counterpartyName)}</strong></p>
          <form class="transaction-step-form" data-charges-form>
            <label>Charges amount
              <input name="charges" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="Enter charges">
            </label>
            <button class="transaction-submit" type="submit">Save transaction and charges</button>
          </form>`);
        content.querySelector('[data-charges-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (!form.reportValidity()) return;
          const charges = Number(form.elements.charges.value);
          if (!Number.isFinite(charges) || charges <= 0) {
            form.elements.charges.setCustomValidity('Enter charges greater than zero.');
            form.elements.charges.reportValidity();
            form.elements.charges.setCustomValidity('');
            return;
          }
          const mainTransaction = { group, amount, method, counterpartyName, description };
          const chargesTransaction = {
            group: 'OUT',
            category: 'BANK CHARGES',
            amount: Math.round(charges * 100) / 100,
            method: 'BANK',
            counterpartyName,
            description: 'Bank charges for related transaction'
          };
          saveRecords([mainTransaction, chargesTransaction]);
        });
      }

      async function saveRecords(records) {
        const buttons = content.querySelectorAll('button');
        buttons.forEach((button) => { button.disabled = true; });
        feedback.textContent = 'Saving transaction...';
        try {
          if (!window.JAMAL || !window.JAMAL.ready || !window.JAMAL.saveTransactionGroup) {
            throw new Error('JAMAL database service is not ready. Please refresh and try again.');
          }
          await window.JAMAL.ready;
          const result = await window.JAMAL.saveTransactionGroup(records.map((record) => ({ ...record, category: record.category || category })));
          feedback.textContent = records.length === 2
            ? 'Transaction and separate bank charges transaction saved successfully.'
            : 'Transaction saved successfully.';
          content.insertAdjacentHTML('beforeend', '<p class="transaction-success">Saved successfully.</p><button type="button" class="transaction-choice" data-new-transaction><span class="transaction-button-label">Add another transaction</span></button>');
          content.querySelector('[data-new-transaction]').addEventListener('click', () => {
            group = ''; category = ''; amount = 0; method = ''; counterpartyName = ''; description = '';
            workflow.hidden = true;
            groups.hidden = false;
          });
        } catch (error) {
          console.error('JAMAL transaction save failed:', error);
          feedback.textContent = error.message || 'Could not save transaction. Please try again.';
          buttons.forEach((button) => { button.disabled = false; });
        }
      }

      main.querySelectorAll('[data-transaction-group][data-transaction-category]').forEach((button) => {
        button.addEventListener('click', () => {
          group = button.dataset.transactionGroup;
          category = button.dataset.transactionCategory;
          groups.hidden = true;
          amount = 0; method = ''; counterpartyName = ''; description = '';
          if (group === 'IN' || group === 'OUT') amountStep();
          else amountStep();
        });
      });
    }
  };
})();
