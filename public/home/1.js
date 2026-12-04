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
    'view-files': 'View-Files',
    'all-transactions': 'All-Transactions',
    'sales-journal': 'Sales-Journal',
    'sales-return-journal': 'Sales-Return-Journal',
    'purchases-journal': 'Purchases-Journal',
    'general-journal': 'General-Journal'
  };

  function installPagePdfExport(page) {
    const fileName = pdfExportNames[page];
    if (!fileName) return;

    const target = main.firstElementChild;
    if (!target) return;
    const previousToolbar = main.querySelector('.jamal-page-export-toolbar');
    if (previousToolbar) previousToolbar.remove();

    target.dataset.pdfCaptureTarget = 'true';
    const toolbar = document.createElement('div');
    toolbar.className = 'jamal-page-export-toolbar';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'jamal-page-export-button';
    button.textContent = '⬇ Download PDF';
    button.setAttribute('aria-label', 'Download this page as a PDF');
    toolbar.appendChild(button);
    main.insertBefore(toolbar, target);

    button.addEventListener('click', async () => {
      if (typeof window.html2canvas !== 'function' || !window.jspdf || !window.jspdf.jsPDF) {
        window.alert('PDF export is unavailable. Please refresh the page and try again.');
        return;
      }
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = 'Preparing PDF…';
      try {
        const captureWidth = Math.max(target.scrollWidth, target.clientWidth);
        const canvas = await window.html2canvas(target, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          scrollX: 0,
          scrollY: 0,
          windowWidth: captureWidth,
          windowHeight: Math.max(target.scrollHeight, target.clientHeight),
          onclone(documentClone) {
            const clone = documentClone.querySelector('[data-pdf-capture-target="true"]');
            if (!clone) return;
            clone.style.width = captureWidth + 'px';
            clone.style.maxWidth = 'none';
            clone.style.height = 'auto';
            clone.style.maxHeight = 'none';
            clone.style.overflow = 'visible';
            clone.querySelectorAll('*').forEach((element) => {
              const style = documentClone.defaultView.getComputedStyle(element);
              if (/(auto|scroll|hidden)/.test(style.overflow + style.overflowX + style.overflowY)) {
                element.style.overflow = 'visible';
                element.style.overflowX = 'visible';
                element.style.overflowY = 'visible';
                element.style.maxHeight = 'none';
                if (element.scrollHeight > element.clientHeight) element.style.height = 'auto';
              }
              if (style.position === 'sticky') element.style.position = 'static';
            });
          }
        });
        const orientation = canvas.width > canvas.height ? 'landscape' : 'portrait';
        const pdf = new window.jspdf.jsPDF({ orientation, unit: 'mm', format: 'a4' });
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const sourcePageHeight = Math.max(1, Math.floor(pageHeight * canvas.width / pageWidth));
        let sourceY = 0;
        let pageNumber = 0;
        while (sourceY < canvas.height) {
          const sliceHeight = Math.min(sourcePageHeight, canvas.height - sourceY);
          const pageCanvas = document.createElement('canvas');
          pageCanvas.width = canvas.width;
          pageCanvas.height = sliceHeight;
          pageCanvas.getContext('2d').drawImage(
            canvas, 0, sourceY, canvas.width, sliceHeight,
            0, 0, canvas.width, sliceHeight
          );
          if (pageNumber > 0) pdf.addPage();
          pdf.addImage(
            pageCanvas.toDataURL('image/jpeg', 0.96),
            'JPEG', 0, 0, pageWidth, sliceHeight * pageWidth / canvas.width
          );
          sourceY += sliceHeight;
          pageNumber += 1;
        }
        pdf.save(fileName + '.pdf');
      } catch (error) {
        console.error('Page PDF export failed:', error);
        window.alert('Could not download this page as a PDF. Please try again.');
      } finally {
        button.disabled = false;
        button.textContent = originalText;
      }
    });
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
