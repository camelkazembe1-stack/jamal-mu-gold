"use strict";

const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

const ZAI_API_KEY = defineSecret("ZAI_API_KEY");
const ZAI_URL = "https://api.z.ai/api/paas/v4/chat/completions";
const MODEL = "glm-4.6";
const ALLOWED_ORIGINS = new Set([
  "https://jamal-multisystem-managment.web.app",
  "https://jamal-multisystem-managment.firebaseapp.com",
  "http://localhost:5000",
  "http://127.0.0.1:5000"
]);
const recentRequests = new Map();

function send(res, status, payload) {
  return res.status(status).set("Cache-Control", "no-store").json(payload);
}

exports.translate = onRequest(
  {
    region: "us-central1",
    timeoutSeconds: 60,
    memory: "256MiB",
    maxInstances: 5,
    secrets: [ZAI_API_KEY]
  },
  async (req, res) => {
    const origin = req.get("origin") || "";
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return send(res, 403, { error: "Origin not allowed." });
    }
    if (origin) {
      res.set("Access-Control-Allow-Origin", origin);
      res.set("Vary", "Origin");
    }
    res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") return res.status(204).send("");
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed." });

    const apiKey = ZAI_API_KEY.value();
    if (!apiKey) return send(res, 503, { error: "The Z.ai translation service is not configured yet." });

    const ip = String(req.ip || req.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const now = Date.now();
    const hits = (recentRequests.get(ip) || []).filter((time) => time > now - 60000);
    if (hits.length >= 30) {
      return send(res, 429, { error: "Too many translation requests. Please wait a minute and try again." });
    }
    hits.push(now);
    recentRequests.set(ip, hits);

    const body = req.body && typeof req.body === "object" ? req.body : {};
    let bodySize = 0;
    try { bodySize = Buffer.byteLength(JSON.stringify(body), "utf8"); } catch (_) {}
    if (bodySize > 262144) return send(res, 413, { error: "Request body is too large." });

    const target = typeof body.targetLanguage === "string" ? body.targetLanguage.trim() : "";
    const source = typeof body.sourceLanguage === "string" ? body.sourceLanguage.trim() : "auto-detect";
    const texts = Array.isArray(body.texts)
      ? body.texts
      : (typeof body.text === "string" ? [body.text] : []);

    if (!target || !texts.length || texts.length > 24 ||
        texts.some((value) => typeof value !== "string" || !value.trim())) {
      return send(res, 400, { error: "Provide targetLanguage and between 1 and 24 non-empty texts." });
    }
    if (texts.reduce((total, value) => total + value.length, 0) > 20000) {
      return send(res, 413, { error: "The combined text is too long to translate in one request." });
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
        return send(res, upstream.status >= 500 ? 502 : upstream.status, { error: message });
      }

      let content = result && result.choices && result.choices[0] &&
        result.choices[0].message && result.choices[0].message.content;
      if (Array.isArray(content)) content = content.map((part) => part.text || "").join("");
      if (typeof content !== "string" || !content.trim()) {
        return send(res, 502, { error: "Z.ai returned an empty translation." });
      }

      let translations;
      try {
        const cleaned = content.trim()
          .replace(/^\`\`\`(?:json)?\\s*/i, "")
          .replace(/\\s*\`\`\`$/i, "");
        translations = JSON.parse(cleaned);
      } catch (_) {
        if (texts.length === 1) translations = [content.trim()];
        else return send(res, 502, { error: "Z.ai returned an invalid translation batch." });
      }

      if (!Array.isArray(translations) || translations.length !== texts.length ||
          translations.some((value) => typeof value !== "string" || !value.trim())) {
        return send(res, 502, { error: "Z.ai returned an incomplete translation batch." });
      }
      return send(res, 200, {
        translations: translations.map((value) => value.trim()),
        translation: translations[0].trim(),
        provider: "zai",
        model: MODEL
      });
    } catch (error) {
      return send(res, 502, {
        error: error && error.name === "AbortError"
          ? "The translation request timed out. Please try again."
          : "Unable to reach the Z.ai translation service."
      });
    } finally {
      clearTimeout(timer);
    }
  }
);
