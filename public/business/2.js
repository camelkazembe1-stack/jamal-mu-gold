'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.business = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page business-page" aria-label="Business actions">
          <section class="jamal-page__grid" aria-label="Business actions">
            <button class="jamal-action-card business-action--transactions" type="button" data-open-transactions>
              <span class="jamal-action-card__title">🧾 Add Transaction</span>
            </button>
          </section>
        </section>`;
      main.querySelector('[data-open-transactions]').addEventListener('click', () => navigate('transactions'));
    }
  };
})();
