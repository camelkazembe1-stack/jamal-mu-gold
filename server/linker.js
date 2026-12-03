'use strict';

// One browser entry point for Firebase configuration and database operations.
const browserLinker = `(() => {
  const serverUrl = '/server.js';
  const BUSINESS_ID = 'jamal-primary-business';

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
      // Firebase may restore a previous login after getAuth() returns.
      // Wait for that first auth decision before checking or saving transactions.
      const authStateReady = auth.authStateReady();
      const googleProvider = new authSdk.GoogleAuthProvider();
      authSdk.onAuthStateChanged(auth, async (user) => {
        window.dispatchEvent(new CustomEvent('jamal:auth-state', { detail: { user } }));
        if (user) {
          try {
            await firestoreSdk.setDoc(firestoreSdk.doc(db, 'users', user.uid), {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || '',
              photoURL: user.photoURL || '',
              lastLoginAt: firestoreSdk.serverTimestamp()
            }, { merge: true });
          } catch (error) {
            console.warn('JAMAL could not update the login directory. Check Firestore rules.', error);
          }
        }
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
      return { app, db, firestoreSdk, authSdk, auth, authStateReady, googleProvider, analytics, server: result };
    })
    .catch((error) => {
      const status = document.getElementById('system-status');
      if (status) status.textContent = 'JAMAL could not connect to its server. Please try again.';
      console.error('JAMAL initialization failed:', error);
      throw error;
    });

  async function requireSignedInServices() {
    const services = await ready;
    await services.authStateReady;
    const user = services.auth.currentUser;
    if (!user) throw new Error('Please sign in with Google to manage transactions.');
    return { services, user };
  }

  async function signInWithGoogle() {
    const services = await ready;
    const result = await services.authSdk.signInWithPopup(services.auth, services.googleProvider);
    return result.user;
  }

  async function saveTransactionGroup(records) {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error('No transaction details were provided.');
    }
    // Firestore write batches are limited to 500 writes. Keep a related
    // multi-record transaction atomic rather than silently splitting it.
    if (records.length > 500) {
      throw new Error('A transaction batch cannot contain more than 500 records.');
    }
    const normalizedRecords = records.map((record, index) => {
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new Error('Transaction ' + (index + 1) + ' has invalid details.');
      }
      const group = String(record.group || '').trim().toUpperCase();
      const category = String(record.category || '').trim().toUpperCase();
      const amount = Number(record.amount);
      if (!['IN', 'OUT', 'CONTRA'].includes(group)) {
        throw new Error('Transaction ' + (index + 1) + ' has an invalid group.');
      }
      if (!category) {
        throw new Error('Transaction ' + (index + 1) + ' is missing its category.');
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Transaction ' + (index + 1) + ' must have an amount greater than zero.');
      }
      return { ...record, group, category, amount };
    });
    const { services, user } = await requireSignedInServices();
    const batch = services.firestoreSdk.writeBatch(services.db);
    const savedIds = [];
    normalizedRecords.forEach((record) => {
      const reference = services.firestoreSdk.doc(
        services.firestoreSdk.collection(services.db, 'transactions')
      );
      batch.set(reference, {
        ...record,
        businessId: BUSINESS_ID,
        ownerId: user.uid,
        createdAt: services.firestoreSdk.serverTimestamp()
      });
      savedIds.push(reference.id);
    });
    await batch.commit();
    return { ids: savedIds };
  }

  async function getLoginUsers() {
    const { services, user } = await requireSignedInServices();
    if (String(user.email || '').toLowerCase() !== 'camelkazembe1@gmail.com') {
      throw new Error('Access denied. This page is reserved for the administrator.');
    }
    const snapshot = await services.firestoreSdk.getDocs(
      services.firestoreSdk.collection(services.db, 'users')
    );
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => String(a.email || '').localeCompare(String(b.email || '')));
  }

  async function getAllAuthUsers() {
    const { user } = await requireSignedInServices();
    if (String(user.email || '').toLowerCase() !== 'camelkazembe1@gmail.com') {
      throw new Error('Access denied. This page is reserved for the administrator.');
    }
    const idToken = await user.getIdToken();
    const response = await fetch('/admin-users.js', {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + idToken },
      cache: 'no-store'
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.error || 'Could not retrieve Firebase Authentication users.');
    }
    return Array.isArray(result.users) ? result.users : [];
  }

  async function getBusinessTransactions() {
    const services = await ready;
    const sdk = services.firestoreSdk;
    const recordsQuery = sdk.query(
      sdk.collection(services.db, 'transactions'),
      sdk.where('businessId', '==', BUSINESS_ID)
    );
    const snapshot = await sdk.getDocs(recordsQuery);
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => {
        const dateA = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
        const dateB = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
        return dateB - dateA;
      });
  }

  async function updateBusinessTransaction(id, changes) {
    if (!id || !changes || typeof changes !== 'object') {
      throw new Error('Transaction details are incomplete.');
    }
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const reference = sdk.doc(services.db, 'transactions', id);
    const snapshot = await sdk.getDoc(reference);
    if (!snapshot.exists() || snapshot.data().businessId !== BUSINESS_ID ||
        snapshot.data().ownerId !== user.uid) {
      throw new Error('This transaction does not belong to your business.');
    }
    const safeChanges = {};
    if (Object.prototype.hasOwnProperty.call(changes, 'amount')) {
      const amount = Number(changes.amount);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter a valid amount.');
      safeChanges.amount = amount;
    }
    if (Object.prototype.hasOwnProperty.call(changes, 'description')) {
      safeChanges.description = String(changes.description).slice(0, 160);
    }
    safeChanges.updatedAt = sdk.serverTimestamp();
    await sdk.updateDoc(reference, safeChanges);
  }

  async function deleteBusinessTransactions(ids) {
    if (!Array.isArray(ids) || !ids.length) throw new Error('Select at least one transaction.');
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const uniqueIds = [...new Set(ids)];
    const snapshots = await Promise.all(uniqueIds.map((id) =>
      sdk.getDoc(sdk.doc(services.db, 'transactions', id))
    ));
    const owned = snapshots.filter((snapshot) => snapshot.exists() &&
      snapshot.data().businessId === BUSINESS_ID && snapshot.data().ownerId === user.uid);
    if (owned.length !== uniqueIds.length) {
      throw new Error('One or more selected records do not belong to your business. Nothing was deleted.');
    }
    for (let start = 0; start < owned.length; start += 450) {
      const batch = sdk.writeBatch(services.db);
      owned.slice(start, start + 450).forEach((snapshot) => batch.delete(snapshot.ref));
      await batch.commit();
    }
    return { deleted: owned.length };
  }

  window.JAMAL = Object.freeze({
    ready,
    requestServer,
    signInWithGoogle,
    saveTransactionGroup,
    getBusinessTransactions,
    getLoginUsers,
    getAllAuthUsers,
    updateBusinessTransaction,
    deleteBusinessTransactions,
    get currentUser() {
      return ready.then(async (services) => {
        await services.authStateReady;
        return services.auth.currentUser;
      });
    },
    get isAuthenticated() {
      return ready.then(async (services) => {
        await services.authStateReady;
        return Boolean(services.auth.currentUser);
      });
    }
  });
})();`;

module.exports = function jamalLinker(_req, res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
  res.end(browserLinker);
};
