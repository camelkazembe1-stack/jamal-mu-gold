'use strict';

(() => {
  const ADMIN_EMAIL = 'camelkazembe1@gmail.com';

  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function dateValue(value) {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    if (typeof value.toMillis === 'function') return new Date(value.toMillis());
    if (value instanceof Date) return value;
    if (typeof value === 'number') return new Date(value);
    if (typeof value === 'string') {
      const parsed = /^\d+$/.test(value) ? new Date(Number(value)) : new Date(value);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    if (typeof value === 'object' && Number.isFinite(value.seconds)) {
      return new Date(value.seconds * 1000);
    }
    return null;
  }

  function getLastLogin(user) {
    const candidates = [
      user.lastLoginAt,
      user.lastSignInAt,
      user.lastLogin,
      user.lastSignIn,
      user.updatedAt,
      user.createdAt
    ];
    for (const candidate of candidates) {
      const date = dateValue(candidate);
      if (date && !Number.isNaN(date.getTime())) return date.toLocaleString();
    }
    return '—';
  }

  async function render(root) {
    if (!root) return;
    root.innerHTML = `<section class="jamal-admin-users">
      <h1>🛡️ Admin — Firebase Accounts</h1>
      <p class="jamal-admin-users__hint">All accounts registered in this project's Firebase Authentication.</p>
      <div class="jamal-admin-users__toolbar">
        <button type="button" class="jamal-admin-users__refresh">↻ Refresh</button>
        <span class="jamal-admin-users__count" aria-live="polite"></span>
      </div>
      <div class="jamal-admin-users__status" role="status" aria-live="polite">Checking administrator access…</div>
      <div class="jamal-admin-users__table-wrap" hidden>
        <table><thead><tr><th>#</th><th>User name</th><th>Email</th><th>Sign-in provider</th><th>Last login</th></tr></thead><tbody></tbody></table>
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

        const users = await window.JAMAL.getAllAuthUsers();
        users.sort((a, b) => {
          const nameA = a.displayName || a.name || a.fullName || a.email || a.googleEmail || '';
          const nameB = b.displayName || b.name || b.fullName || b.email || b.googleEmail || '';
          return String(nameA).localeCompare(String(nameB));
        });

        tbody.innerHTML = users.map((item, index) => {
          const email = item.email || '—';
          const name = item.displayName || email;
          const providers = Array.isArray(item.providers) && item.providers.length
            ? item.providers.join(', ')
            : '—';
          return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(name) +
            '</td><td>' + escapeHtml(email) + '</td><td>' + escapeHtml(providers) + '</td><td>' +
            escapeHtml(getLastLogin(item)) + '</td></tr>';
        }).join('');

        count.textContent = users.length + (users.length === 1 ? ' account' : ' accounts');
        if (!users.length) {
          status.textContent = 'No Firebase Authentication accounts were returned.';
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
    // Render the page immediately; retrieve Firestore records in the background.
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
