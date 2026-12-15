"use strict";

const provider = require("../SERVER/provider-config.js");
const MODEL_URL = provider.baseUrl.replace(/\/$/, "") + "/" + encodeURIComponent(provider.model) + ":generateContent";
const recentRequests = new Map();

function reply(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}
function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch (_) { return {}; } }
  return {};
}
module.exports = async function translate(req, res) {
  if (req.method === "OPTIONS") { res.statusCode = 204; res.setHeader("Cache-Control", "no-store"); return res.end(); }
  if (req.method !== "POST") { res.setHeader("Allow", "POST, OPTIONS"); return reply(res, 405, { error: "Method not allowed." }); }
  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) return reply(res, 503, { error: "The translation service is not configured. Check the lowercase gemin environment variable in Vercel." });

  const ip = String((req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "unknown").split(",")[0].trim();
  const now = Date.now();
  const hits = (recentRequests.get(ip) || []).filter((time) => time > now - 60000);
  if (hits.length >= 30) return reply(res, 429, { error: "Too many translation requests. Please wait a minute and try again." });
  hits.push(now); recentRequests.set(ip, hits);

  const body = readBody(req);
  let bodySize = 0;
  try { bodySize = Buffer.byteLength(JSON.stringify(body), "utf8"); } catch (_) {}
  if (bodySize > 262144) return reply(res, 413, { error: "Request body is too large." });
  const target = typeof body.targetLanguage === "string" ? body.targetLanguage.trim() : "";
  const source = typeof body.sourceLanguage === "string" ? body.sourceLanguage.trim() : "auto-detect";
  const texts = Array.isArray(body.texts) ? body.texts : (typeof body.text === "string" ? [body.text] : []);
  if (!target || !texts.length || texts.length > 48 || texts.some((v) => typeof v !== "string" || !v.trim())) return reply(res, 400, { error: "Provide targetLanguage and between 1 and 48 non-empty texts." });
  if (texts.reduce((total, value) => total + value.length, 0) > provider.maxInputCharacters) return reply(res, 413, { error: "The combined text is too long to translate in one request." });

  const prompt = "Translate each string faithfully from " + source + " into " + target + ". Preserve names, numbers, punctuation, meaning and tone. Return ONLY a valid JSON array of strings, with exactly " + texts.length + " items in the same order. Do not add markdown or commentary.\n\n" + JSON.stringify(texts);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const upstream = await fetch(MODEL_URL, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are JAMAL translation engine. Output only the requested JSON array. Never change the number or order of items." }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 8192 }
      }),
      signal: controller.signal
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const msg = result && result.error && result.error.message ? result.error.message : "The Gemini translation request failed.";
      return reply(res, upstream.status >= 500 ? 502 : upstream.status, { error: msg });
    }
    const parts = result && result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts;
    const content = Array.isArray(parts) ? parts.map((part) => part.text || "").join("") : "";
    if (!content.trim()) return reply(res, 502, { error: "Gemini returned an empty translation." });
    let translations;
    try { translations = JSON.parse(content.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/, "")); }
    catch (_) { if (texts.length === 1) translations = [content.trim()]; else return reply(res, 502, { error: "Gemini returned an invalid translation batch." }); }
    if (!Array.isArray(translations) || translations.length !== texts.length || translations.some((v) => typeof v !== "string" || !v.trim())) return reply(res, 502, { error: "Gemini returned an incomplete translation batch." });
    return reply(res, 200, { translations: translations.map((v) => v.trim()), translation: translations[0].trim(), provider: "gemini", model: provider.model });
  } catch (error) {
    return reply(res, 502, { error: error && error.name === "AbortError" ? "The translation request timed out. Please try again." : "Unable to reach the Gemini service." });
  } finally { clearTimeout(timer); }
};
