"use strict";

const { onRequest } = require("firebase-functions/v2/https");
const provider = require("./provider-config");

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 256 * 1024) {
        reject(new Error("Request body is too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (_) { reject(new Error("Request body must be valid JSON.")); }
    });
    req.on("error", reject);
  });
}

async function zaiTranslationHandler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) {
    return sendJson(res, 503, {
      error: "Z.ai is not configured. Set the private ZAI_API_KEY environment variable on the server."
    });
  }

  let body;
  try { body = await readBody(req); }
  catch (error) { return sendJson(res, 400, { error: error.message || "Invalid request body." }); }

  const targetLanguage = typeof body.targetLanguage === "string" ? body.targetLanguage.trim() : "";
  const sourceLanguage = typeof body.sourceLanguage === "string" ? body.sourceLanguage.trim() : "auto-detect";
  const texts = Array.isArray(body.texts)
    ? body.texts
    : (typeof body.text === "string" ? [body.text] : []);

  if (!targetLanguage || !texts.length || texts.length > 24 ||
      texts.some(value => typeof value !== "string" || !value.trim())) {
    return sendJson(res, 400, { error: "Provide targetLanguage and between 1 and 24 non-empty texts." });
  }
  const totalCharacters = texts.reduce((sum, value) => sum + value.length, 0);
  if (totalCharacters > provider.maxInputCharacters) {
    return sendJson(res, 413, { error: "The combined text is too long to translate in one request." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const prompt = "Translate each string faithfully from " + sourceLanguage + " into " + targetLanguage +
      ". Preserve names, numbers, punctuation, meaning and tone. Return ONLY a valid JSON array of strings, " +
      "with exactly " + texts.length + " items in the same order. Do not add markdown or commentary.\n\n" +
      JSON.stringify(texts);
    const response = await fetch(provider.baseUrl + provider.chatCompletionsPath, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.2,
        messages: [
          { role: "system", content: "You are JAMAL's translation engine. Output only the requested JSON array. Never change the number or order of items." },
          { role: "user", content: prompt }
        ]
      }),
      signal: controller.signal
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = result?.error?.message || result?.message || "The Z.ai translation request failed.";
      return sendJson(res, response.status >= 500 ? 502 : response.status, { error: message });
    }
    let content = result?.choices?.[0]?.message?.content;
    if (Array.isArray(content)) content = content.map(part => part.text || "").join("");
    if (typeof content !== "string" || !content.trim()) {
      return sendJson(res, 502, { error: "Z.ai returned an empty translation." });
    }
    let translations;
    try {
      const cleaned = content.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/i, "");
      translations = JSON.parse(cleaned);
    } catch (_) {
      if (texts.length === 1) translations = [content.trim()];
      else return sendJson(res, 502, { error: "Z.ai returned an invalid translation batch." });
    }
    if (!Array.isArray(translations) || translations.length !== texts.length ||
        translations.some(value => typeof value !== "string" || !value.trim())) {
      return sendJson(res, 502, { error: "Z.ai returned an incomplete translation batch." });
    }
    return sendJson(res, 200, {
      translations: translations.map(value => value.trim()),
      translation: translations[0].trim(),
      provider: provider.provider,
      model: provider.model
    });
  } catch (error) {
    const message = error.name === "AbortError"
      ? "The translation request timed out. Please try again."
      : "Unable to reach the Z.ai translation service.";
    return sendJson(res, 502, { error: message });
  } finally {
    clearTimeout(timeout);
  }
}

exports.translate = onRequest(
  { region: "us-central1", secrets: ["ZAI_API_KEY"] },
  zaiTranslationHandler
);
