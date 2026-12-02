'use strict';

// Vercel serves this handler at /linker.js. Public pages load this one
// shared browser entry point; it obtains configuration from /server.js.
const browserLinker = `(() => {
  const serverUrl = '/server.js';

  async function requestServer(payload) {
    const options = payload
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      : { method: 'GET' };
    const response = await fetch(serverUrl, options);
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.error || 'JAMAL server request failed.');
    }
    return result;
  }

  const ready = requestServer()
    .then(async (result) => {
      const appSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js');
      const app = appSdk.getApps().length
        ? appSdk.getApp()
        : appSdk.initializeApp(result.firebase);

      let analytics = null;
      try {
        const analyticsSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-analytics.js');
        if (analyticsSdk.isSupported && await analyticsSdk.isSupported()) {
          analytics = analyticsSdk.getAnalytics(app);
        }
      } catch (error) {
        console.warn('JAMAL analytics is unavailable in this browser.', error);
      }

      const status = document.getElementById('system-status');
      if (status) status.textContent = 'JAMAL services connected.';
      return { app, analytics, server: result };
    })
    .catch((error) => {
      const status = document.getElementById('system-status');
      if (status) status.textContent = 'JAMAL could not connect to its server. Please try again.';
      console.error('JAMAL initialization failed:', error);
      throw error;
    });

  window.JAMAL = Object.freeze({ ready, requestServer });
})();`;

module.exports = function jamalLinker(_req, res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
  res.end(browserLinker);
};
