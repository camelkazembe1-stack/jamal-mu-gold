'use strict';
(() => {
  const ADMIN_EMAIL = 'camelkazembe1@gmail.com';
  const style = document.createElement('style');
  style.textContent = `.jamal-admin-users{width:min(100%,1100px);margin:0 auto;padding:24px;color:#172033}.jamal-admin-users h1{margin:0 0 8px;font-size:1.5rem}.jamal-admin-users__hint{margin:0 0 18px;color:#64748b}.jamal-admin-users__status{padding:14px;border-radius:10px;background:#f1f5f9;color:#334155}.jamal-admin-users__table-wrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px}.jamal-admin-users table{width:100%;border-collapse:collapse;background:#fff}.jamal-admin-users th,.jamal-admin-users td{padding:13px 15px;border-bottom:1px solid #e2e8f0;text-align:left}.jamal-admin-users th{background:#f8fafc;color:#475569;font-size:.85rem}.jamal-admin-users tr:last-child td{border-bottom:0}.jamal-admin-users__refresh{margin:0 0 16px;padding:10px 16px;border:0;border-radius:8px;background:#2563eb;color:white;font:inherit;font-weight:700;cursor:pointer}.jamal-admin-users__error{background:#fff1f2;color:#9f1239}`;
  style.id = 'jamal-admin-users-style';
  document.head.appendChild(style);
  const escapeHtml = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function render(root) {
    root.innerHTML = `<section class="jamal-admin-users"><h1>🛡️ Admin — Google Accounts</h1><p class="jamal-admin-users__hint">Accounts that have signed in to JAMAL.</p><button type="button" class="jamal-admin-users__refresh">↻ Refresh</button><div class="jamal-admin-users__status" role="status" aria-live="polite">Retrieving account list…</div><div class="jamal-admin-users__table-wrap" hidden><table><thead><tr><th>#</th><th>User name</th><th>Google account</th></tr></thead><tbody></tbody></table></div></section>`;
    const status=root.querySelector('.jamal-admin-users__status'),wrap=root.querySelector('.jamal-admin-users__table-wrap'),tbody=root.querySelector('tbody');
    async function load(){
      status.hidden=false;status.classList.remove('jamal-admin-users__error');status.textContent='Retrieving account list…';wrap.hidden=true;
      try{
        const user=await window.JAMAL.currentUser;
        if(!user||String(user.email||'').toLowerCase()!==ADMIN_EMAIL)throw new Error('Access denied. Sign in with the administrator Google account.');
        const users=await window.JAMAL.getLoginUsers();
        tbody.innerHTML=users.map((u,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(u.displayName||'—')}</td><td>${escapeHtml(u.email||'—')}</td></tr>`).join('');
        if(!users.length){status.textContent='No accounts have been recorded yet. Newly signed-in accounts will appear here.';return;}
        status.hidden=true;wrap.hidden=false;
      }catch(error){status.textContent=error.message||'Could not load the account directory.';status.classList.add('jamal-admin-users__error');}
    }
    root.querySelector('.jamal-admin-users__refresh').addEventListener('click',load);await load();
  }
  window.JAMAL_PAGES=window.JAMAL_PAGES||{};window.JAMAL_PAGES.adminUsers={render};
})();