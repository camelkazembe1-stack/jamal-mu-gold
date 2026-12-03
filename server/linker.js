'use strict';

// One browser entry point for Firebase configuration and all user-owned data.
const browserLinker = `(() => {
  const serverUrl = '/server.js';
  const BUSINESS_ID = 'jamal-primary-business';
  const ADMIN_EMAIL = 'camelkazembe1@gmail.com';
  const USER_COLLECTION = 'user';

  async function requestServer(payload) {
    const options = payload
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      : { method: 'GET' };
    const response = await fetch(serverUrl, options);
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || 'JAMAL server request failed.');
    return result;
  }

  const ready = requestServer()
    .then(async (result) => {
      const appSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js');
      const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(result.firebase);
      const firestoreSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js');
      const db = firestoreSdk.getFirestore(app);
      const authSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');
      const auth = authSdk.getAuth(app);
      const authStateReady = auth.authStateReady();
      const googleProvider = new authSdk.GoogleAuthProvider();

      authSdk.onAuthStateChanged(auth, async (user) => {
        window.dispatchEvent(new CustomEvent('jamal:auth-state', { detail: { user } }));
        if (!user) return;
        try {
          const oldProfileSnapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, 'users', user.uid));
          const oldProfile = oldProfileSnapshot.exists() ? oldProfileSnapshot.data() : {};
          await firestoreSdk.setDoc(firestoreSdk.doc(db, USER_COLLECTION, user.uid), {
            ...oldProfile,
            uid: user.uid,
            email: user.email || oldProfile.email || '',
            displayName: user.displayName || oldProfile.displayName || '',
            photoURL: user.photoURL || oldProfile.photoURL || '',
            providers: (user.providerData || []).map((provider) => provider.providerId),
            lastLoginAt: firestoreSdk.serverTimestamp()
          }, { merge: true });
        } catch (error) {
          console.warn('JAMAL could not update the user profile. Check Firestore permissions.', error);
        }
      });

      let analytics = null;
      try {
        const analyticsSdk = await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-analytics.js');
        if (analyticsSdk.isSupported && await analyticsSdk.isSupported()) analytics = analyticsSdk.getAnalytics(app);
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

  // Approximate UTF-8 document payload size. Firestore does not expose per-user
  // storage totals through its browser SDK, so JAMAL tracks bytes as records are written.
  function estimateDocumentBytes(value) {
    const copy = {};
    Object.keys(value || {}).forEach((key) => {
      if (key !== '_jamalStorageBytes' && key !== 'updatedAt') copy[key] = value[key];
    });
    try { return new TextEncoder().encode(JSON.stringify(copy)).length; }
    catch (_error) { return 0; }
  }

  function addStorageMetadata(record) {
    const bytes = estimateDocumentBytes(record);
    return { data: { ...record, _jamalStorageBytes: bytes }, bytes };
  }

  async function changeUserStorage(services, user, difference) {
    const amount = Math.trunc(Number(difference) || 0);
    if (!amount) return;
    const sdk = services.firestoreSdk;
    await sdk.setDoc(sdk.doc(services.db, USER_COLLECTION, user.uid), {
      storageBytes: sdk.increment(amount),
      storageTrackingUpdatedAt: sdk.serverTimestamp()
    }, { merge: true });
  }

  function storedDocumentBytes(data) {
    return Number.isFinite(Number(data && data._jamalStorageBytes))
      ? Number(data._jamalStorageBytes) : estimateDocumentBytes(data || {});
  }

  function validateCollectionName(name) {
    const value = String(name || '').trim();
    if (!/^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(value) || value === '_system') {
      throw new Error('Enter a valid JAMAL data collection name.');
    }
    return value;
  }

  async function ensureUserDocument(services, user) {
    const sdk = services.firestoreSdk;
    const reference = sdk.doc(services.db, USER_COLLECTION, user.uid);
    await sdk.setDoc(reference, {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || '',
      photoURL: user.photoURL || '',
      providers: (user.providerData || []).map((provider) => provider.providerId),
      updatedAt: sdk.serverTimestamp()
    }, { merge: true });
    return reference;
  }

  async function requireSignedInServices() {
    const services = await ready;
    await services.authStateReady;
    const user = services.auth.currentUser;
    if (!user) throw new Error('Please sign in with Google to use JAMAL.');
    await ensureUserDocument(services, user);
    return { services, user };
  }

  function userCollection(services, user, collectionName) {
    return services.firestoreSdk.collection(
      services.db, USER_COLLECTION, user.uid, validateCollectionName(collectionName)
    );
  }

  async function signInWithGoogle() {
    const services = await ready;
    const result = await services.authSdk.signInWithPopup(services.auth, services.googleProvider);
    return result.user;
  }

  // Generic methods for all present and future modules:
  // user/{uid}/{module-collection}/{record-id}
  async function saveUserRecords(collectionName, records) {
    const list = Array.isArray(records) ? records : [records];
    if (!list.length || list.some((record) => !record || typeof record !== 'object' || Array.isArray(record))) {
      throw new Error('Provide at least one valid record to save.');
    }
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const collectionRef = userCollection(services, user, collectionName);
    const ids = [];
    for (let start = 0; start < list.length; start += 450) {
      const batch = sdk.writeBatch(services.db);
      let addedBytes = 0;
      list.slice(start, start + 450).forEach((record) => {
        const reference = sdk.doc(collectionRef);
        const prepared = addStorageMetadata({ ...record, ownerId: user.uid,
          createdAt: record.createdAt || sdk.serverTimestamp(), updatedAt: sdk.serverTimestamp() });
        batch.set(reference, prepared.data);
        addedBytes += prepared.bytes;
        ids.push(reference.id);
      });
      await batch.commit();
      await changeUserStorage(services, user, addedBytes);
    }
    return { ids };
  }

  async function getUserRecords(collectionName) {
    const { services, user } = await requireSignedInServices();
    const snapshot = await services.firestoreSdk.getDocs(userCollection(services, user, collectionName));
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => {
        const dateA = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
        const dateB = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
        return dateB - dateA;
      });
  }

  async function updateUserRecord(collectionName, id, changes) {
    if (!id || !changes || typeof changes !== 'object' || Array.isArray(changes)) {
      throw new Error('Record details are incomplete.');
    }
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const reference = sdk.doc(userCollection(services, user, collectionName), String(id));
    const snapshot = await sdk.getDoc(reference);
    if (!snapshot.exists()) throw new Error('This record could not be found in your account.');
    const safeChanges = { ...changes };
    delete safeChanges.ownerId;
    delete safeChanges.createdAt;
    delete safeChanges._jamalStorageBytes;
    const beforeBytes = storedDocumentBytes(snapshot.data());
    const afterBytes = estimateDocumentBytes({ ...snapshot.data(), ...safeChanges });
    safeChanges._jamalStorageBytes = afterBytes;
    const beforeBytes = storedDocumentBytes(snapshot.data());
    const afterBytes = estimateDocumentBytes({ ...snapshot.data(), ...safeChanges });
    safeChanges._jamalStorageBytes = afterBytes;
    safeChanges.updatedAt = sdk.serverTimestamp();
    await sdk.updateDoc(reference, safeChanges);
    await changeUserStorage(services, user, afterBytes - beforeBytes);
    await changeUserStorage(services, user, afterBytes - beforeBytes);
  }

  async function deleteUserRecords(collectionName, ids) {
    if (!Array.isArray(ids) || !ids.length) throw new Error('Select at least one record.');
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const collectionRef = userCollection(services, user, collectionName);
    const uniqueIds = [...new Set(ids.map(String))];
    const snapshots = await Promise.all(uniqueIds.map((id) => sdk.getDoc(sdk.doc(collectionRef, id))));
    if (snapshots.some((snapshot) => !snapshot.exists())) {
      throw new Error('One or more selected records could not be found. Nothing was deleted.');
    }
    let removedBytes = 0;
    for (let start = 0; start < snapshots.length; start += 450) {
      const batch = sdk.writeBatch(services.db);
      snapshots.slice(start, start + 450).forEach((snapshot) => {
        removedBytes += storedDocumentBytes(snapshot.data());
        batch.delete(snapshot.ref);
      });
      await batch.commit();
    }
    await changeUserStorage(services, user, -removedBytes);
    return { deleted: snapshots.length };
  }

  async function saveTransactionGroup(records) {
    if (!Array.isArray(records) || records.length === 0) throw new Error('No transaction details were provided.');
    if (records.length > 500) throw new Error('A transaction batch cannot contain more than 500 records.');
    const normalizedRecords = records.map((record, index) => {
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new Error('Transaction ' + (index + 1) + ' has invalid details.');
      }
      const group = String(record.group || '').trim().toUpperCase();
      const category = String(record.category || '').trim().toUpperCase();
      const amount = Number(record.amount);
      if (!['IN', 'OUT', 'CONTRA'].includes(group)) throw new Error('Transaction ' + (index + 1) + ' has an invalid group.');
      if (!category) throw new Error('Transaction ' + (index + 1) + ' is missing its category.');
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Transaction ' + (index + 1) + ' must have an amount greater than zero.');
      }
      return { ...record, group, category, amount };
    });
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const collectionRef = userCollection(services, user, 'transactions');
    const batch = sdk.writeBatch(services.db);
    const ids = [];
    let addedBytes = 0;
    normalizedRecords.forEach((record) => {
      const reference = sdk.doc(collectionRef);
      const prepared = addStorageMetadata({ ...record, businessId: BUSINESS_ID,
        ownerId: user.uid, createdAt: sdk.serverTimestamp(), updatedAt: sdk.serverTimestamp() });
      batch.set(reference, prepared.data);
      addedBytes += prepared.bytes;
      ids.push(reference.id);
    });
    await batch.commit();
    await changeUserStorage(services, user, addedBytes);
    return { ids };
  }

  async function migrateLegacyTransactions(services, user) {
    const sdk = services.firestoreSdk;
    const marker = sdk.doc(services.db, USER_COLLECTION, user.uid, '_system', 'legacy-transactions-v1');
    const markerSnapshot = await sdk.getDoc(marker);
    if (markerSnapshot.exists()) return;
    const oldQuery = sdk.query(
      sdk.collection(services.db, 'transactions'),
      sdk.where('ownerId', '==', user.uid)
    );
    const oldSnapshot = await sdk.getDocs(oldQuery);
    const target = sdk.collection(services.db, USER_COLLECTION, user.uid, 'transactions');
    for (let start = 0; start < oldSnapshot.docs.length; start += 450) {
      const batch = sdk.writeBatch(services.db);
      oldSnapshot.docs.slice(start, start + 450).forEach((oldDoc) => {
        batch.set(sdk.doc(target, oldDoc.id), {
          ...oldDoc.data(),
          ownerId: user.uid,
          migratedFromLegacyTransactions: true
        }, { merge: true });
      });
      await batch.commit();
    }
    await sdk.setDoc(marker, {
      completedAt: sdk.serverTimestamp(),
      migratedCount: oldSnapshot.docs.length
    }, { merge: true });
  }

  function sortTransactions(records) {
    return records.sort((a, b) => {
      const dateA = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
      const dateB = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
      return dateB - dateA;
    });
  }

  async function getBusinessTransactions() {
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const target = userCollection(services, user, 'transactions');
    try {
      await migrateLegacyTransactions(services, user);
      const snapshot = await sdk.getDocs(target);
      return sortTransactions(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    } catch (migrationError) {
      console.warn('JAMAL legacy transaction migration will retry later:', migrationError);
      const [currentSnapshot, legacySnapshot] = await Promise.all([
        sdk.getDocs(target),
        sdk.getDocs(sdk.query(sdk.collection(services.db, 'transactions'), sdk.where('ownerId', '==', user.uid)))
      ]);
      const records = new Map();
      legacySnapshot.docs.forEach((item) => records.set(item.id, { id: item.id, ...item.data() }));
      currentSnapshot.docs.forEach((item) => records.set(item.id, { id: item.id, ...item.data() }));
      return sortTransactions([...records.values()]);
    }
  }

  async function getLoginUsers() {
    const { services, user } = await requireSignedInServices();
    if (String(user.email || '').toLowerCase() !== ADMIN_EMAIL) {
      throw new Error('Access denied. This page is reserved for the administrator.');
    }
    const sdk = services.firestoreSdk;
    try {
      const legacyUsers = await sdk.getDocs(sdk.collection(services.db, 'users'));
      for (let start = 0; start < legacyUsers.docs.length; start += 450) {
        const batch = sdk.writeBatch(services.db);
        legacyUsers.docs.slice(start, start + 450).forEach((item) => {
          batch.set(sdk.doc(services.db, USER_COLLECTION, item.id), { ...item.data(), uid: item.id }, { merge: true });
        });
        await batch.commit();
      }
    } catch (error) {
      console.warn('JAMAL legacy user profile migration will retry later:', error);
    }
    const snapshot = await sdk.getDocs(sdk.collection(services.db, USER_COLLECTION));
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => String(a.email || '').localeCompare(String(b.email || '')));
  }

  async function updateBusinessTransaction(id, changes) {
    if (!id || !changes || typeof changes !== 'object') throw new Error('Transaction details are incomplete.');
    const { services, user } = await requireSignedInServices();
    const sdk = services.firestoreSdk;
    const reference = sdk.doc(services.db, USER_COLLECTION, user.uid, 'transactions', String(id));
    let snapshot = await sdk.getDoc(reference);
    if (!snapshot.exists()) {
      await migrateLegacyTransactions(services, user);
      snapshot = await sdk.getDoc(reference);
    }
    if (!snapshot.exists() || snapshot.data().businessId !== BUSINESS_ID) {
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
    try {
      await migrateLegacyTransactions(services, user);
    } catch (error) {
      console.warn('JAMAL could not finish legacy migration before deletion:', error);
    }
    const uniqueIds = [...new Set(ids.map(String))];
    const references = uniqueIds.map((id) => sdk.doc(services.db, USER_COLLECTION, user.uid, 'transactions', id));
    const snapshots = await Promise.all(references.map((reference) => sdk.getDoc(reference)));
    if (snapshots.some((snapshot) => !snapshot.exists() || snapshot.data().businessId !== BUSINESS_ID)) {
      throw new Error('One or more selected records do not belong to your business. Nothing was deleted.');
    }
    let removedBytes = 0;
    for (let start = 0; start < snapshots.length; start += 450) {
      const batch = sdk.writeBatch(services.db);
      snapshots.slice(start, start + 450).forEach((snapshot) => {
        removedBytes += storedDocumentBytes(snapshot.data());
        batch.delete(snapshot.ref);
      });
      await batch.commit();
    }
    await changeUserStorage(services, user, -removedBytes);
    return { deleted: snapshots.length };
  }

  window.JAMAL = Object.freeze({
    ready,
    requestServer,
    signInWithGoogle,
    saveUserRecords,
    getUserRecords,
    updateUserRecord,
    deleteUserRecords,
    saveTransactionGroup,
    getBusinessTransactions,
    getLoginUsers,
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
