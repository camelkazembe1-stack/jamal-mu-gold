'use strict';

// One browser entry point for Firebase configuration and database operations.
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

      const firestoreSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');
      const db = firestoreSdk.getFirestore(app);
      const authSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');
      const auth = authSdk.getAuth(app);
      const googleProvider = new authSdk.GoogleAuthProvider();
      authSdk.onAuthStateChanged(auth, (user) => {
        window.dispatchEvent(new CustomEvent('jamal:auth-state', { detail: { user } }));
      });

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
      return { app, db, firestoreSdk, authSdk, auth, googleProvider, analytics, server: result };
    })
    .catch((error) => {
      const status = document.getElementById('system-status');
      if (status) status.textContent = 'JAMAL could not connect to its server. Please try again.';
      console.error('JAMAL initialization failed:', error);
      throw error;
    });

  async function signInWithGoogle() {
    const services = await ready;
    const result = await services.authSdk.signInWithPopup(services.auth, services.googleProvider);
    return result.user;
  }

  async function saveTransactionGroup(records) {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error('No transaction details were provided.');
    }
    const services = await ready;
    const batch = services.firestoreSdk.writeBatch(services.db);
    const savedIds = [];
    records.forEach((record) => {
      const reference = services.firestoreSdk.doc(
        services.firestoreSdk.collection(services.db, 'transactions')
      );
      batch.set(reference, {
        ...record,
        amount: Number(record.amount),
        createdAt: services.firestoreSdk.serverTimestamp()
      });
      savedIds.push(reference.id);
    });
    await batch.commit();
    return { ids: savedIds };
  }

  window.JAMAL = Object.freeze({
    ready,
    requestServer,
    signInWithGoogle,
    saveTransactionGroup,
    get currentUser() {
      return ready.then((services) => services.auth.currentUser);
    },
    get isAuthenticated() {
      return ready.then((services) => Boolean(services.auth.currentUser));
    }
  });
})();`;

module.exports = function jamalLinker(_req, res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
  res.end(browserLinker);
};
