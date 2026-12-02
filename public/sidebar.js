'use strict';

/**
 * Shared JAMAL sidebar.
 * Navigation stays inside the application; this script never changes the URL.
 * Pages can listen for the "jamal:navigate" event to display their module.
 */
(() => {
  if (window.__JAMAL_SIDEBAR_LOADED__) return;
  window.__JAMAL_SIDEBAR_LOADED__ = true;

  const items = [
    { id: 'home', label: 'Home', icon: '⌂' },
    { id: 'business', label: 'Business', icon: '▦' },
    { id: 'transactions', label: '🧾 Add Transaction', icon: '＋' },
    { id: 'accounts', label: 'Accounts', icon: '◫' },
    { id: 'reports', label: 'Reports', icon: '▤' },
    { id: 'settings', label: 'Settings', icon: '⚙' }
  ];

  const style = document.createElement('style');
  style.textContent = `
    .jamal-sidebar {
      position: fixed;
      z-index: 1000;
      inset: 0 auto 0 0;
      display: flex;
      width: 248px;
      flex-direction: column;
      padding: 22px 14px;
      background: #101827;
      color: #fff;
      box-shadow: 8px 0 28px rgb(16 24 39 / 10%);
    }
    .jamal-sidebar__brand {
      display: flex;
      align-items: center;
      min-height: 48px;
      padding: 0 12px 20px;
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: .04em;
    }
    .jamal-sidebar__nav {
      display: grid;
      gap: 7px;
    }
    .jamal-sidebar__item {
      display: flex;
      width: 100%;
      min-height: 46px;
      align-items: center;
      gap: 12px;
      padding: 10px 13px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: #cbd5e1;
      font: inherit;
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
      width: 22px;
      place-items: center;
      font-size: 1.1rem;
    }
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
  items.forEach((item) => {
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

    button.addEventListener('click', () => {
      nav.querySelectorAll('.jamal-sidebar__item').forEach((entry) => {
        entry.setAttribute('aria-current', entry === button ? 'page' : 'false');
      });
      window.dispatchEvent(new CustomEvent('jamal:navigate', {
        detail: { section: item.id }
      }));
      closeSidebar();
    });
    nav.appendChild(button);
  });

  sidebar.appendChild(nav);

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
})();
