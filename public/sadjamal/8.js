'use strict';

(() => {
  const ADMIN_EMAIL = 'camelkazembe1@gmail.com';
  let linkerLoadPromise = null;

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

  function getLastLogin(user) {
    const date = dateValue(user.lastLoginAt || user.lastSignInAt || user.lastLogin || user.createdAt);
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : '—';
  }

  function formatBytes(value) {
    const bytes = Math.max(0, Number(value) || 0);
    if (bytes < 1024) return bytes + ' B';
    const units = ['KB', 'MB', 'GB', 'TB'];
    let size = bytes / 1024;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024;
      unit += 1;
    }
    return size.toFixed(size >= 10 ? 1 : 2) + ' ' + units[unit];
  }

  function ensureJamalLinker() {
    if (window.JAMAL) return Promise.resolve(window.JAMAL);
    if (linkerLoadPromise) return linkerLoadPromise;

    linkerLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/linker.js';
      script.async = true;
      script.onload = () => {
        if (window.JAMAL) {
          resolve(window.JAMAL);
          return;
        }
        linkerLoadPromise = null;
        reject(new Error('/linker.js loaded, but the JAMAL service did not initialize. Check the browser console for a script error.'));
      };
      script.onerror = () => {
        linkerLoadPromise = null;
        reject(new Error('Could not load /linker.js. Check the deployment route and try refreshing the page.'));
      };
      document.head.appendChild(script);
    });

    return linkerLoadPromise;
  }

  async function render(root) {
    if (!root) return;
    root.innerHTML = `<section class="jamal-admin-users">
      <h1>🛡️ Admin — JAMAL Users</h1>
      <p class="jamal-admin-users__hint">User profiles and Google accounts recorded in the <code>user</code> collection. Space Used is an estimate of the profile and saved transaction data; Firestore document/index overhead and other unlisted subcollections are not included.</p>
      <div class="jamal-admin-users__toolbar">
        <button type="button" class="jamal-admin-users__refresh">↻ Refresh</button>
        <span class="jamal-admin-users__count" aria-live="polite"></span>
      </div>
      <div class="jamal-admin-users__status" role="status" aria-live="polite">Connecting to JAMAL services…</div>
      <div class="jamal-admin-users__table-wrap" hidden>
        <table><thead><tr><th>#</th><th>User name</th><th>Google email</th><th>Last login</th><th>Space Used</th></tr></thead><tbody></tbody></table>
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
      status.textContent = 'Connecting to JAMAL services…';
      tableWrap.hidden = true;
      count.textContent = '';
      refresh.disabled = true;

      try {
        const jamal = await ensureJamalLinker();
        await jamal.ready;

        const user = await jamal.currentUser;
        if (!user) throw new Error('Please sign in with the administrator Google account first.');
        if (String(user.email || '').toLowerCase() !== ADMIN_EMAIL) {
          throw new Error('Access denied. This page is reserved for the administrator account.');
        }

        const users = await jamal.getLoginUsers();
        tbody.innerHTML = users.map((item, index) => {
          const email = item.email || '—';
          const name = item.displayName || email;
          return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(name) +
            '</td><td>' + escapeHtml(email) + '</td><td>' + escapeHtml(getLastLogin(item)) +
            '</td><td title="Estimated profile and transaction data; not exact Firebase billed storage">' +
            (Number.isFinite(Number(item.storageBytes)) && Number(item.storageBytes) > 0
              ? escapeHtml(formatBytes(item.storageBytes))
              : item.storageEstimateIncomplete ? 'Unavailable' : '—') +
            (item.storageEstimateIncomplete ? ' (partial)' : '') +
            '</td></tr>';
        }).join('');

        count.textContent = users.length + (users.length === 1 ? ' user' : ' users');
        if (!users.length) {
          status.textContent = 'No JAMAL user profiles have been recorded yet.';
          return;
        }
        status.hidden = true;
        tableWrap.hidden = false;
      } catch (error) {
        status.textContent = error && error.message
          ? error.message
          : 'Could not retrieve JAMAL user profiles.';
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
