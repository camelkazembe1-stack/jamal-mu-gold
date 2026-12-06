'use strict';
(() => {
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.viewFiles = {
    render(main, navigate) {
      main.innerHTML = `
        <section class="jamal-page business-page" aria-label="Business files">
          <section class="jamal-page__grid" aria-label="Available files">
            <button class="jamal-action-card view-files-all" type="button" data-open-all-transactions><span class="jamal-action-card__title">📋 All Transactions</span></button>
            <button class="jamal-action-card view-files-cash-book" type="button" data-open-cash-book><span class="jamal-action-card__title">📒 Cash Book</span></button>
            <button class="jamal-action-card view-files-journals" type="button" data-open-journals><span class="jamal-action-card__title">📚 Journals</span></button>
            <button class="jamal-action-card view-files-ledger" type="button" data-open-ledger><span class="jamal-action-card__title">📖 Ledger</span></button>
            <button class="jamal-action-card view-files-trial-balance" type="button" data-open-trial-balance><span class="jamal-action-card__title">⚖️ Trial Balance</span></button>
            <button class="jamal-action-card view-files-income-statement" type="button" data-open-income-statement><span class="jamal-action-card__title">📊 Income Statement</span></button>
            <button class="jamal-action-card view-files-balance-sheet" type="button" data-open-balance-sheet><span class="jamal-action-card__title">⚖️ Balance Sheet</span></button>
          </section>
        </section>`;
      main.querySelector('[data-open-all-transactions]').addEventListener('click', () => navigate('all-transactions'));
      main.querySelector('[data-open-cash-book]').addEventListener('click', () => navigate('cash-book'));
      main.querySelector('[data-open-journals]').addEventListener('click', () => navigate('journals'));
      main.querySelector('[data-open-ledger]').addEventListener('click', () => navigate('ledger'));
      main.querySelector('[data-open-trial-balance]').addEventListener('click', () => navigate('trial-balance'));
      main.querySelector('[data-open-income-statement]').addEventListener('click', () => navigate('income-statement'));
      main.querySelector('[data-open-balance-sheet]').addEventListener('click', () => navigate('balance-sheet'));
    }
  };
})();