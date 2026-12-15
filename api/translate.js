"use strict";

const provider = require("../SERVER/provider-config.js");
const ZAI_URL = provider.baseUrl.replace(/\\/$/, "") + provider.chatCompletionsPath;
const MODEL = provider.model;
const recentRequests = new Map();

function reply(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch (_) { return {}; }
  }
  return {};
}

module.exports = async function translate(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Cache-Control", "no-store");
    return res.end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return reply(res, 405, { error: "Method not allowed." });
  }

  // The secret is stored in Vercel Environment Variables as lowercase "zai".
  // It is read only in this server-side function and is never sent to the browser.
  const apiKey = process.env.zai;
  if (!apiKey) {
    return reply(res, 503, { error: "The Z.ai translation service is not configured. Check the lowercase zai environment variable in Vercel." });
  }

  const ip = String(
    (req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "unknown"
  ).split(",")[0].trim();
  const now = Date.now();
  const hits = (recentRequests.get(ip) || []).filter((time) => time > now - 60000);
  if (hits.length >= 30) {
    return reply(res, 429, { error: "Too many translation requests. Please wait a minute and try again." });
  }
  hits.push(now);
  recentRequests.set(ip, hits);

  const body = readBody(req);
  let bodySize = 0;
  try { bodySize = Buffer.byteLength(JSON.stringify(body), "utf8"); } catch (_) {}
  if (bodySize > 262144) {
    return reply(res, 413, { error: "Request body is too large." });
  }

  const target = typeof body.targetLanguage === "string" ? body.targetLanguage.trim() : "";
  const source = typeof body.sourceLanguage === "string" ? body.sourceLanguage.trim() : "auto-detect";
  const texts = Array.isArray(body.texts)
    ? body.texts
    : (typeof body.text === "string" ? [body.text] : []);

  if (!target || !texts.length || texts.length > 24 ||
      texts.some((value) => typeof value !== "string" || !value.trim())) {
    return reply(res, 400, { error: "Provide targetLanguage and between 1 and 24 non-empty texts." });
  }
  if (texts.reduce((total, value) => total + value.length, 0) > provider.maxInputCharacters) {
    return reply(res, 413, { error: "The combined text is too long to translate in one request." });
  }

  const prompt = "Translate each string faithfully from " + source + " into " + target +
    ". Preserve names, numbers, punctuation, meaning and tone. Return ONLY a valid JSON array of strings, " +
    "with exactly " + texts.length + " items in the same order. Do not add markdown or commentary.\\n\\n" +
    JSON.stringify(texts);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const upstream = await fetch(ZAI_URL, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        messages: [
          { role: "system", content: "You are JAMAL translation engine. Output only the requested JSON array. Never change the number or order of items." },
          { role: "user", content: prompt }
        ]
      }),
      signal: controller.signal
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = result && result.error && result.error.message
        ? result.error.message
        : (result && result.message ? result.message : "The Z.ai translation request failed.");
      return reply(res, upstream.status >= 500 ? 502 : upstream.status, { error: message });
    }

    let content = result && result.choices && result.choices[0] &&
      result.choices[0].message && result.choices[0].message.content;
    if (Array.isArray(content)) content = content.map((part) => part.text || "").join("");
    if (typeof content !== "string" || !content.trim()) {
      return reply(res, 502, { error: "Z.ai returned an empty translation." });
    }

    let translations;
    try {
      const cleaned = content.trim()
        .replace(/^\\x60{3}(?:json)?\\s*/i, "")
        .replace(/\\s*\\x60{3}$/, "");
      translations = JSON.parse(cleaned);
    } catch (_) {
      if (texts.length === 1) translations = [content.trim()];
      else return reply(res, 502, { error: "Z.ai returned an invalid translation batch." });
    }

    if (!Array.isArray(translations) || translations.length !== texts.length ||
        translations.some((value) => typeof value !== "string" || !value.trim())) {
      return reply(res, 502, { error: "Z.ai returned an incomplete translation batch." });
    }
    return reply(res, 200, {
      translations: translations.map((value) => value.trim()),
      translation: translations[0].trim(),
      provider: "zai",
      model: MODEL
    });
  } catch (error) {
    return reply(res, 502, {
      error: error && error.name === "AbortError"
        ? "The translation request timed out. Please try again."
        : "Unable to reach the Z.ai translation service."
    });
  } finally {
    clearTimeout(timer);
  }
};
