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
    if (typeof value === 'object' && Number.isFinite(value.seconds)) return new Date(value.seconds * 1000);
    return null;
  }

  function formatBytes(value) {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes < 0) return 'Not measured';
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return (bytes / Math.pow(1024, exponent)).toFixed(exponent === 0 ? 0 : 2) + ' ' + units[exponent];
  }

  function getLastLogin(user) {
    const date = dateValue(user.lastLoginAt || user.lastSignInAt || user.lastLogin || user.createdAt);
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : '—';
  }

  async function render(root) {
    if (!root) return;
    root.innerHTML = `<section class="jamal-admin-users">
      <h1>🛡️ Admin — JAMAL Users</h1>
      <p class="jamal-admin-users__hint">User profiles and Google accounts recorded in the <code>user</code> collection.</p>
      <div class="jamal-admin-users__toolbar">
        <button type="button" class="jamal-admin-users__refresh">↻ Refresh</button>
        <span class="jamal-admin-users__count" aria-live="polite"></span>
      </div>
      <div class="jamal-admin-users__status" role="status" aria-live="polite">Checking administrator access…</div>
      <div class="jamal-admin-users__table-wrap" hidden>
        <table><thead><tr><th>#</th><th>User name</th><th>Google email</th><th>Last login</th><th>Space Used</th></tr></thead><tbody></tbody></table>
      </div>
      <p class="jamal-admin-users__hint">Space Used is an estimated total tracked by JAMAL for records saved or changed through its shared database functions. Older records created before tracking may not be included.</p>
    </section>`;

    const status = root.querySelector('.jamal-admin-users__status');
    const tableWrap = root.querySelector('.jamal-admin-users__table-wrap');
    const tbody = root.querySelector('tbody');
    const count = root.querySelector('.jamal-admin-users__count');
    const refresh = root.querySelector('.jamal-admin-users__refresh');

    async function loadUsers() {
      status.hidden = false;
      status.classList.remove('jamal-admin-users__error');
      status.textContent = 'Retrieving JAMAL user profiles…';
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
        tbody.innerHTML = users.map((item, index) => {
          const email = item.email || '—';
          const name = item.displayName || email;
          const spaceUsed = Object.prototype.hasOwnProperty.call(item, 'storageBytes')
            ? formatBytes(item.storageBytes) : 'Not measured';
          return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(name) +
            '</td><td>' + escapeHtml(email) + '</td><td>' + escapeHtml(getLastLogin(item)) +
            '</td><td>' + escapeHtml(spaceUsed) + '</td></tr>';
        }).join('');
        count.textContent = users.length + (users.length === 1 ? ' user' : ' users');
        if (!users.length) {
          status.textContent = 'No JAMAL user profiles have been recorded yet.';
          return;
        }
        status.hidden = true;
        tableWrap.hidden = false;
      } catch (error) {
        status.textContent = error && error.message ? error.message : 'Could not retrieve JAMAL user profiles.';
        status.classList.add('jamal-admin-users__error');
        console.error('JAMAL Admin user directory failed:', error);
      } finally {
        refresh.disabled = false;
      }
    }

    refresh.addEventListener('click', loadUsers);
    loadUsers();
  }

  window.JAMAL_PAGES = window.JAMAL_PAGES || {};
  window.JAMAL_PAGES.adminUsers = { render };
  document.addEventListener('DOMContentLoaded', () => {
    const standaloneRoot = document.getElementById('admin-users-root');
    if (standaloneRoot) render(standaloneRoot);
  });
})();
