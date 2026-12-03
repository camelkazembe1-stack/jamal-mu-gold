'use strict';

// Firebase Web configuration is public client configuration, not an Admin SDK secret.
// Keep it centralized here so public pages never duplicate project settings.
const firebaseConfig = Object.freeze({
  apiKey: 'AIzaSyAGYva9Y7VhynSlcclsZYAsAYL4kDExM2U',
  authDomain: 'jamal-multisystem-managment.firebaseapp.com',
  projectId: 'jamal-multisystem-managment',
  storageBucket: 'jamal-multisystem-managment.firebasestorage.app',
  messagingSenderId: '59322369550',
  appId: '1:59322369550:web:8b1461601e2fc9dd9d9e5f',
  measurementId: 'G-VKXVNH6CCP'
});

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

module.exports = function jamalServer(req, res) {
  if (req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      service: 'JAMAL server',
      firebase: firebaseConfig
    });
  }

  if (req.method === 'POST') {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (body.action === 'ping') {
      return sendJson(res, 200, { ok: true, service: 'JAMAL server', message: 'Server connection is active.' });
    }
    return sendJson(res, 400, { ok: false, error: 'Unsupported server action.' });
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
};
