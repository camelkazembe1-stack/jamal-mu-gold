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
    { id: 'sales-journal', label: 'Sales Journal', icon: '📒' },
    { id: 'sales-return-journal', label: 'Sales Return Journal', icon: '↩️' },
    { id: 'purchases-journal', label: 'Purchases Journal', icon: '🛒' },
    { id: 'purchases-return-journal', label: 'Purchases Return Journal', icon: '↪️' },
    { id: 'general-journal', label: 'General Journal', icon: '📚' },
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
    'sales-journal': 'journal-sales',
    'sales-return-journal': 'journal-salesreturn',
    'purchases-journal': 'journal-purchases',
    'purchases-return-journal': 'journal-purchasesreturn',
    'general-journal': 'journal-general',
    'admin-users': 'adminUsers'
  };

  function showPage(page) {
    const rendererKey = pages[page];
    if (page === 'home') {
      rememberPage(page);
      setActiveSidebarPage(page);
      main.innerHTML = homeMarkup;
      main.className = 'home jamal-app-content';
      installPagePdfExport(page);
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
      installPagePdfExport(page);
    } catch (error) {
      console.error('JAMAL page failed to render:', page, error);
      main.innerHTML = '<section role="alert" style="margin:24px;padding:16px;border-radius:10px;background:#fff1f2;color:#9f1239">The page encountered an error while opening. Please refresh JAMAL and try again.</section>';
    }
  }

  const pdfExportNames = {
    home: 'Home',
    business: 'Business',
    transactions: 'Add-Transaction',
    'view-files': 'View-Files',
    'all-transactions': 'All-Transactions',
    'cash-book': 'Cash-Book',
    'sales-journal': 'Sales-Journal',
    'sales-return-journal': 'Sales-Return-Journal',
    'purchases-journal': 'Purchases-Journal',
    'purchases-return-journal': 'Purchases-Return-Journal',
    'general-journal': 'General-Journal',
    'admin-users': 'Admin'
  };

  function ensurePdfExportStyles() {
    if (document.getElementById('jamal-pdf-export-styles')) return;
    const style = document.createElement('style');
    style.id = 'jamal-pdf-export-styles';
    style.textContent = `
      .jamal-page-export-toolbar {
        display: flex;
        justify-content: flex-end;
        width: min(100% - 32px, 1400px);
        margin: 12px auto;
      }
      .jamal-page-export-button {
        display: inline-flex;
        min-height: 40px;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 9px 16px;
        border: 0;
        border-radius: 9px;
        background: #166534;
        color: #fff;
        font: inherit;
        font-weight: 750;
        cursor: pointer;
      }
      .jamal-page-export-button:hover { background: #14532d; }
      .jamal-page-export-button:disabled { opacity: .65; cursor: wait; }
      @media (max-width: 767px) {
        .jamal-page-export-toolbar { width: calc(100% - 20px); }
      }
    `;
    document.head.appendChild(style);
  }

  async function openPagePdf(fileName, button) {
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Preparing PDF...';

    try {
      if (typeof window.html2pdf !== 'function') {
        throw new Error('The PDF service is not available. Check your internet connection and try again.');
      }

      // Export the complete page region, not only the first visible panel.
      const exportContent = main.cloneNode(true);
      exportContent.querySelectorAll('.jamal-page-export-toolbar, [data-pdf-exclude]').forEach((node) => node.remove());
      exportContent.classList.remove('jamal-app-content');
      exportContent.style.cssText += ';width:100%;max-width:none;margin:0;padding:12px;background:#fff;color:#111;overflow:visible';

      // Expand scrollable containers so table rows and other off-screen content
      // are included in the generated document.
      exportContent.querySelectorAll('*').forEach((element) => {
        const computed = window.getComputedStyle(element);
        if (/(auto|scroll|hidden)/.test(computed.overflowY) || /(auto|scroll|hidden)/.test(computed.overflowX)) {
          element.style.overflow = 'visible';
          element.style.maxHeight = 'none';
          element.style.height = 'auto';
        }
      });

      const imagePromises = Array.from(exportContent.querySelectorAll('img')).map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        });
      });
      await Promise.all(imagePromises);
      if (document.fonts && document.fonts.ready) await document.fonts.ready;

      await window.html2pdf().set({
        margin: [10, 10, 12, 10],
        filename: fileName,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: {
          scale: 1.6,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#ffffff',
          scrollX: 0,
          scrollY: 0,
          windowWidth: Math.max(document.documentElement.clientWidth, main.scrollWidth),
          logging: false
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', 'img', 'canvas'] }
      }).from(exportContent).save();
    } catch (error) {
      console.error('JAMAL PDF export failed:', error);
      window.alert(error.message || 'JAMAL could not create the PDF. Please try again.');
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }

  function installPagePdfExport(page) {
    if (!main) return;
    ensurePdfExportStyles();
    main.querySelector('.jamal-page-export-toolbar')?.remove();

    const label = pdfExportNames[page] || String(page || 'Page')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    const date = new Date().toISOString().slice(0, 10);
    const fileName = 'JAMAL-' + label + '-' + date + '.pdf';

    const toolbar = document.createElement('div');
    toolbar.className = 'jamal-page-export-toolbar';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'jamal-page-export-button';
    button.textContent = '⬇ Download PDF';
    button.setAttribute('aria-label', 'Download the complete page as a PDF');
    button.addEventListener('click', () => openPagePdf(fileName, button));
    toolbar.appendChild(button);
    main.prepend(toolbar);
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
    }
  });

  // Restore the last valid page in this tab after a browser refresh.
  showPage(getRememberedPage());
  if (window.JAMAL && window.JAMAL.currentUser) window.JAMAL.currentUser.then(syncAdminNavigation).catch(() => {});
});
