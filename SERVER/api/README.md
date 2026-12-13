# JAMAL Z.ai API

The translation handler is implemented in `SERVER/api/zai.js` and exposed as
`/api/translate` by the root `api/translate.js` serverless entry point.

## Private credential

Set the following environment variable in the server deployment environment:

```text
ZAI_API_KEY=<your-private-Z.ai-API-key>
```

Do not put the key value in `SERVER/server.js`, Git, browser JavaScript, or any
public configuration. `SERVER/server.js` is the central source of truth for
the provider name, API endpoint, model, environment-variable name and limits.
Run `node SERVER/sync.js` after changing those settings to regenerate
`SERVER/api/provider-config.js`.

## Request

```http
POST /api/translate
Content-Type: application/json
```

```json
{
  "text": "Hello",
  "sourceLanguage": "English",
  "targetLanguage": "Swahili"
}
```

Successful response:

```json
{
  "translation": "Habari",
  "provider": "zai",
  "model": "glm-4.6"
}
```

The endpoint accepts either one `text` value or a `texts` array (up to 24 strings per request) and returns `translations` in the same order. JAMAL batches page text to reduce API calls.

The endpoint requires a Node.js 18+ server runtime with native `fetch`. The current Firebase Hosting workflow deploys static Hosting only; Firebase Hosting does not execute this serverless route. The repository's Vercel configuration serves the `public` folder and deploys `/api/translate`. To enable live translation, deploy this repository to Vercel and set `ZAI_API_KEY` in the Vercel project environment.
