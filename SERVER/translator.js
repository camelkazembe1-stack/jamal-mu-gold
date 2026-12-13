"use strict";
const ZAI_URL="https://api.z.ai/api/paas/v4/chat/completions", MODEL="glm-4.6";
const ALLOWED=new Set(["https://jamal-multisystem-managment.web.app","https://jamal-multisystem-managment.firebaseapp.com","http://localhost:5000","http://127.0.0.1:5000"]);
const recentRequests=new Map();
function reply(data,status,origin){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Vary":"Origin"}});}
export default {async fetch(request,env){
 const origin=request.headers.get("Origin")||"",allowed=ALLOWED.has(origin),cors=allowed?origin:"https://jamal-multisystem-managment.web.app";
 if(request.method==="OPTIONS"){if(!allowed)return reply({error:"Origin not allowed."},403,cors);return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":cors,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"}});}
 if(!allowed)return reply({error:"Origin not allowed."},403,cors);
 if(request.method!=="POST")return reply({error:"Method not allowed."},405,cors);
 if(!env.ZAI_API_KEY)return reply({error:"The Z.ai translation service is not configured yet."},503,cors);
 const ip=request.headers.get("CF-Connecting-IP")||"unknown",now=Date.now(),hits=(recentRequests.get(ip)||[]).filter(t=>t>now-60000);
 if(hits.length>=30)return reply({error:"Too many translation requests. Please wait a minute and try again."},429,cors);
 hits.push(now);recentRequests.set(ip,hits);
 let body;try{const raw=await request.text();if(raw.length>262144)return reply({error:"Request body is too large."},413,cors);body=JSON.parse(raw||"{}");}catch(_){return reply({error:"Request body must be valid JSON."},400,cors);}
 const target=typeof body.targetLanguage==="string"?body.targetLanguage.trim():"",source=typeof body.sourceLanguage==="string"?body.sourceLanguage.trim():"auto-detect",texts=Array.isArray(body.texts)?body.texts:(typeof body.text==="string"?[body.text]:[]);
 if(!target||!texts.length||texts.length>24||texts.some(x=>typeof x!=="string"||!x.trim()))return reply({error:"Provide targetLanguage and between 1 and 24 non-empty texts."},400,cors);
 if(texts.reduce((n,x)=>n+x.length,0)>20000)return reply({error:"The combined text is too long to translate in one request."},413,cors);
 const prompt="Translate each string faithfully from "+source+" into "+target+". Preserve names, numbers, punctuation, meaning and tone. Return ONLY a valid JSON array of strings, with exactly "+texts.length+" items in the same order. Do not add markdown or commentary.\n\n"+JSON.stringify(texts);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
 try{
  const upstream=await fetch(ZAI_URL,{method:"POST",headers:{"Authorization":"Bearer "+env.ZAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:MODEL,temperature:0.2,messages:[{role:"system",content:"You are JAMAL translation engine. Output only the requested JSON array. Never change the number or order of items."},{role:"user",content:prompt}]}),signal:controller.signal});
  const result=await upstream.json().catch(()=>({}));if(!upstream.ok)return reply({error:result?.error?.message||result?.message||"The Z.ai translation request failed."},upstream.status>=500?502:upstream.status,cors);
  let content=result?.choices?.[0]?.message?.content;if(Array.isArray(content))content=content.map(p=>p.text||"").join("");if(typeof content!=="string"||!content.trim())return reply({error:"Z.ai returned an empty translation."},502,cors);
  let translations;try{const cleaned=content.trim().replace(/^\x60{3}(?:json)?\s*/i,"").replace(/\s*\x60{3}$/i,"");translations=JSON.parse(cleaned);}catch(_){if(texts.length===1)translations=[content.trim()];else return reply({error:"Z.ai returned an invalid translation batch."},502,cors);}
  if(!Array.isArray(translations)||translations.length!==texts.length||translations.some(x=>typeof x!=="string"||!x.trim()))return reply({error:"Z.ai returned an incomplete translation batch."},502,cors);
  return reply({translations:translations.map(x=>x.trim()),translation:translations[0].trim(),provider:"zai",model:MODEL},200,cors);
 }catch(error){return reply({error:error.name==="AbortError"?"The translation request timed out. Please try again.":"Unable to reach the Z.ai translation service."},502,cors);}finally{clearTimeout(timer);}
}};
