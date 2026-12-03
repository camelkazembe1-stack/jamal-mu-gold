'use strict';

(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.viewFiles = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page business-page" aria-label="Business files">
          <section class="jamal-page__grid" aria-label="Available files">
            <button class="jamal-action-card view-files-all" type="button" data-open-all-transactions>
              <span class="jamal-action-card__title">📋 All Transactions</span>
            </button>
            <button class="jamal-action-card view-files-cash-book" type="button" data-open-cash-book>
              <span class="jamal-action-card__title">📒 Cash Book</span>
            </button>
            <button class="jamal-action-card view-files-double-cash-book" type="button" data-open-double-cash-book>
              <span class="jamal-action-card__title">📚 Double Column Cash Book</span>
            </button>
          </section>
        </section>`;
      main.querySelector('[data-open-all-transactions]').addEventListener('click', () => navigate('all-transactions'));
      main.querySelector('[data-open-cash-book]').addEventListener('click', () => navigate('cash-book'));
      main.querySelector('[data-open-double-cash-book]').addEventListener('click', () => navigate('double-cash-book'));
    }
  };
})();