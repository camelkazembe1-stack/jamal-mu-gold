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
async function callGemini(prompt, options = {}, jsonMode = false) {
  const response = await fetch(GEMINI_API_URL, {
    method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":getApiKey(options.apiKey)},
    body:JSON.stringify({
      contents:[{role:"user",parts:[{text:prompt}]}],
      generationConfig:Object.assign({temperature:0.2,maxOutputTokens:8192},jsonMode?{responseMimeType:"application/json"}:{})
    })
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
    const error=new Error(data.error&&data.error.message||"Gemini API request failed ("+response.status+").");
    error.status=response.status;throw error;
  }
  const candidate=data.candidates&&data.candidates[0];
  const output=candidate&&candidate.content&&candidate.content.parts?candidate.content.parts.map((part)=>part.text||"").join("").trim():"";
  if(!output)throw new Error("Gemini returned an empty translation.");
  return output;
}

export async function translateTexts(texts,targetLanguage,options={}) {
  if(!Array.isArray(texts)||!texts.length||texts.length>20)throw new TypeError("Provide between 1 and 20 text items to translate.");
  if(typeof targetLanguage!=="string"||!targetLanguage.trim()||targetLanguage.length>80)throw new TypeError("A valid target language is required.");
  const clean=texts.map((item)=>{
    if(typeof item!=="string"||!item.trim()||item.length>2000)throw new TypeError("Each item must be non-empty and at most 2,000 characters.");
    return item;
  });
  if(clean.reduce((sum,item)=>sum+item.length,0)>8000)throw new RangeError("A translation batch cannot exceed 8,000 characters.");
  const source=options.sourceLanguage?"Source language: "+options.sourceLanguage+".":"Detect the source language of each string independently.";
  const prompt=[
    "You are the user-interface translator for JAMAL Multi-System Management.",
    "Translate every string into "+targetLanguage.trim()+". "+source,
    "Return only a valid JSON array of strings, with exactly "+clean.length+" items in the same order.",
    "Do not add explanations, markdown fences, comments or extra array items.",
    "Preserve names, numbers, dates, currency, punctuation, line breaks and technical meaning.",
    "Keep placeholders, variable tokens, URLs, email addresses, HTML entities and identifiers unchanged.",
    "If a string is already in the target language, return it unchanged.",
    "Strings to translate as JSON:\n"+JSON.stringify(clean)
  ].join("\n");
  const output=await callGemini(prompt,options,true);
  let parsed;
  try{parsed=JSON.parse(output.trim());}catch(error){throw new Error("Gemini returned invalid JSON for the translation batch.");}
  if(parsed&&!Array.isArray(parsed)&&Array.isArray(parsed.translations))parsed=parsed.translations;
  if(!Array.isArray(parsed)||parsed.length!==clean.length||parsed.some((v)=>typeof v!=="string"||!v.trim())){
    throw new Error("Gemini returned an incomplete translation batch.");
  }
  return parsed.map((v)=>v.trim());
}

export async function translateText(text,targetLanguage,options={}) {
  if(typeof text!=="string"||!text.trim())throw new TypeError("Translation text must be a non-empty string.");
  const source=options.sourceLanguage?"The source language is "+options.sourceLanguage+". ":"Automatically identify the source language. ";
  const formatting=options.preserveFormatting===false?"":"Preserve the original line breaks, lists, punctuation and formatting. ";
  const prompt="Translate the text into "+targetLanguage.trim()+". "+source+formatting+
    "Preserve names, dates, numbers, codes and technical terms accurately. Return only the translation.\n\n"+text;
  return callGemini(prompt,options,false);
}

export default { translateText };
