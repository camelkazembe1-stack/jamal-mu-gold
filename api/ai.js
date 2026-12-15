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

module.exports = async function aiChat(req, res) {
  if (req.method === "OPTIONS") { res.statusCode = 204; res.setHeader("Cache-Control", "no-store"); return res.end(); }
  if (req.method !== "POST") { res.setHeader("Allow", "POST, OPTIONS"); return reply(res, 405, { error: "Method not allowed." }); }

  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) return reply(res, 503, { error: "JAMAL AI is not configured. Add the lowercase gemin environment variable in Vercel." });

  const ip = String((req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "unknown").split(",")[0].trim();
  const now = Date.now();
  const hits = (recentRequests.get(ip) || []).filter((time) => time > now - 60000);
  if (hits.length >= 20) return reply(res, 429, { error: "Too many AI requests. Please wait a minute and try again." });
  hits.push(now); recentRequests.set(ip, hits);

  const body = readBody(req);
  let bodySize = 0;
  try { bodySize = Buffer.byteLength(JSON.stringify(body), "utf8"); } catch (_) {}
  if (bodySize > 30000) return reply(res, 413, { error: "Your message is too large." });
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return reply(res, 400, { error: "Type a message before sending it to JAMAL AI." });
  if (message.length > provider.maxInputCharacters) return reply(res, 413, { error: "Your message is too long. Please shorten it and try again." });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 55000);
  try {
    const upstream = await fetch(MODEL_URL, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are JAMAL AI, the assistant inside the JAMAL Multi-System Management application. Be accurate, helpful, clear and concise. Help users understand management systems, business operations, computer tools, reports and general questions. Never claim to have accessed the user's live JAMAL database, files, or the internet unless the request actually provides that capability. If information is missing, say what you need." }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 4096 }
      }),
      signal: controller.signal
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const msg = result && result.error && result.error.message ? result.error.message : "The Gemini request failed.";
      return reply(res, upstream.status >= 500 ? 502 : upstream.status, { error: msg });
    }
    const parts = result && result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts;
    const content = Array.isArray(parts) ? parts.map((part) => part.text || "").join("") : "";
    if (!content.trim()) return reply(res, 502, { error: "JAMAL AI returned an empty response." });
    return reply(res, 200, { reply: content.trim(), provider: "gemini", model: provider.model });
  } catch (error) {
    return reply(res, 502, { error: error && error.name === "AbortError" ? "JAMAL AI took too long to respond. Please try again." : "Unable to reach the Gemini service. Please try again." });
  } finally { clearTimeout(timer); }
};
