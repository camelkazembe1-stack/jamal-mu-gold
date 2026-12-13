#!/usr/bin/env node
// JAMALI - SERVER/sync.js, the settings writer.
// SERVER/server.js is the single settings source. This script materializes
// SERVER/firebase.json for Firebase CLI use and refreshes the 502 CORE
// section inside public/sidebar.js between the JAMALI_502_BLOCK markers.
// The repository keeps the actual Firebase config inside SERVER; GitHub
// Actions create a temporary root-level link only while deploying because
// Firebase Hosting paths are rooted at the repository directory.
// The old separate public/502.js is gone - sidebar.js is the one shared
// module of the web root.
// Run it from anywhere:   node SERVER/sync.js

"use strict";

const fs = require("fs");
const path = require("path");

const START = "// ==== JAMALI SETTINGS SOURCE";
const END = "// ==== END JAMALI SETTINGS SOURCE ====";
const BLOCK_BEGIN = "/* ==== JAMALI_502_BLOCK_BEGIN (generated from SERVER/server.js) ==== */";
const BLOCK_END = "/* ==== JAMALI_502_BLOCK_END ==== */";

function fail(message) {
  console.error("ABORT: " + message);
  process.exit(1);
}

const root = path.resolve(__dirname, "..");
const serverPath = path.join(root, "SERVER", "server.js");
const serverText = fs.readFileSync(serverPath, "utf8");

const a = serverText.indexOf(START);
const b = serverText.indexOf(END);
if (a === -1 || b === -1 || b <= a) fail("the settings block is missing from SERVER/server.js.");
const block = serverText.slice(a, b);

const S = new Function(
  block +
    "\nreturn { DATABASE_PROJECT, VERCEL_SPEC, FIREBASE_JSON_SPEC, FIRESTORE_RULES, APPLY_RULES_SH, AI_PROVIDER_SPEC };"
)();

if (typeof S.DATABASE_PROJECT !== "string" || !S.DATABASE_PROJECT) {
  fail("DATABASE_PROJECT is empty.");
}

if (!S.AI_PROVIDER_SPEC
  || S.AI_PROVIDER_SPEC.provider !== "zai"
  || typeof S.AI_PROVIDER_SPEC.apiKeyEnv !== "string"
  || typeof S.AI_PROVIDER_SPEC.baseUrl !== "string"
  || typeof S.AI_PROVIDER_SPEC.model !== "string") {
  fail("AI_PROVIDER_SPEC is missing required Z.ai settings.");
}
if (!S.VERCEL_SPEC || !Array.isArray(S.VERCEL_SPEC.redirects) || !S.VERCEL_SPEC.redirects.length) {
  fail("VERCEL_SPEC.redirects is empty.");
}
if (typeof S.FIRESTORE_RULES !== "string" || S.FIRESTORE_RULES.indexOf("rules_version") !== 0) {
  fail("FIRESTORE_RULES does not look like Firestore rules.");
}
if (typeof S.APPLY_RULES_SH !== "string"
  || S.APPLY_RULES_SH.indexOf("deploy --only firestore:rules") === -1
  || S.APPLY_RULES_SH.indexOf("login") === -1) {
  fail("APPLY_RULES_SH does not look like the rules publisher.");
}

if (!S.FIREBASE_JSON_SPEC
  || S.FIREBASE_JSON_SPEC.hosting?.public !== "public"
  || !Array.isArray(S.FIREBASE_JSON_SPEC.hosting?.rewrites)) {
  fail("FIREBASE_JSON_SPEC is missing required Firebase Hosting settings.");
}

const vercelConfigPath = path.join(root, "vercel.json");
fs.writeFileSync(vercelConfigPath, JSON.stringify(S.VERCEL_SPEC, null, 2) + "\\n");

const apiDirectory = path.join(root, "SERVER", "api");
fs.mkdirSync(apiDirectory, { recursive: true });
const aiProviderConfigPath = path.join(apiDirectory, "provider-config.js");
fs.writeFileSync(
  aiProviderConfigPath,
  '"use strict";\n\n// Generated from SERVER/server.js by SERVER/sync.js. Do not edit by hand.\n' +
    "module.exports = Object.freeze(" + JSON.stringify(S.AI_PROVIDER_SPEC, null, 2) + ");\n"
);

const firebaseConfigPath = path.join(root, "SERVER", "firebase.json");
fs.writeFileSync(firebaseConfigPath, JSON.stringify(S.FIREBASE_JSON_SPEC, null, 2) + "\n");

const sidebarPath = path.join(root, "public", "sidebar.js");
if (!fs.existsSync(sidebarPath)) fail("public/sidebar.js is missing - the web root keeps index.html, sidebar.js and 404.html.");
const sidebarText = fs.readFileSync(sidebarPath, "utf8");
const bi = sidebarText.indexOf(BLOCK_BEGIN);
const be = sidebarText.indexOf(BLOCK_END);
if (bi === -1 || be === -1 || be <= bi) {
  fail("the JAMALI_502_BLOCK_BEGIN/END markers are missing from public/sidebar.js - cannot write the 502 core.");
}

const coreText = BLOCK_BEGIN + "\n" + serverText.replace(/\s+$/, "") + "\n" + BLOCK_END;
const newSidebar = sidebarText.slice(0, bi) + coreText + sidebarText.slice(be + BLOCK_END.length);

fs.writeFileSync(sidebarPath, newSidebar);

console.log("JAMALI settings sync - written out of SERVER/server.js (project " + S.DATABASE_PROJECT + "):");
console.log("  SERVER/firebase.json - Firebase CLI deployment configuration");
console.log("  SERVER/api/provider-config.js - generated Z.ai provider settings");
console.log("  public/sidebar.js - the 502 CORE block (" + Buffer.byteLength(coreText) + " bytes)");
console.log("done - commit what changed. Hosting, auth and database settings live in SERVER/server.js content.");
