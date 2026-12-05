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
      grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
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
    .jamal-sidebar__settings {
      display: grid;
      min-width: 0;
      min-height: 42px;
      place-items: center;
      border: 0;
      border-radius: 8px;
      background: #26364e;
      color: #fff;
      font-size: 20px;
      cursor: pointer;
    }
    .jamal-sidebar__settings:hover,
    .jamal-sidebar__settings[aria-expanded="true"] { background: #334966; }
    .jamal-settings-panel {
      position: absolute;
      right: 0;
      bottom: 52px;
      left: 0;
      z-index: 1005;
      padding: 12px;
      border: 1px solid #334155;
      border-radius: 10px;
      background: #172438;
      color: #fff;
      box-shadow: 0 8px 25px rgb(0 0 0 / 32%);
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
    #google_translate_element { min-height: 35px; }
    #google_translate_element select {
      width: 100%;
      min-height: 36px;
      padding: 6px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #fff;
      color: #172033;
    }
    .goog-te-gadget { color: #fff !important; font-size: 0 !important; }
    .goog-te-gadget .goog-te-combo {
      max-width: 100%;
      font-size: 14px;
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

  const settingsPanel = document.createElement('section');
  settingsPanel.className = 'jamal-settings-panel';
  settingsPanel.hidden = true;
  settingsPanel.innerHTML = `
    <div class="jamal-settings-title">Settings</div>
    <button type="button" class="jamal-language-button">🌐 Language</button>
    <div class="jamal-language-panel" hidden>
      <div id="google_translate_element"></div>
    </div>
  `;

  footer.append(loginButton, settingsButton, settingsPanel);
  sidebar.appendChild(footer);

  settingsButton.addEventListener('click', () => {
    const shouldOpen = settingsPanel.hidden;
    settingsPanel.hidden = !shouldOpen;
    settingsButton.setAttribute('aria-expanded', String(shouldOpen));
  });

  const languageButton = settingsPanel.querySelector('.jamal-language-button');
  const languagePanel = settingsPanel.querySelector('.jamal-language-panel');
  let googleTranslateRequested = false;

  function loadGoogleTranslate() {
    if (googleTranslateRequested || window.google?.translate?.TranslateElement) return;
    googleTranslateRequested = true;

    window.googleTranslateElementInit = function googleTranslateElementInit() {
      const target = document.getElementById('google_translate_element');
      if (!target || !window.google?.translate?.TranslateElement) return;
      target.replaceChildren();
      new window.google.translate.TranslateElement(
        { pageLanguage: 'en', autoDisplay: false },
        'google_translate_element'
      );
    };

    const existingScript = document.getElementById('jamal-google-translate');
    if (existingScript) return;

    const script = document.createElement('script');
    script.id = 'jamal-google-translate';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.onerror = () => {
      googleTranslateRequested = false;
      const target = document.getElementById('google_translate_element');
      if (target) target.textContent = 'Language service is unavailable. Please try again.';
    };
    document.head.appendChild(script);
  }

  languageButton.addEventListener('click', () => {
    const shouldOpen = languagePanel.hidden;
    languagePanel.hidden = !shouldOpen;
    if (shouldOpen) loadGoogleTranslate();
  });

  document.addEventListener('click', (event) => {
    if (!footer.contains(event.target)) {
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
