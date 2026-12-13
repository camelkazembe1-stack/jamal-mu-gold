import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { defineSecret } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import { translateText } from "./translator.js";

if (getApps().length === 0) {
  initializeApp();
}

const geminiApiKey = defineSecret("GEMINI_API_KEY");

export const translate = onRequest(
  {
    region: "europe-west1",
    cors: [
      "https://jamal-multisystem-managment.web.app",
      "https://jamal-multisystem-managment.firebaseapp.com",
      "http://localhost:5000",
      "http://127.0.0.1:5000"
    ],
    secrets: [geminiApiKey],
    timeoutSeconds: 60,
    memory: "256MiB",
    maxInstances: 5
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.set("Allow", "POST");
      res.status(405).json({ error: "Method not allowed." });
      return;
    }

    try {
      const authorization = String(req.get("authorization") || "");
      const match = authorization.match(/^Bearer\\s+(.+)$/i);
      if (!match) {
        res.status(401).json({ error: "Sign in is required to use translation." });
        return;
      }

      await getAuth().verifyIdToken(match[1]);

      const body = req.body && typeof req.body === "object" ? req.body : {};
      const text = typeof body.text === "string" ? body.text : "";
      const targetLanguage =
        typeof body.targetLanguage === "string" ? body.targetLanguage : "";
      const sourceLanguage =
        typeof body.sourceLanguage === "string" ? body.sourceLanguage : undefined;

      if (!text.trim()) {
        res.status(400).json({ error: "Enter text to translate." });
        return;
      }
      if (text.length > 20000) {
        res.status(413).json({ error: "Text is too long. Maximum length is 20,000 characters." });
        return;
      }
      if (!targetLanguage.trim() || targetLanguage.length > 80) {
        res.status(400).json({ error: "Choose a valid target language." });
        return;
      }

      const translation = await translateText(text, targetLanguage, {
        sourceLanguage,
        preserveFormatting: body.preserveFormatting !== false,
        apiKey: geminiApiKey.value()
      });

      res.status(200).json({ translation });
    } catch (error) {
      const status = Number(error?.status);
      if (
        error?.code === "auth/id-token-expired" ||
        error?.code === "auth/argument-error" ||
        error?.code === "auth/invalid-id-token"
      ) {
        res.status(401).json({ error: "Your sign-in session has expired. Please sign in again." });
        return;
      }
      if (status === 429) {
        res.status(429).json({ error: "Translation is temporarily busy. Please try again shortly." });
        return;
      }
      console.error("JAMAL translation request failed:", error);
      res.status(500).json({ error: "Translation failed. Please try again." });
    }
  }
);
