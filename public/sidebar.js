'use strict';

/**
 * Shared JAMAL sidebar.
 * Navigation stays inside the application; this script never changes the URL.
 * Pages can listen for the "jamal:navigate" event to display their module.
 */
(() => {
  // This file only defines the shared sidebar component. A page explicitly
  // mounts it; the sidebar never loads, imports, or renders application pages.
  const sidebarApi = window.JAMAL_SIDEBAR || (window.JAMAL_SIDEBAR = {});
  sidebarApi.mount = function mountSidebar(config = {}) {
    if (window.__JAMAL_SIDEBAR_MOUNTED__) return;
    window.__JAMAL_SIDEBAR_MOUNTED__ = true;

  // The calling page supplies navigation entries; this component never discovers or loads pages.
  const items = Array.isArray(config.items) ? config.items : [];

  const style = document.createElement('style');
  style.textContent = `
    .jamal-sidebar {
      position: fixed;
      z-index: 1000;
      inset: 0 auto 0 0;
      display: flex;
      box-sizing: border-box;
      width: 248px;
      flex-direction: column;
      padding: 6px 14px;
      background: #101827;
      color: #fff;
      box-shadow: 8px 0 28px rgb(16 24 39 / 10%);
    }
    .jamal-sidebar__brand {
      display: flex;
      flex: 0 0 28px;
      align-items: center;
      min-height: 28px;
      margin-bottom: 4px;
      padding: 0 12px;
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: .04em;
    }
    .jamal-sidebar__nav {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      align-content: stretch;
      gap: 1px;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      scrollbar-width: thin;
    }
    .jamal-sidebar__item {
      display: flex;
      box-sizing: border-box;
      width: 100%;
      flex: 0 0 32px;
      height: 32px;
      min-height: 32px;
      align-items: center;
      gap: 8px;
      padding: 2px 10px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #cbd5e1;
      font: inherit;
      font-size: .85rem;
      line-height: 1.1;
      text-align: left;
      cursor: pointer;
    }
    .jamal-sidebar__item:hover,
    .jamal-sidebar__item[aria-current="page"] {
      background: #26364e;
      color: #fff;
    }
    .jamal-sidebar__icon {
      display: inline-grid;
      width: 18px;
      flex: 0 0 18px;
      place-items: center;
      font-size: .9rem;
    }
    .jamal-sidebar__group { min-width: 0; }
    .jamal-sidebar__group-toggle { justify-content: flex-start; }
    .jamal-sidebar__chevron {
      margin-left: auto;
      font-size: .7rem;
      transition: transform 150ms ease;
    }
    .jamal-sidebar__group-toggle[aria-expanded="true"] .jamal-sidebar__chevron {
      transform: rotate(180deg);
    }
    .jamal-sidebar__submenu {
      display: none;
      gap: 1px;
      padding: 2px 0 3px 14px;
    }
    .jamal-sidebar__group.is-expanded .jamal-sidebar__submenu { display: grid; }
    .jamal-sidebar__submenu .jamal-sidebar__item {
      min-height: 26px;
      height: auto;
      padding: 5px 8px;
      font-size: .8rem;
    }

    .jamal-sidebar__footer {
      position: relative;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      width: 100%;
      flex: 0 0 auto;
      box-sizing: border-box;
      margin-top: auto;
      padding-top: 8px;
    }
    .jamal-sidebar__login {
      display: flex;
      min-width: 0;
      width: 100%;
      min-height: 42px;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
      margin: 0;
      padding: 8px 10px;
      overflow: hidden;
      border: 0;
      border-radius: 8px;
      background: #16a34a;
      color: #fff;
      font: inherit;
      font-size: .9rem;
      font-weight: 750;
      white-space: nowrap;
      text-overflow: ellipsis;
      cursor: pointer;
    }
    .jamal-sidebar__login:hover { background: #15803d; }
    .jamal-sidebar__login {
      justify-content: center;
      gap: 4px;
      padding: 6px 3px;
      font-size: .72rem;
    }
    .jamal-sidebar__settings,
    .jamal-sidebar__ai {
      display: flex;
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
      min-height: 42px;
      align-items: center;
      justify-content: center;
      gap: 3px;
      padding: 5px 2px;
      border: 0;
      border-radius: 8px;
      background: #26364e;
      color: #fff;
      font: inherit;
      font-size: .68rem;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }
    .jamal-sidebar__settings:hover,
    .jamal-sidebar__settings[aria-expanded="true"],
    .jamal-sidebar__ai:hover { background: #334966; }
    .jamal-settings-panel {
      position: fixed;
      inset: 0 0 0 248px;
      z-index: 900;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      box-sizing: border-box;
      padding: clamp(24px, 6vh, 64px) 20px 32px;
      overflow-y: auto;
      background: #f8fafc;
      color: #172033;
    }
    .jamal-settings-panel[hidden] { display: none; }
    .jamal-settings-header {
      display: flex;
      align-items: center;
      gap: 14px;
      width: min(100%, 760px);
      margin: 0 auto 12px;
    }
    .jamal-settings-back {
      width: 42px;
      height: 42px;
      flex: 0 0 42px;
      border: 0;
      border-radius: 9px;
      background: #e2e8f0;
      color: #172033;
      font-size: 20px;
      cursor: pointer;
    }
    .jamal-settings-back:hover { background: #cbd5e1; }
    .jamal-settings-title {
      width: min(100%, 760px);
      margin: 0 auto 12px;
      color: #172033;
      font-size: 1.5rem;
      font-weight: 800;
    }
    .jamal-settings-action {
      display: flex;
      align-items: center;
      width: min(100%, 760px);
      min-height: 64px;
      box-sizing: border-box;
      padding: 14px 18px;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: #fff;
      color: #172033;
      font: inherit;
      font-size: 1rem;
      font-weight: 700;
      text-align: left;
      cursor: pointer;
    }
    .jamal-settings-action:hover { border-color: #2563eb; background: #eff6ff; }
    .jamal-settings-action--danger { color: #b91c1c; }
    .jamal-settings-status {
      width: min(100%, 760px);
      margin: 4px auto;
      color: #475569;
      font-size: .9rem;
    }
    .jamal-settings-panel[hidden],
    .jamal-language-panel[hidden] { display: none; }
    .jamal-settings-title {
      margin: 0 0 10px;
      font-size: .95rem;
      font-weight: 700;
    }
    .jamal-language-button {
      width: 100%;
      min-height: 38px;
      padding: 9px 10px;
      border: 0;
      border-radius: 7px;
      background: #26364e;
      color: #fff;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .jamal-language-button:hover { background: #334966; }
    .jamal-language-panel { margin-top: 10px; }
    .jamal-language-page[hidden] { display: none; }
    .jamal-language-page {
      position: fixed;
      z-index: 900;
      inset: 0 0 0 248px;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      padding: 22px;
      overflow: hidden;
      background: #f8fafc;
      color: #172033;
    }
    .jamal-language-page__header {
      display: flex;
      flex: 0 0 auto;
      align-items: center;
      gap: 14px;
      max-width: 760px;
      width: 100%;
      margin: 0 auto 18px;
    }
    .jamal-language-page__heading { margin: 0; font-size: 1.35rem; }
    .jamal-language-page__hint { margin: 3px 0 0; color: #64748b; font-size: .9rem; }
    .jamal-language-page__search {
      box-sizing: border-box;
      width: min(100%, 760px);
      min-height: 46px;
      flex: 0 0 auto;
      margin: 0 auto 14px;
      padding: 10px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #fff;
      color: #172033;
      font: inherit;
    }
    .jamal-language-list {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
      width: min(100%, 760px);
      margin: 0 auto;
      padding: 0 2px 24px;
      overflow-y: auto;
    }
    .jamal-language-option {
      min-height: 44px;
      padding: 10px 13px;
      border: 1px solid #e2e8f0;
      border-radius: 9px;
      background: #fff;
      color: #172033;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .jamal-language-option:hover,
    .jamal-language-option:focus-visible {
      border-color: #2563eb;
      background: #eff6ff;
      outline: none;
    }
    .jamal-language-option[aria-pressed="true"] {
      border-color: #2563eb;
      background: #dbeafe;
      font-weight: 700;
    }
    .jamal-language-page__status {
      width: min(100%, 760px);
      margin: 10px auto 0;
      color: #475569;
      font-size: .9rem;
    }
    #google_translate_element {
      position: fixed;
      left: -10000px;
      top: -10000px;
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .goog-te-gadget { font-size: 0 !important; }
    .goog-te-gadget .goog-te-combo { font-size: 14px; }

    /* Hide Google's floating translation banner and hover popup without disabling translation. */
    .goog-te-banner-frame,
    iframe.goog-te-banner-frame,
    .goog-te-menu-frame,
    .goog-te-balloon-frame,
    #goog-gt-tt,
    .goog-tooltip,
    .goog-text-highlight {
      display: none !important;
      visibility: hidden !important;
    }
    html, html body {
      top: 0 !important;
      margin-top: 0 !important;
    }
    /* Google has used several different class names for its translation banner. */
    .VIpgJd-ZVi9od-ORHb-OEVmcd,
    .VIpgJd-ZVi9od-xl07Ob-OEVmcd,
    iframe[class*="goog-te-banner"],
    iframe.goog-te-banner-frame,
    .goog-te-banner-frame,
    .goog-te-menu-frame,
    .goog-te-balloon-frame,
    #goog-gt-tt,
    .goog-tooltip,
    .goog-text-highlight {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    /* Keep the sign-in dialog hidden until a save action explicitly requests login. */
    .jamal-auth-overlay[hidden] { display: none; }
    .jamal-auth-overlay {
      position: fixed;
      z-index: 2000;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgb(15 23 42 / 62%);
    }
    .jamal-auth-dialog {
      width: min(100%, 390px);
      padding: 26px;
      border-radius: 16px;
      background: #fff;
      color: #172033;
      box-shadow: 0 24px 70px rgb(0 0 0 / 28%);
      text-align: center;
    }
    .jamal-auth-dialog h2 { margin: 0 0 8px; font-size: 1.35rem; }
    .jamal-auth-dialog p { margin: 0 0 20px; color: #647087; }
    .jamal-auth-google, .jamal-auth-close {
      width: 100%;
      min-height: 44px;
      border-radius: 9px;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .jamal-auth-google {
      border: 1px solid #d5dce7;
      background: #fff;
      color: #172033;
    }
    .jamal-auth-google:disabled { opacity: .6; cursor: wait; }
    .jamal-auth-close { margin-top: 10px; border: 0; background: #eef2f7; color: #334155; }
    .jamal-auth-error { min-height: 1.2em; margin-top: 12px !important; color: #b91c1c !important; font-size: .85rem; }
    .jamal-auth-user { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .jamal-sidebar__toggle {
      display: none;
      position: fixed;
      z-index: 1002;
      top: 12px;
      left: 12px;
      min-width: 44px;
      min-height: 44px;
      border: 0;
      border-radius: 10px;
      background: #101827;
      color: #fff;
      font-size: 1.25rem;
      cursor: pointer;
    }
    .jamal-app-content {
      min-width: 0;
      margin-left: 248px;
    }
    @media (max-width: 767px) {
      .jamal-sidebar {
        width: min(280px, 84vw);
        transform: translateX(-105%);
        transition: transform 180ms ease;
      }
      .jamal-sidebar.is-open { transform: translateX(0); }
      .jamal-sidebar__toggle { display: inline-grid; place-items: center; }
      .jamal-app-content { margin-left: 0; }
      .jamal-settings-panel,
      .jamal-language-page { inset: 0; }
      body.jamal-sidebar-open::after {
        position: fixed;
        z-index: 999;
        inset: 0;
        background: rgb(0 0 0 / 42%);
        content: "";
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .jamal-sidebar { transition: none; }
    }
  `;
  document.head.appendChild(style);

  // Google Translate may inject its banner after the page and sidebar have loaded.
  // Hide the banner whenever it appears and undo the page offset Google applies.
  function suppressGoogleTranslateBanner() {
    const selectors = [
      '.goog-te-banner-frame',
      'iframe.goog-te-banner-frame',
      'iframe[class*="goog-te-banner"]',
      '.VIpgJd-ZVi9od-ORHb-OEVmcd',
      '.VIpgJd-ZVi9od-xl07Ob-OEVmcd',
      '.goog-te-menu-frame',
      '.goog-te-balloon-frame',
      '#goog-gt-tt',
      '.goog-tooltip',
      '.goog-text-highlight'
    ];
    const setImportant = (element, property, value) => {
      if (element.style.getPropertyValue(property) !== value ||
          element.style.getPropertyPriority(property) !== 'important') {
        element.style.setProperty(property, value, 'important');
      }
    };
    document.querySelectorAll(selectors.join(',')).forEach((element) => {
      setImportant(element, 'display', 'none');
      setImportant(element, 'visibility', 'hidden');
      setImportant(element, 'opacity', '0');
      setImportant(element, 'pointer-events', 'none');
      if (element.tagName === 'IFRAME') {
        if (element.getAttribute('aria-hidden') !== 'true') element.setAttribute('aria-hidden', 'true');
        if (element.getAttribute('tabindex') !== '-1') element.setAttribute('tabindex', '-1');
      }
    });
    setImportant(document.documentElement, 'top', '0px');
    setImportant(document.documentElement, 'margin-top', '0px');
    if (document.body) {
      setImportant(document.body, 'top', '0px');
      setImportant(document.body, 'margin-top', '0px');
    }
  }

  suppressGoogleTranslateBanner();
  const googleTranslateBannerObserver = new MutationObserver(suppressGoogleTranslateBanner);
  googleTranslateBannerObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class']
  });

  const sidebar = document.createElement('aside');
  sidebar.className = 'jamal-sidebar';
  sidebar.setAttribute('aria-label', 'JAMAL sidebar navigation');

  const brand = document.createElement('div');
  brand.className = 'jamal-sidebar__brand';
  brand.textContent = 'JAMAL';
  sidebar.appendChild(brand);

  const nav = document.createElement('nav');
  nav.className = 'jamal-sidebar__nav';
  nav.setAttribute('aria-label', 'Main navigation');

  const current = document.body.dataset.jamalSection || 'home';

  function createNavigationButton(item, parent) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'jamal-sidebar__item';
    button.dataset.section = item.id;
    button.setAttribute('aria-current', item.id === current ? 'page' : 'false');

    const icon = document.createElement('span');
    icon.className = 'jamal-sidebar__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item.icon;

    const label = document.createElement('span');
    label.textContent = item.label;
    button.append(icon, label);

    if (Array.isArray(item.children) && item.children.length) {
      const group = document.createElement('div');
      group.className = 'jamal-sidebar__group';
      const submenu = document.createElement('div');
      submenu.className = 'jamal-sidebar__submenu';
      submenu.id = 'jamal-sidebar-submenu-' + item.id;
      submenu.setAttribute('aria-label', item.label + ' options');

      button.setAttribute('aria-controls', submenu.id);

      if (item.navigateTo) {
        // This group heading is also a real page link. Keep its child links visible,
        // but do not render a dropdown chevron or make the heading toggle the group.
        button.classList.add('jamal-sidebar__group-link');
        button.setAttribute('aria-expanded', 'true');
        group.classList.add('is-expanded');
        button.addEventListener('click', () => {
          window.dispatchEvent(new CustomEvent('jamal:navigate', {
            detail: { section: item.navigateTo }
          }));
          closeSidebar();
        });
      } else {
        button.classList.add('jamal-sidebar__group-toggle');
        button.setAttribute('aria-expanded', 'false');
        const chevron = document.createElement('span');
        chevron.className = 'jamal-sidebar__chevron';
        chevron.setAttribute('aria-hidden', 'true');
        chevron.textContent = '▼';
        button.appendChild(chevron);

        button.addEventListener('click', () => {
          const expanded = group.classList.toggle('is-expanded');
          button.setAttribute('aria-expanded', String(expanded));
        });
      }

      item.children.forEach((child) => submenu.appendChild(createNavigationButton(child, item)));
      group.append(button, submenu);
      if (item.children.some((child) => child.id === current)) {
        group.classList.add('is-expanded');
        button.setAttribute('aria-expanded', 'true');
      }
      return group;
    }

    button.addEventListener('click', () => {
      nav.querySelectorAll('.jamal-sidebar__item[data-section]').forEach((entry) => {
        entry.setAttribute('aria-current', entry.dataset.section === item.id ? 'page' : 'false');
      });
      window.dispatchEvent(new CustomEvent('jamal:navigate', {
        detail: { section: item.id }
      }));
      closeSidebar();
    });
    return button;
  }

  items.forEach((item) => nav.appendChild(createNavigationButton(item)));


  sidebar.appendChild(nav);

  // Keep the account action and Settings gear together at the bottom of the sidebar.
  const footer = document.createElement('div');
  footer.className = 'jamal-sidebar__footer';

  const loginButton = document.createElement('button');
  loginButton.type = 'button';
  loginButton.className = 'jamal-sidebar__login';
  loginButton.textContent = '🔐 Login';
  loginButton.title = 'Sign in with Google';

  const settingsButton = document.createElement('button');
  settingsButton.type = 'button';
  settingsButton.className = 'jamal-sidebar__settings';
  settingsButton.textContent = '⚙';
  settingsButton.title = 'Settings';
  settingsButton.setAttribute('aria-label', 'Open Settings');
  settingsButton.setAttribute('aria-expanded', 'false');

  const aiButton = document.createElement('button');
  aiButton.type = 'button';
  aiButton.className = 'jamal-sidebar__ai';
  aiButton.textContent = '✨ AI';
  aiButton.title = 'Open AI assistant';
  aiButton.setAttribute('aria-label', 'Open AI assistant');
  aiButton.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('jamal:open-ai'));
  });

  const settingsPanel = document.createElement('section');
  settingsPanel.className = 'jamal-settings-panel';
  settingsPanel.hidden = true;
  settingsPanel.innerHTML = `
    <header class="jamal-settings-header">
      <button type="button" class="jamal-settings-back" aria-label="Close Settings">←</button>
      <h1 class="jamal-settings-title">Settings</h1>
    </header>
    <button type="button" class="jamal-settings-action jamal-language-button">🌐 Language</button>
    <button type="button" class="jamal-settings-action jamal-settings-action--danger jamal-delete-data-button">🗑️ Delete Data</button>
    <p class="jamal-settings-status" aria-live="polite"></p>
  `;

  const languagePage = document.createElement('section');
  languagePage.className = 'jamal-language-page';
  languagePage.hidden = true;
  languagePage.setAttribute('aria-label', 'Choose system language');
  languagePage.innerHTML = `
    <header class="jamal-language-page__header">
      <div>
        <h1 class="jamal-language-page__heading">Choose language</h1>
        <p class="jamal-language-page__hint">Select a language for the JAMAL system.</p>
      </div>
    </header>
    <input class="jamal-language-page__search" type="search" placeholder="Search languages..." aria-label="Search languages">
    <div class="jamal-language-list" role="list"></div>
    <p class="jamal-language-page__status" aria-live="polite">Choose your preferred language.</p>
    <div id="google_translate_element" aria-hidden="true"></div>
  `;
  document.body.appendChild(languagePage);

  footer.append(loginButton, settingsButton, aiButton);
  sidebar.appendChild(footer);
  // Keep Settings as a page overlay beneath the shared sidebar so navigation
  // remains visible and usable while Settings is open.
  document.body.appendChild(settingsPanel);

  settingsButton.addEventListener('click', () => {
    settingsPanel.hidden = false;
    settingsButton.setAttribute('aria-expanded', 'true');
  });

  settingsPanel.querySelector('.jamal-settings-back').addEventListener('click', () => {
    settingsPanel.hidden = true;
    settingsButton.setAttribute('aria-expanded', 'false');
  });

  const languageButton = settingsPanel.querySelector('.jamal-language-button');
  const deleteDataButton = settingsPanel.querySelector('.jamal-delete-data-button');
  const settingsStatus = settingsPanel.querySelector('.jamal-settings-status');

  deleteDataButton.addEventListener('click', async () => {
    const confirmed = window.confirm(
      'Permanently delete all JAMAL data saved under your account? This cannot be undone.'
    );
    if (!confirmed) return;
    deleteDataButton.disabled = true;
    settingsStatus.textContent = 'Deleting your account data...';
    try {
      if (!window.JAMAL || typeof window.JAMAL.deleteAllMyData !== 'function') {
        throw new Error('The data deletion service is not ready. Please try again.');
      }
      const result = await window.JAMAL.deleteAllMyData();
      settingsStatus.textContent = 'Your account data has been deleted (' + result.deleted + ' records).';
    } catch (error) {
      settingsStatus.textContent = error.message || 'Data deletion failed. No success was reported.';
    } finally {
      deleteDataButton.disabled = false;
    }
  });
  const languageSearch = languagePage.querySelector('.jamal-language-page__search');
  const languageList = languagePage.querySelector('.jamal-language-list');
  const languageStatus = languagePage.querySelector('.jamal-language-page__status');
  let googleTranslateRequested = false;

  const supportedLanguages = [
    ['Afrikaans','af'],['Albanian','sq'],['Amharic','am'],['Arabic','ar'],['Armenian','hy'],
    ['Azerbaijani','az'],['Basque','eu'],['Belarusian','be'],['Bengali','bn'],['Bosnian','bs'],
    ['Bulgarian','bg'],['Catalan','ca'],['Cebuano','ceb'],['Chinese (Simplified)','zh-CN'],
    ['Chinese (Traditional)','zh-TW'],['Corsican','co'],['Croatian','hr'],['Czech','cs'],
    ['Danish','da'],['Dutch','nl'],['English','en'],['Esperanto','eo'],['Estonian','et'],
    ['Filipino','tl'],['Finnish','fi'],['French','fr'],['Frisian','fy'],['Galician','gl'],
    ['Georgian','ka'],['German','de'],['Greek','el'],['Gujarati','gu'],['Haitian Creole','ht'],
    ['Hausa','ha'],['Hawaiian','haw'],['Hebrew','iw'],['Hindi','hi'],['Hmong','hmn'],
    ['Hungarian','hu'],['Icelandic','is'],['Igbo','ig'],['Indonesian','id'],['Irish','ga'],
    ['Italian','it'],['Japanese','ja'],['Javanese','jw'],['Kannada','kn'],['Kazakh','kk'],
    ['Khmer','km'],['Kinyarwanda','rw'],['Korean','ko'],['Kurdish','ku'],['Kyrgyz','ky'],
    ['Lao','lo'],['Latin','la'],['Latvian','lv'],['Lithuanian','lt'],['Luxembourgish','lb'],
    ['Macedonian','mk'],['Malagasy','mg'],['Malay','ms'],['Malayalam','ml'],['Maltese','mt'],
    ['Maori','mi'],['Marathi','mr'],['Mongolian','mn'],['Myanmar (Burmese)','my'],
    ['Nepali','ne'],['Norwegian','no'],['Odia','or'],['Pashto','ps'],['Persian','fa'],
    ['Polish','pl'],['Portuguese','pt'],['Punjabi','pa'],['Romanian','ro'],['Russian','ru'],
    ['Samoan','sm'],['Scots Gaelic','gd'],['Serbian','sr'],['Sesotho','st'],['Shona','sn'],
    ['Sindhi','sd'],['Sinhala','si'],['Slovak','sk'],['Slovenian','sl'],['Somali','so'],
    ['Spanish','es'],['Sundanese','su'],['Swahili','sw'],['Swedish','sv'],['Tajik','tg'],
    ['Tamil','ta'],['Tatar','tt'],['Telugu','te'],['Thai','th'],['Turkish','tr'],
    ['Turkmen','tk'],['Ukrainian','uk'],['Urdu','ur'],['Uyghur','ug'],['Uzbek','uz'],
    ['Vietnamese','vi'],['Welsh','cy'],['Xhosa','xh'],['Yiddish','yi'],['Yoruba','yo'],['Zulu','zu']
  ];

  function renderLanguages(filter = '') {
    const query = filter.trim().toLocaleLowerCase();
    languageList.replaceChildren();
    supportedLanguages
      .filter(([name, code]) => !query || name.toLocaleLowerCase().includes(query) || code.toLowerCase().includes(query))
      .forEach(([name, code]) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'jamal-language-option';
        option.textContent = name;
        option.dataset.languageCode = code;
        option.setAttribute('role', 'listitem');
        option.addEventListener('click', () => selectLanguage(name, code));
        languageList.appendChild(option);
      });
    if (!languageList.children.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No languages found.';
      languageList.appendChild(empty);
    }
  }

  function loadGoogleTranslate() {
    if (window.google?.translate?.TranslateElement) {
      initializeGoogleTranslate();
      return;
    }
    if (googleTranslateRequested) return;
    googleTranslateRequested = true;

    window.googleTranslateElementInit = initializeGoogleTranslate;
    const existingScript = document.getElementById('jamal-google-translate');
    if (existingScript) return;

    const script = document.createElement('script');
    script.id = 'jamal-google-translate';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.onerror = () => {
      googleTranslateRequested = false;
      languageStatus.textContent = 'Language service is unavailable. Please try again.';
    };
    document.head.appendChild(script);
  }

  function initializeGoogleTranslate() {
    const target = document.getElementById('google_translate_element');
    if (!target || !window.google?.translate?.TranslateElement || target.dataset.initialized) return;
    new window.google.translate.TranslateElement(
      { pageLanguage: 'en', autoDisplay: false },
      'google_translate_element'
    );
    target.dataset.initialized = 'true';
  }

  function selectLanguage(name, code) {
    languageStatus.textContent = 'Applying ' + name + ' to JAMAL...';
    loadGoogleTranslate();
    const startedAt = Date.now();

    const apply = () => {
      const combo = document.querySelector('#google_translate_element select.goog-te-combo');
      if (combo) {
        combo.value = code;
        combo.dispatchEvent(new Event('change', { bubbles: true }));
        languagePage.querySelectorAll('.jamal-language-option').forEach((button) => {
          button.setAttribute('aria-pressed', String(button.dataset.languageCode === code));
        });
        try { localStorage.setItem('jamal-language', code); } catch (_) {}
        languageStatus.textContent = name + ' selected.';
        window.setTimeout(() => {
          languagePage.hidden = true;
          settingsPanel.hidden = false;
          settingsButton.setAttribute('aria-expanded', 'true');
        }, 350);
        return;
      }
      if (Date.now() - startedAt < 12000) {
        window.setTimeout(apply, 250);
      } else {
        languageStatus.textContent = 'The translation service is still loading. Please try again.';
      }
    };
    apply();
  }

  languageButton.addEventListener('click', () => {
    settingsPanel.hidden = true;
    settingsButton.setAttribute('aria-expanded', 'false');
    languagePage.hidden = false;
    languageSearch.value = '';
    renderLanguages();
    loadGoogleTranslate();
    languageSearch.focus();
  });

  languageSearch.addEventListener('input', () => renderLanguages(languageSearch.value));

  renderLanguages();
  try {
    const savedLanguage = localStorage.getItem('jamal-language');
    if (savedLanguage && savedLanguage !== 'en') {
      const saved = supportedLanguages.find(([, code]) => code === savedLanguage);
      if (saved) {
        // Restore the previously selected language after the Google widget initializes.
        const restoreLanguage = () => selectLanguage(saved[0], saved[1]);
        window.addEventListener('load', () => window.setTimeout(restoreLanguage, 1200), { once: true });
      }
    }
  } catch (_) {}

  document.addEventListener('click', (event) => {
    if (!footer.contains(event.target) && !settingsPanel.contains(event.target)) {
      settingsPanel.hidden = true;
      settingsButton.setAttribute('aria-expanded', 'false');
    }
  });

  const authOverlay = document.createElement('div');
  authOverlay.className = 'jamal-auth-overlay';
  authOverlay.hidden = true;
  authOverlay.innerHTML = `
    <section class="jamal-auth-dialog" role="dialog" aria-modal="true" aria-labelledby="jamal-auth-title">
      <h2 id="jamal-auth-title">Sign in to JAMAL</h2>
      <p>Sign in with your Google account to save your work.</p>
      <button type="button" class="jamal-auth-google">Continue with Google</button>
      <p class="jamal-auth-error" role="alert" aria-live="polite"></p>
      <button type="button" class="jamal-auth-close">Cancel</button>
    </section>`;
  document.body.appendChild(authOverlay);

  function openLoginPopup() {
    authOverlay.hidden = false;
    authOverlay.querySelector('.jamal-auth-error').textContent = '';
    authOverlay.querySelector('.jamal-auth-google').focus();
  }
  function closeLoginPopup() { authOverlay.hidden = true; }
  loginButton.addEventListener('click', () => {
    openLoginPopup();
  });
  authOverlay.querySelector('.jamal-auth-close').addEventListener('click', closeLoginPopup);
  authOverlay.addEventListener('click', (event) => {
    if (event.target === authOverlay) closeLoginPopup();
  });
  authOverlay.querySelector('.jamal-auth-google').addEventListener('click', async () => {
    const button = authOverlay.querySelector('.jamal-auth-google');
    const error = authOverlay.querySelector('.jamal-auth-error');
    button.disabled = true;
    button.textContent = 'Opening Google sign-in...';
    error.textContent = '';
    try {
      if (!window.JAMAL || !window.JAMAL.signInWithGoogle) {
        throw new Error('Login service is not ready. Please refresh and try again.');
      }
      await window.JAMAL.signInWithGoogle();
      closeLoginPopup();
    } catch (err) {
      error.textContent = err.message || 'Google sign-in failed. Please try again.';
    } finally {
      button.disabled = false;
      button.textContent = 'Continue with Google';
    }
  });
  window.addEventListener('jamal:require-login', openLoginPopup);
  window.addEventListener('jamal:auth-state', (event) => {
    const user = event.detail && event.detail.user;
    if (user) {
      loginButton.textContent = '👤 ' + (user.displayName || user.email || 'Signed in');
      loginButton.title = user.email || 'Signed in to JAMAL';
      loginButton.classList.add('jamal-auth-user');
      closeLoginPopup();
    } else {
      loginButton.textContent = '🔐 Login';
      loginButton.title = 'Sign in with Google';
      loginButton.classList.remove('jamal-auth-user');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !authOverlay.hidden) closeLoginPopup();
  });

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'jamal-sidebar__toggle';
  toggle.setAttribute('aria-label', 'Open navigation menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = '☰';

  function closeSidebar() {
    sidebar.classList.remove('is-open');
    document.body.classList.remove('jamal-sidebar-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
  }

  toggle.addEventListener('click', () => {
    const isOpen = sidebar.classList.toggle('is-open');
    document.body.classList.toggle('jamal-sidebar-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSidebar();
  });

  document.body.prepend(sidebar);
  document.body.appendChild(toggle);

  const main = document.querySelector('main');
  if (main) main.classList.add('jamal-app-content');
  };
})();
