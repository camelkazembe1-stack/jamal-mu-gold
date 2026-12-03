'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.transactions = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page transaction-page" aria-label="Transactions">
          <section class="transaction-groups" aria-label="Transaction categories">
            <section class="transaction-group" aria-labelledby="transaction-in-title">
              <h2 id="transaction-in-title">IN</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="CAPITAL" type="button"><span>🏛️ Capital</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="SALES" type="button"><span>💰 Sales</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="COMMISSION RECEIVED" type="button"><span>🤝 Commission Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="DISCOUNT RECEIVED" type="button"><span>🏷️ Discount Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="RENT RECEIVED" type="button"><span>🏠 Rent Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="INTEREST RECEIVED" type="button"><span>📈 Interest Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="LOAN RECEIVED" type="button"><span>🏦 Loan Received</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="DEBTORS" type="button"><span>👥 Debtors</span></button>
                <button class="jamal-action-card" data-transaction-group="IN" data-transaction-category="OTHER INCOME" type="button"><span>💵 Other Income</span></button>
              </div>
            </section>
            <section class="transaction-group" aria-labelledby="transaction-out-title">
              <h2 id="transaction-out-title">OUT</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="PURCHASES" type="button"><span>🛒 Purchases</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="RENT PAID" type="button"><span>🏠 Rent Paid</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="COMMISSION PAID" type="button"><span>🤝 Commission Paid</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="DISCOUNT ALLOWED" type="button"><span>🏷️ Discount Allowed</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="SALARIES" type="button"><span>👔 Salaries</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="WAGES" type="button"><span>🧰 Wages</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="ELECTRICITY" type="button"><span>💡 Electricity</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="INSURANCE" type="button"><span>🛡️ Insurance</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="DRAWINGS" type="button"><span>💸 Drawings</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="CREDITORS" type="button"><span>👥 Creditors</span></button>
                <button class="jamal-action-card" data-transaction-group="OUT" data-transaction-category="OTHER EXPENSES" type="button"><span>💳 Other Expenses</span></button>
              </div>
            </section>
            <section class="transaction-group" aria-labelledby="transaction-contra-title">
              <h2 id="transaction-contra-title">CONTRA</h2>
              <div class="transaction-group__buttons">
                <button class="jamal-action-card" data-transaction-group="CONTRA" data-transaction-category="DEPOSIT" type="button"><span>🏦 Deposit</span></button>
                <button class="jamal-action-card" data-transaction-group="CONTRA" data-transaction-category="WITHDRAWAL" type="button"><span>💸 Withdraw</span></button>
              </div>
            </section>
          </section>
          <section class="transaction-workflow" hidden aria-live="polite">
            <h2 class="transaction-step-title"></h2>
            <form class="transaction-step-content transaction-all-fields" data-transaction-form>
              <label>Amount
                <input name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="Enter amount">
              </label>
              <label>Description (optional)
                <input name="description" type="text" maxlength="160" placeholder="Enter transaction details">
              </label>
              <fieldset class="transaction-fieldset" data-payment-section>
                <legend>Payment method</legend>
                <div class="transaction-methods">
                  <button type="button" class="transaction-choice" data-method="CASH" aria-pressed="false"><span>💵 Cash</span></button>
                  <button type="button" class="transaction-choice" data-method="CREDIT" aria-pressed="false"><span>🧾 Credit</span></button>
                  <button type="button" class="transaction-choice" data-method="BANK" aria-pressed="false"><span>🏦 Bank</span></button>
                </div>
              </fieldset>
              <label data-name-section hidden>Name
                <input name="counterparty" type="text" maxlength="120" autocomplete="name" placeholder="Enter person or business name">
              </label>
              <fieldset class="transaction-fieldset" data-charges-section hidden>
                <legend>Are there bank charges?</legend>
                <div class="transaction-methods transaction-charge-methods">
                  <button type="button" class="transaction-choice" data-charges="NO" aria-pressed="false"><span>✅ Without charges</span></button>
                  <button type="button" class="transaction-choice" data-charges="YES" aria-pressed="false"><span>➕ With charges</span></button>
                </div>
              </fieldset>
              <label data-charge-amount-section hidden>Charges amount
                <input name="charges" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Enter charges">
              </label>
              <button class="transaction-submit" type="submit">Save transaction</button>
            </form>
            <p class="transaction-feedback" role="status" aria-live="polite"></p>
          </section>
        </section>`;

      const groups = main.querySelector('.transaction-groups');
      const workflow = main.querySelector('.transaction-workflow');
      const title = main.querySelector('.transaction-step-title');
      const form = main.querySelector('[data-transaction-form]');
      const feedback = main.querySelector('.transaction-feedback');
      const paymentSection = main.querySelector('[data-payment-section]');
      const nameSection = main.querySelector('[data-name-section]');
      const chargesSection = main.querySelector('[data-charges-section]');
      const chargeAmountSection = main.querySelector('[data-charge-amount-section]');
      let group = '';
      let category = '';
      let method = '';
      let chargesChoice = '';
      let pendingRecords = null;

      // If the user signs in from the save prompt, finish the save they requested.
      window.addEventListener('jamal:auth-state', (event) => {
        if (event.detail && event.detail.user && pendingRecords) {
          const records = pendingRecords;
          pendingRecords = null;
          saveRecords(records);
        }
      });

      function setPressed(selector, attribute, value) {
        form.querySelectorAll(selector).forEach((button) => {
          button.setAttribute('aria-pressed', String(button.getAttribute(attribute) === value));
        });
      }

      function updateConditionalFields() {
        const needsName = method === 'CREDIT' || method === 'BANK';
        nameSection.hidden = !needsName;
        form.elements.counterparty.required = needsName;
        const needsChargesChoice = group === 'OUT' && method === 'BANK';
        chargesSection.hidden = !needsChargesChoice;
        const needsChargeAmount = needsChargesChoice && chargesChoice === 'YES';
        chargeAmountSection.hidden = !needsChargeAmount;
        form.elements.charges.required = needsChargeAmount;
      }

      form.querySelectorAll('[data-method]').forEach((button) => {
        button.addEventListener('click', () => {
          method = button.dataset.method;
          setPressed('[data-method]', 'data-method', method);
          updateConditionalFields();
        });
      });

      form.querySelectorAll('[data-charges]').forEach((button) => {
        button.addEventListener('click', () => {
          chargesChoice = button.dataset.charges;
          setPressed('[data-charges]', 'data-charges', chargesChoice);
          updateConditionalFields();
        });
      });

      main.querySelectorAll('[data-transaction-group][data-transaction-category]').forEach((button) => {
        button.addEventListener('click', () => {
          group = button.dataset.transactionGroup;
          category = button.dataset.transactionCategory;
          method = '';
          chargesChoice = '';
          form.reset();
          form.querySelectorAll('[aria-pressed="true"]').forEach((item) => item.setAttribute('aria-pressed', 'false'));
          title.textContent = group + ' — ' + category;
          paymentSection.hidden = !(group === 'IN' || group === 'OUT');
          updateConditionalFields();
          feedback.textContent = '';
          workflow.hidden = false;
          groups.hidden = true;
          form.elements.amount.focus();
        });
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        if ((group === 'IN' || group === 'OUT') && !method) {
          feedback.textContent = 'Please select a payment method.';
          return;
        }
        if (group === 'OUT' && method === 'BANK' && !chargesChoice) {
          feedback.textContent = 'Please choose whether there are bank charges.';
          return;
        }
        const amount = Math.round(Number(form.elements.amount.value) * 100) / 100;
        const description = form.elements.description.value.trim();
        const counterpartyName = form.elements.counterparty.value.trim();
        const records = [{
          group,
          category,
          amount,
          ...(method ? { method } : {}),
          ...(counterpartyName ? { counterpartyName } : {}),
          description
        }];
        if (group === 'OUT' && method === 'BANK' && chargesChoice === 'YES') {
          const charges = Math.round(Number(form.elements.charges.value) * 100) / 100;
          records.push({
            group: 'OUT',
            category: 'BANK CHARGES',
            amount: charges,
            method: 'BANK',
            counterpartyName,
            description: 'Bank charges for related transaction'
          });
        }
        try {
          const authenticated = window.JAMAL && window.JAMAL.isAuthenticated
            ? await window.JAMAL.isAuthenticated
            : false;
          if (!authenticated) {
            pendingRecords = records;
            window.dispatchEvent(new CustomEvent('jamal:require-login'));
            feedback.textContent = 'Sign in with Google to save this transaction.';
            return;
          }
        } catch (error) {
          pendingRecords = records;
          window.dispatchEvent(new CustomEvent('jamal:require-login'));
          feedback.textContent = 'Sign in with Google to save this transaction.';
          return;
        }
        await saveRecords(records);
      });

      async function saveRecords(records) {
        const buttons = form.querySelectorAll('button');
        buttons.forEach((button) => { button.disabled = true; });
        feedback.textContent = 'Saving transaction...';
        try {
          if (!window.JAMAL || !window.JAMAL.isAuthenticated || !(await window.JAMAL.isAuthenticated)) {
            window.dispatchEvent(new CustomEvent('jamal:require-login'));
            throw new Error('Please sign in with Google before saving.');
          }
          if (!window.JAMAL.ready || !window.JAMAL.saveTransactionGroup) {
            throw new Error('JAMAL database service is not ready. Please refresh and try again.');
          }
          await window.JAMAL.ready;
          await window.JAMAL.saveTransactionGroup(records);
          feedback.textContent = records.length === 2
            ? 'Transaction and separate bank charges transaction saved successfully.'
            : 'Transaction saved successfully.';
          if (typeof navigate === 'function') {
            navigate('business');
          } else {
            window.dispatchEvent(new CustomEvent('jamal:navigate', {
              detail: { section: 'business' }
            }));
          }
        } catch (error) {
          console.error('JAMAL transaction save failed:', error);
          feedback.textContent = error.message || 'Could not save transaction. Please try again.';
          buttons.forEach((button) => { button.disabled = false; });
        }
      }
    }
  };
})();
