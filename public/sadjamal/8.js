'use strict';

(() => {
  const ADMIN_EMAIL = 'camelkazembe1@gmail.com';
  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  async function render(root) {
    if (!root) return;
    root.innerHTML = `<section class="jamal-admin-users">
      <h1>🛡️ Admin — Google Accounts</h1>
      <p class="jamal-admin-users__hint">Google accounts recorded when users sign in to JAMAL.</p>
      <div class="jamal-admin-users__toolbar">
        <button type="button" class="jamal-admin-users__refresh">↻ Refresh</button>
        <span class="jamal-admin-users__count" aria-live="polite"></span>
      </div>
      <div class="jamal-admin-users__status" role="status" aria-live="polite">Checking administrator access…</div>
      <div class="jamal-admin-users__table-wrap" hidden>
        <table><thead><tr><th>#</th><th>User name</th><th>Google email</th><th>Last login</th></tr></thead><tbody></tbody></table>
      </div>
    </section>`;

    const status = root.querySelector('.jamal-admin-users__status');
    const tableWrap = root.querySelector('.jamal-admin-users__table-wrap');
    const tbody = root.querySelector('tbody');
    const count = root.querySelector('.jamal-admin-users__count');
    const refresh = root.querySelector('.jamal-admin-users__refresh');

    async function loadUsers() {
      status.hidden = false;
      status.classList.remove('jamal-admin-users__error');
      status.textContent = 'Retrieving login accounts…';
      tableWrap.hidden = true;
      count.textContent = '';
      refresh.disabled = true;
      try {
        if (!window.JAMAL || !window.JAMAL.ready) {
          throw new Error('JAMAL Firebase service is unavailable. Check that /linker.js loaded successfully.');
        }
        await window.JAMAL.ready;
        const user = await window.JAMAL.currentUser;
        if (!user) throw new Error('Please sign in with the administrator Google account first.');
        if (String(user.email || '').toLowerCase() !== ADMIN_EMAIL) {
          throw new Error('Access denied. This page is reserved for the administrator account.');
        }
        const users = await window.JAMAL.getLoginUsers();
        users.sort((a, b) => String(a.displayName || a.email || '').localeCompare(String(b.displayName || b.email || '')));
        tbody.innerHTML = users.map((item, index) => {
          const lastLogin = item.lastLoginAt && typeof item.lastLoginAt.toDate === 'function'
            ? item.lastLoginAt.toDate().toLocaleString()
            : '—';
          return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(item.displayName || '—') +
            '</td><td>' + escapeHtml(item.email || '—') + '</td><td>' + escapeHtml(lastLogin) + '</td></tr>';
        }).join('');
        count.textContent = users.length + (users.length === 1 ? ' account' : ' accounts');
        if (!users.length) {
          status.textContent = 'No login accounts have been recorded yet. Accounts will appear after users sign in.';
          return;
        }
        status.hidden = true;
        tableWrap.hidden = false;
      } catch (error) {
        status.textContent = error && error.message ? error.message : 'Could not retrieve login accounts.';
        status.classList.add('jamal-admin-users__error');
        console.error('JAMAL Admin account list failed:', error);
      } finally {
        refresh.disabled = false;
      }
    }

    refresh.addEventListener('click', loadUsers);
    // Display the page structure immediately; fetch Firestore records afterwards.
    loadUsers();
  }

  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.adminUsers = { render };

  // Also support opening /sadjamal/8.html directly, outside the SPA.
  document.addEventListener('DOMContentLoaded', () => {
    const standaloneRoot = document.getElementById('admin-users-root');
    if (standaloneRoot) render(standaloneRoot);
  });
})();
