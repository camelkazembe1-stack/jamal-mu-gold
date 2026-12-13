import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { defineSecret } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import { translateText, translateTexts } from "./translator.js";

if(getApps().length===0)initializeApp();
const geminiApiKey=defineSecret("GEMINI_API_KEY");
const ALLOWED_ORIGINS=[
  "https://jamal-multisystem-managment.web.app",
  "https://jamal-multisystem-managment.firebaseapp.com",
  "http://localhost:5000",
  "http://127.0.0.1:5000"
];
const RATE_WINDOW_MS=60000,RATE_LIMIT=60,requestBuckets=new Map();

function checkRateLimit(req,res){
  const forwarded=String(req.get("x-forwarded-for")||"");
  const ip=String(req.ip||forwarded.split(",")[0]||"unknown").trim();
  const now=Date.now();let bucket=requestBuckets.get(ip);
  if(!bucket||now-bucket.startedAt>=RATE_WINDOW_MS){bucket={startedAt:now,count:0};requestBuckets.set(ip,bucket);}
  bucket.count++;
  if(requestBuckets.size>5000){
    for(const entry of requestBuckets.entries())if(now-entry[1].startedAt>=RATE_WINDOW_MS)requestBuckets.delete(entry[0]);
  }
  if(bucket.count>RATE_LIMIT){
    res.set("Retry-After",String(Math.max(1,Math.ceil((RATE_WINDOW_MS-(now-bucket.startedAt))/1000))));
    res.status(429).json({error:"Gemini translation is temporarily rate-limited. Please try again shortly."});
    return false;
  }
  return true;
}

export const translate=onRequest({
  region:"europe-west1",cors:ALLOWED_ORIGINS,secrets:[geminiApiKey],
  timeoutSeconds:60,memory:"256MiB",maxInstances:5
},async(req,res)=>{
  if(req.method!=="POST"){res.set("Allow","POST");res.status(405).json({error:"Method not allowed."});return;}
  const origin=String(req.get("origin")||"");
  if(!ALLOWED_ORIGINS.includes(origin)){res.status(403).json({error:"This origin is not allowed to use JAMAL translation."});return;}
  if(!checkRateLimit(req,res))return;
  try{
    // JAMAL works without sign-in. Verify a Firebase ID token only if supplied.
    const authorization=String(req.get("authorization")||"");
    if(authorization){
      const match=authorization.match(/^Bearer\s+(.+)$/i);
      if(!match){res.status(401).json({error:"The sign-in token is invalid."});return;}
      await getAuth().verifyIdToken(match[1]);
    }
    const body=req.body&&typeof req.body==="object"?req.body:{};
    const target=typeof body.targetLanguage==="string"?body.targetLanguage.trim():"";
    const source=typeof body.sourceLanguage==="string"&&body.sourceLanguage.trim()?body.sourceLanguage.trim():undefined;
    if(!target||target.length>80||!/^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/.test(target)){
      res.status(400).json({error:"Choose a valid target language."});return;
    }
    if(source&&source.length>80){res.status(400).json({error:"Choose a valid source language."});return;}
    const options={sourceLanguage:source,preserveFormatting:body.preserveFormatting!==false,apiKey:geminiApiKey.value()};
    if(Array.isArray(body.texts)){
      const texts=body.texts;
      if(!texts.length||texts.length>20||texts.some((v)=>typeof v!=="string"||!v.trim()||v.length>2000)){
        res.status(400).json({error:"Send 1 to 20 non-empty text items, each no longer than 2,000 characters."});return;
      }
      if(texts.reduce((sum,v)=>sum+v.length,0)>8000){res.status(413).json({error:"A translation batch cannot exceed 8,000 characters."});return;}
      res.status(200).json({translations:await translateTexts(texts,target,options)});return;
    }
    const text=typeof body.text==="string"?body.text:"";
    if(!text.trim()){res.status(400).json({error:"Enter text to translate."});return;}
    if(text.length>20000){res.status(413).json({error:"Text is too long. Maximum length is 20,000 characters."});return;}
    res.status(200).json({translation:await translateText(text,target,options)});
  }catch(error){
    const status=Number(error&&error.status),code=error&&error.code;
    if(code==="auth/id-token-expired"||code==="auth/argument-error"||code==="auth/invalid-id-token"){
      res.status(401).json({error:"Your sign-in session has expired. Please sign in again."});return;
    }
    if(status===429){res.status(429).json({error:"Gemini translation is temporarily busy. Please try again shortly."});return;}
    console.error("JAMAL Gemini translation request failed:",error);
    res.status(500).json({error:"Gemini translation failed. Please try again."});
  }
});
