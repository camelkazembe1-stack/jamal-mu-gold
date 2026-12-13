/**
 * JAMAL server-side Gemini translator.
 *
 * SECURITY:
 * - Never place a Gemini API key in this file or in browser code.
 * - Configure GEMINI_API_KEY as a Firebase Secret or server environment variable.
 * - This module is intended for a Node.js server runtime (Node 18+).
 *
 * Example:
 *   import { translateText } from "./translator.js";
 *   const result = await translateText("Hello", "Swahili");
 */

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

function getApiKey(providedKey) {
  const key = providedKey || process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error(
      "Gemini is not configured. Set GEMINI_API_KEY in the server environment."
    );
  }
  return key;
}

/**
 * Translate text while preserving its meaning, formatting, names and numbers.
 *
 * @param {string} text Text to translate.
 * @param {string} targetLanguage Language to translate into (for example, "Swahili").
 * @param {{sourceLanguage?: string, preserveFormatting?: boolean, apiKey?: string}} options
 * @returns {Promise<string>} Translated text.
 */
export async function translateText(text, targetLanguage, options = {}) {
  if (typeof text !== "string" || !text.trim()) {
    throw new TypeError("Translation text must be a non-empty string.");
  }
  if (typeof targetLanguage !== "string" || !targetLanguage.trim()) {
    throw new TypeError("A target language is required.");
  }

  const source = options.sourceLanguage
    ? `The source language is ${options.sourceLanguage}. `
    : "Automatically identify the source language. ";

  const formatting = options.preserveFormatting === false
    ? ""
    : "Preserve the original line breaks, lists, punctuation and formatting. ";

  const prompt =
    `Translate the text into ${targetLanguage.trim()}. ${source}` +
    `${formatting}Preserve names, dates, numbers, codes and technical terms accurately. ` +
    "Return only the translation, without explanations or quotation marks, unless they are part of the original text.\n\n" +
    text;

  const response = await fetch(GEMINI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": getApiKey(options.apiKey)
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 8192
      }
    })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data?.error?.message || `Gemini API request failed (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  const translated = data?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!translated) {
    throw new Error("Gemini returned an empty translation.");
  }

  return translated;
}

export default { translateText };
