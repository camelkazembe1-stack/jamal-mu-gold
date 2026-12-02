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
          <section class="jamal-page__grid" aria-label="Transaction groups">
            <button class="jamal-action-card" data-transaction-group="IN" type="button">IN — Sales, commission received</button>
            <button class="jamal-action-card" data-transaction-group="OUT" type="button">OUT — Purchases, rent</button>
            <button class="jamal-action-card" data-transaction-group="CONTRA DEPOSIT" type="button">CONTRA — Deposit</button>
            <button class="jamal-action-card" data-transaction-group="CASH WITHDRAWAL" type="button">Cash Withdrawal</button>
          </section>
          <form class="transaction-form" hidden>
            <h2 class="transaction-form__title"></h2>
            <label>Amount
              <input name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="Enter amount">
            </label>
            <label>Description (optional)
              <input name="description" type="text" maxlength="160" placeholder="Enter transaction details">
            </label>
            <button class="transaction-submit" type="submit">Continue</button>
            <p class="transaction-feedback" role="status" aria-live="polite"></p>
          </form>
        </section>`;

      main.querySelector('[data-transaction-back]').addEventListener('click', () => navigate('business'));
      const form = main.querySelector('.transaction-form');
      const amount = form.elements.amount;
      const title = form.querySelector('.transaction-form__title');
      const feedback = form.querySelector('.transaction-feedback');
      let selectedGroup = '';

      main.querySelectorAll('[data-transaction-group]').forEach((button) => {
        button.addEventListener('click', () => {
          selectedGroup = button.dataset.transactionGroup;
          main.querySelectorAll('[data-transaction-group]').forEach((item) => {
            item.setAttribute('aria-pressed', String(item === button));
          });
          title.textContent = selectedGroup + ' transaction amount';
          feedback.textContent = '';
          form.hidden = false;
          amount.focus();
        });
      });

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const enteredAmount = Number(amount.value);
        if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
          amount.setCustomValidity('Enter an amount greater than zero.');
          amount.reportValidity();
          amount.setCustomValidity('');
          return;
        }
        feedback.textContent = 'Amount entered: ' + new Intl.NumberFormat(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }).format(enteredAmount) + '. Transaction details are ready for the next step.';
      });
    }
  };
})();
