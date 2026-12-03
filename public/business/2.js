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
            <button class="jamal-action-card business-action--files" type="button" data-view-files
              style="width:min(100%,132px);justify-self:start;border:0;background:linear-gradient(145deg,#0f766e,#0d9488);color:#fff;box-shadow:0 8px 22px rgb(13 148 136 / 22%);">
              <span class="jamal-action-card__title">📁 View Files</span>
            </button>
          </section>
        </section>`;
      main.querySelector('[data-open-transactions]').addEventListener('click', () => navigate('transactions'));
      main.querySelector('[data-view-files]').addEventListener('click', () => navigate('view-files'));
    }
  };
})();
