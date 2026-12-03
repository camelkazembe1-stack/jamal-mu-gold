'use strict';

const crypto = require('crypto');

const PROJECT_ID = 'jamal-multisystem-managment';
const ADMIN_EMAIL = 'camelkazembe1@gmail.com';
const FIREBASE_API_KEY = 'AIzaSyAGYva9Y7VhynSlcclsZYAsAYL4kDExM2U';
const TOKEN_URI = 'https://oauth2.googleapis.com/token';
const AUTH_SCOPE = 'https://www.googleapis.com/auth/identitytoolkit';

let cachedAccessToken = null;
let cachedAccessTokenExpiry = 0;

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Authorization');
  res.end(JSON.stringify(payload));
}

function base64Url(value) {
  return Buffer.from(value).toString('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error('Server setup required: add FIREBASE_SERVICE_ACCOUNT_JSON to the Vercel environment variables.');
  }
  let account;
  try {
    account = JSON.parse(raw);
  } catch (_error) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.');
  }
  if (!account.client_email || !account.private_key) {
    throw new Error('The Firebase service account JSON must contain client_email and private_key.');
  }
  return account;
}

async function getGoogleAccessToken(account) {
  if (cachedAccessToken && Date.now() < cachedAccessTokenExpiry - 60000) {
    return cachedAccessToken;
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(JSON.stringify({
    iss: account.client_email,
    scope: AUTH_SCOPE,
    aud: account.token_uri || TOKEN_URI,
    iat: now,
    exp: now + 3600
  }));
  const unsigned = header + '.' + claim;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const privateKey = String(account.private_key).replace(/\\n/g, '\n');
  const assertion = unsigned + '.' + base64Url(signer.sign(privateKey));
  const tokenResponse = await fetch(account.token_uri || TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error('Google service-account authorization failed: ' +
      (tokenData.error_description || tokenData.error || 'No access token was returned.'));
  }
  cachedAccessToken = tokenData.access_token;
  cachedAccessTokenExpiry = Date.now() + Number(tokenData.expires_in || 3600) * 1000;
  return cachedAccessToken;
}

async function verifyAdmin(idToken) {
  const response = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(FIREBASE_API_KEY),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );
  const result = await response.json();
  if (!response.ok || !Array.isArray(result.users) || !result.users.length) {
    const message = result.error && result.error.message;
    throw Object.assign(new Error(message || 'Your sign-in session is invalid. Please sign in again.'), { statusCode: 401 });
  }
  const user = result.users[0];
  if (String(user.email || '').toLowerCase() !== ADMIN_EMAIL) {
    throw Object.assign(new Error('Access denied. This endpoint is reserved for the administrator.'), { statusCode: 403 });
  }
}

async function getAllAuthenticationUsers(accessToken) {
  const users = [];
  let nextPageToken = '';
  let pageCount = 0;
  do {
    const url = new URL(
      'https://identitytoolkit.googleapis.com/v1/projects/' +
      encodeURIComponent(PROJECT_ID) + '/accounts:batchGet'
    );
    url.searchParams.set('maxResults', '1000');
    if (nextPageToken) url.searchParams.set('nextPageToken', nextPageToken);

    const response = await fetch(url, {
      headers: { Authorization: 'Bearer ' + accessToken }
    });
    const result = await response.json();
    if (!response.ok) {
      const apiMessage = result.error && result.error.message;
      throw new Error('Firebase Authentication directory request failed: ' +
        (apiMessage || 'Google returned HTTP ' + response.status) +
        '. Check that the service account has firebaseauth.users.get permission.');
    }

    (Array.isArray(result.users) ? result.users : []).forEach((user) => {
      users.push({
        uid: user.localId || '',
        displayName: user.displayName || '',
        email: user.email || '',
        photoURL: user.photoUrl || '',
        lastLoginAt: user.lastLoginAt || '',
        createdAt: user.createdAt || '',
        providers: Array.isArray(user.providerUserInfo)
          ? [...new Set(user.providerUserInfo.map((provider) => provider.providerId).filter(Boolean))]
          : [],
        disabled: Boolean(user.disabled)
      });
    });

    nextPageToken = result.nextPageToken || '';
    pageCount += 1;
    if (pageCount > 10000) throw new Error('Authentication directory pagination exceeded the safety limit.');
  } while (nextPageToken);

  return users.sort((a, b) =>
    String(a.displayName || a.email).localeCompare(String(b.displayName || b.email))
  );
}

module.exports = async function adminUsers(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  try {
    const authorization = String(req.headers.authorization || '');
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return sendJson(res, 401, { ok: false, error: 'A valid JAMAL administrator sign-in is required.' });
    }

    await verifyAdmin(match[1]);
    const serviceAccount = getServiceAccount();
    const accessToken = await getGoogleAccessToken(serviceAccount);
    const users = await getAllAuthenticationUsers(accessToken);
    return sendJson(res, 200, { ok: true, total: users.length, users });
  } catch (error) {
    console.error('JAMAL Admin Authentication directory error:', error);
    const status = error.statusCode || 500;
    return sendJson(res, status, {
      ok: false,
      error: error.message || 'Could not retrieve Firebase Authentication users.'
    });
  }
};
