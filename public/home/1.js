'use strict';

document.addEventListener('DOMContentLoaded', () => {
  // The page owns the route list and explicitly supplies it to the shared sidebar.
  // Keep this list aligned with the page renderers registered below.
  const navigationItems = [
    { id: 'home', label: 'Home', icon: '⌂' },
    { id: 'business', label: 'Business', icon: '▦' },
    { id: 'transactions', label: '🧾 Add Transaction', icon: '＋' },
    { id: 'view-files', label: '📁 View Files', icon: '▤' },
    { id: 'all-transactions', label: '📋 All Transactions', icon: '▦' },
    { id: 'cash-book', label: '📒 Cash Book', icon: '▤' }
  ];
  if (window.JAMAL_SIDEBAR && typeof window.JAMAL_SIDEBAR.mount === 'function') {
    window.JAMAL_SIDEBAR.mount({ items: navigationItems });
  }

  const main = document.querySelector('main');
  if (!main) return;

  const homeMarkup = main.innerHTML;
  const loadedScripts = new Set();
  const loadedStyles = new Set();

  function loadStyle(path) {
    if (loadedStyles.has(path)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = path;
    document.head.appendChild(link);
    loadedStyles.add(path);
  }

  function loadScript(path) {
    if (loadedScripts.has(path)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = path;
      script.onload = () => { loadedScripts.add(path); resolve(); };
      script.onerror = () => reject(new Error('Could not load ' + path));
      document.body.appendChild(script);
    });
  }

  function setActiveSidebarPage(page) {
    const activePage = page;
    document.querySelectorAll('.jamal-sidebar__item[data-section]').forEach((button) => {
      button.setAttribute('aria-current', button.dataset.section === activePage ? 'page' : 'false');
    });
  }

  async function showPage(page) {
    setActiveSidebarPage(page);
    if (page === 'home') {
      main.innerHTML = homeMarkup;
      main.className = 'home jamal-app-content';
      return;
    }

    const pages = {
      business: { script: '/business/2.js', style: '/business/2.css', key: 'business' },
      transactions: { script: '/transactions/3.js', style: '/transactions/3.css', key: 'transactions' },
      'view-files': { script: '/transactions/4.js', style: '/transactions/4.css', key: 'viewFiles' },
      'all-transactions': { script: '/transactions/5.js', style: '/transactions/5.css', key: 'allTransactions' },
      'cash-book': { script: '/transactions/6.js', style: '/transactions/6.css', key: 'cashBook' }
    };
    const target = pages[page];
    if (!target) return;

    try {
      loadStyle(target.style);
      await loadScript(target.script);
      const renderer = window.JAMAL_PAGES && window.JAMAL_PAGES[target.key];
      if (!renderer) throw new Error('Page renderer is unavailable.');
      main.className = 'jamal-app-content';
      renderer.render(main, (nextPage) => showPage(nextPage));
    } catch (error) {
      main.innerHTML = '<section class="jamal-page"><h1>Page unavailable</h1><p>Please try again.</p><button type="button" data-return-home>Return Home</button></section>';
      const homeButton = main.querySelector('[data-return-home]');
      if (homeButton) homeButton.addEventListener('click', () => showPage('home'));
      console.error('JAMAL page loading failed:', error);
    }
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

  const businessButton = document.getElementById('business-button');
  if (businessButton) {
    businessButton.addEventListener('click', () => showPage('business'));
  }
});
