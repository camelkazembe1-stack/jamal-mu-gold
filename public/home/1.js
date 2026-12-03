'use strict';

document.addEventListener('DOMContentLoaded', () => {
  // The page owns the route list and explicitly supplies it to the shared sidebar.
  const navigationItems = [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'business', label: 'Business', icon: '🏢' },
    { id: 'transactions', label: 'Add Transaction', icon: '🧾' },
    { id: 'view-files', label: 'View Files', icon: '📁' },
    { id: 'all-transactions', label: 'All Transactions', icon: '📋' },
    { id: 'cash-book', label: 'Cash Book', icon: '📖' },
    { id: 'double-cash-book', label: 'Double Column Cash Book', icon: '📘' }
  ];
  if (window.JAMAL_SIDEBAR && typeof window.JAMAL_SIDEBAR.mount === 'function') {
    window.JAMAL_SIDEBAR.mount({ items: navigationItems });
  }

  const main = document.querySelector('main');
  if (!main) return;
  const homeMarkup = main.innerHTML;
  const LAST_PAGE_KEY = 'jamal:last-page';

  function rememberPage(page) {
    try {
      sessionStorage.setItem(LAST_PAGE_KEY, page);
    } catch (error) {
      // Page navigation must continue even when browser storage is unavailable.
    }
  }

  function getRememberedPage() {
    try {
      const page = sessionStorage.getItem(LAST_PAGE_KEY);
      return page === 'home' || Object.prototype.hasOwnProperty.call(pages, page)
        ? page
        : 'home';
    } catch (error) {
      return 'home';
    }
  }

  function setActiveSidebarPage(page) {
    document.querySelectorAll('.jamal-sidebar__item[data-section]').forEach((button) => {
      button.setAttribute('aria-current', button.dataset.section === page ? 'page' : 'false');
    });
  }

  // All page scripts and styles are included by the entry HTML before this controller.
  // Navigation therefore only swaps already-available page content; it never waits for
  // a script, stylesheet, network request, or database request.
  const pages = {
    business: 'business',
    transactions: 'transactions',
    'view-files': 'viewFiles',
    'all-transactions': 'allTransactions',
    'cash-book': 'cashBook',
    'double-cash-book': 'doubleCashBook'
  };

  function showPage(page) {
    const rendererKey = pages[page];
    if (page === 'home') {
      rememberPage(page);
      setActiveSidebarPage(page);
      main.innerHTML = homeMarkup;
      main.className = 'home jamal-app-content';
      return;
    }
    if (!rendererKey) return;

    const renderer = window.JAMAL_PAGES && window.JAMAL_PAGES[rendererKey];
    if (!renderer || typeof renderer.render !== 'function') {
      console.error('JAMAL page renderer is unavailable:', page);
      return;
    }

    rememberPage(page);
    setActiveSidebarPage(page);
    main.className = 'jamal-app-content';
    renderer.render(main, showPage);
  }

  window.addEventListener('jamal:navigate', (event) => {
    const page = event.detail && event.detail.section;
    if (page) showPage(page);
  });

  if (window.JAMAL && window.JAMAL.ready) {
    window.JAMAL.ready.catch((error) => {
      console.error('JAMAL services failed to initialize:', error);
    });
  }

  // Delegate Home tile clicks from the persistent main element. Home markup is
  // recreated when returning to Home, so direct listeners on its buttons are lost.
  main.addEventListener('click', (event) => {
    const businessButton = event.target.closest('#business-button');
    if (businessButton && main.contains(businessButton)) {
      showPage('business');
    }
  });

  // Restore the last valid page in this tab after a browser refresh.
  showPage(getRememberedPage());
});
