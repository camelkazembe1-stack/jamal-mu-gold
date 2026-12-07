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
    { id: 'ledger', label: 'Ledger', icon: '📒' },
    { id: 'financial-reports', label: 'Financial Reports', icon: '📊' },
    { id: 'journals', label: 'Journal', icon: '📚' },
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
    const activeChild = document.querySelector('.jamal-sidebar__submenu .jamal-sidebar__item[aria-current="page"]');
    const group = activeChild && activeChild.closest('.jamal-sidebar__group');
    if (group) {
      group.classList.add('is-expanded');
      const toggle = group.querySelector('.jamal-sidebar__group-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
    }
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
    journals: 'journals',
    ledger: 'ledger',
    'trial-balance': 'trialBalance',
    'financial-reports': 'financialReports',
    'sales-journal': 'journal-sales',
    'sales-return-journal': 'journal-salesreturn',
    'purchases-journal': 'journal-purchases',
    'purchases-return-journal': 'journal-purchasesreturn',
    'general-journal': 'journal-general',
    'admin-users': 'adminUsers'
  };

  
  // Financial Reports follows the Cash Book tab arrangement. Only the selected
  // report is rendered, and it occupies the full available application workspace.
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.financialReports = {
    render(container) {
      if (!document.getElementById('jamal-financial-reports-layout')) {
        const style = document.createElement('style');
        style.id = 'jamal-financial-reports-layout';
        style.textContent = [
          '.financial-reports-shell{display:flex;flex-direction:column;width:100%;min-width:0;min-height:calc(100vh - 28px)}',
          '.financial-reports-tabs{flex:0 0 auto}',
          '.financial-reports-view{width:100%;min-width:0;flex:1 1 auto}',
          '.financial-reports-view .income-statement-page,.financial-reports-view .balance-sheet-page,.financial-reports-view .cash-flow-page{width:100%;max-width:none;min-height:calc(100vh - 105px);margin:0;padding:12px 0 28px}',
          '.financial-reports-view .income-wrap,.financial-reports-view .balance-sheet-wrap,.financial-reports-view .cash-flow-wrap{width:100%;max-width:none;overflow-x:auto}',
          '.financial-reports-view .income-table,.financial-reports-view .balance-sheet-table,.financial-reports-view .cash-flow-table{width:100%}',
          '@media(max-width:767px){.financial-reports-shell{min-height:calc(100vh - 12px)}.financial-reports-view .income-statement-page,.financial-reports-view .balance-sheet-page,.financial-reports-view .cash-flow-page{min-height:calc(100vh - 100px);padding:10px 0 20px}}'
        ].join('');
        document.head.appendChild(style);
      }

      const reportTabs = [
        { key: 'income-statement', label: 'Income Statement', renderer: 'incomeStatement' },
        { key: 'balance-sheet', label: 'Balance Sheet', renderer: 'balanceSheet' },
        { key: 'cash-flow-statement', label: 'Cash Flow Statement', renderer: 'cashFlowStatement' }
      ];
      container.innerHTML =
        '<section class="cash-book-shell financial-reports-shell" aria-label="Financial Reports">' +
          '<nav class="cash-book-tabs financial-reports-tabs" aria-label="Financial report type">' +
            reportTabs.map((tab, index) =>
              '<button type="button" class="cash-book-tab' + (index === 0 ? ' is-active' : '') +
              '" data-financial-report-tab="' + tab.key + '" aria-pressed="' + (index === 0 ? 'true' : 'false') + '">' +
              tab.label + '</button>'
            ).join('') +
          '</nav>' +
          '<div class="cash-book-view financial-reports-view" data-financial-reports-view></div>' +
        '</section>';

      const panel = container.querySelector('[data-financial-reports-view]');
      const buttons = Array.from(container.querySelectorAll('[data-financial-report-tab]'));
      function select(tab) {
        buttons.forEach((button) => {
          const active = button.dataset.financialReportTab === tab.key;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        const renderer = window.JAMAL_PAGES[tab.renderer];
        if (!renderer || typeof renderer.render !== 'function') {
          panel.innerHTML = '<p class="cash-book-inline-error" role="alert">This financial report is not available.</p>';
          return;
        }
        renderer.render(panel);
      }
      buttons.forEach((button) => {
        button.addEventListener('click', () => {
          const tab = reportTabs.find((item) => item.key === button.dataset.financialReportTab);
          if (tab) select(tab);
        });
      });
      select(reportTabs[0]);
    }
  };

  // Journal uses the same tabbed navigation pattern as Cash Book while
  // retaining each journal's existing accounting renderer and data rules.
  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.journals = {
    render(container) {
      const journalTabs = [
        { route: 'sales-journal', key: 'sales', label: 'Sales Journal', renderer: 'journal-sales' },
        { route: 'sales-return-journal', key: 'sales-return', label: 'Sales Return Journal', renderer: 'journal-salesreturn' },
        { route: 'purchases-journal', key: 'purchases', label: 'Purchases Journal', renderer: 'journal-purchases' },
        { route: 'purchases-return-journal', key: 'purchases-return', label: 'Purchases Return Journal', renderer: 'journal-purchasesreturn' },
        { route: 'general-journal', key: 'general', label: 'General Journal', renderer: 'journal-general' }
      ];
      container.innerHTML =
        '<section class="journal-shell" aria-label="Journal">' +
          '<nav class="journal-tabs" aria-label="Journal type">' +
            journalTabs.map((tab, index) =>
              '<button type="button" class="journal-tab' + (index === 0 ? ' is-active' : '') +
              '" data-journal-tab="' + tab.key + '" aria-pressed="' + (index === 0 ? 'true' : 'false') + '">' +
              tab.label + '</button>'
            ).join('') +
          '</nav>' +
          '<div class="journal-view" data-journal-view></div>' +
        '</section>';

      const panel = container.querySelector('[data-journal-view]');
      const buttons = Array.from(container.querySelectorAll('[data-journal-tab]'));
      function select(tab) {
        buttons.forEach((button) => {
          const active = button.dataset.journalTab === tab.key;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        const renderer = window.JAMAL_PAGES[tab.renderer];
        if (!renderer || typeof renderer.render !== 'function') {
          panel.innerHTML = '<p class="journal-inline-error" role="alert">This Journal view is not available.</p>';
          return;
        }
        renderer.render(panel);
      }
      buttons.forEach((button) => {
        button.addEventListener('click', () => {
          const tab = journalTabs.find((item) => item.key === button.dataset.journalTab);
          if (tab) select(tab);
        });
      });
      select(journalTabs[0]);
    }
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
      // Keep navigation responsive and explain the actual page dependency problem.
      main.className = 'jamal-app-content';
      main.innerHTML = '<section role="alert" style="margin:24px;padding:16px;border-radius:10px;background:#fff1f2;color:#9f1239">This page could not open because its page script is unavailable. Refresh JAMAL and try again.</section>';
      console.error('JAMAL page renderer is unavailable:', page);
      return;
    }

    rememberPage(page);
    setActiveSidebarPage(page);
    main.className = 'jamal-app-content';
    try {
      // Render through the same controller used by every sidebar navigation item.
      renderer.render(main, showPage);
    } catch (error) {
      console.error('JAMAL page failed to render:', page, error);
      main.innerHTML = '<section role="alert" style="margin:24px;padding:16px;border-radius:10px;background:#fff1f2;color:#9f1239">The page encountered an error while opening. Please refresh JAMAL and try again.</section>';
    }
  }

  function syncAdminNavigation(user) {
    const nav = document.querySelector('.jamal-sidebar__nav');
    if (!nav) return;
    const existing = nav.querySelector('[data-section="admin-users"]');
    const isAdmin = String(user && user.email || '').toLowerCase() === 'camelkazembe1@gmail.com';
    if (isAdmin && !existing) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'jamal-sidebar__item';
      button.dataset.section = 'admin-users';
      button.setAttribute('aria-current', 'false');
      button.innerHTML = '<span class="jamal-sidebar__icon" aria-hidden="true">🛡️</span><span>Admin</span>';
      button.addEventListener('click', () => {
        // Use the shared navigation event so Admin follows the same route as every
        // other sidebar item and is handled by this page controller.
        window.dispatchEvent(new CustomEvent('jamal:navigate', {
          detail: { section: 'admin-users' }
        }));
        const sidebar = document.querySelector('.jamal-sidebar');
        sidebar?.classList.remove('is-open');
        document.body.classList.remove('jamal-sidebar-open');
      });
      nav.appendChild(button);
    } else if (!isAdmin && existing) {
      existing.remove();
      if (sessionStorage.getItem(LAST_PAGE_KEY) === 'admin-users') showPage('home');
    }
  }

  window.addEventListener('jamal:auth-state', (event) => syncAdminNavigation(event.detail && event.detail.user));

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
      return;
    }
    const journalTile = event.target.closest('[data-journal-route]');
    if (journalTile && main.contains(journalTile)) {
      showPage(journalTile.dataset.journalRoute);
    }
  });

  // Restore the last valid page in this tab after a browser refresh.
  showPage(getRememberedPage());
  if (window.JAMAL && window.JAMAL.currentUser) window.JAMAL.currentUser.then(syncAdminNavigation).catch(() => {});
});
