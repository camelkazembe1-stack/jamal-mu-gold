'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.business = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page business-page" aria-labelledby="business-title">
          <header class="jamal-page__header">
            <button class="jamal-back" type="button" data-business-back>← Home</button>
            <h1 id="business-title">Business</h1>
            <p>Manage business activities and transactions.</p>
          </header>
          <section class="jamal-page__grid" aria-label="Business actions">
            <button class="jamal-action-card" type="button" data-open-transactions>
              <span class="jamal-action-card__title">Add Transaction</span>
              <span class="jamal-action-card__description">Record money received, paid, or transferred.</span>
            </button>
          </section>
        </section>`;
      main.querySelector('[data-business-back]').addEventListener('click', () => navigate('home'));
      main.querySelector('[data-open-transactions]').addEventListener('click', () => navigate('transactions'));
    }
  };
})();
