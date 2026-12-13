/* JAMAL Z.ai language translator.
 * Runs inside every page through the shared sidebar module. The selected
 * language is stored in localStorage so it survives navigation and refresh.
 */
(function jamaliZaiTranslator() {
  "use strict";
  if (window.__JAMALI_ZAI_TRANSLATOR__) return;
  window.__JAMALI_ZAI_TRANSLATOR__ = true;

  var KEY = "jamal_lang";
  var API_CONFIG = null;
  var API_CONFIG_PROMISE = null;
  async function translationApi() {
    if (API_CONFIG) return API_CONFIG;
    if (!API_CONFIG_PROMISE) API_CONFIG_PROMISE = fetch("/translation-config.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("Translation endpoint is not configured."); return r.json(); })
      .then(function (c) { if (!c || typeof c.apiBase !== "string" || !c.apiBase) throw new Error("The translation service has not been connected yet."); API_CONFIG = c.apiBase.replace(/\/$/, ""); return API_CONFIG; });
    return API_CONFIG_PROMISE;
  }
  var LANGUAGES = [
    ["en", "English"], ["sw", "Swahili"], ["ar", "Arabic"], ["fr", "French"],
    ["es", "Spanish"], ["pt", "Portuguese"], ["pt-BR", "Portuguese (Brazil)"],
    ["de", "German"], ["it", "Italian"], ["nl", "Dutch"], ["ru", "Russian"],
    ["uk", "Ukrainian"], ["pl", "Polish"], ["tr", "Turkish"], ["hi", "Hindi"],
    ["bn", "Bengali"], ["ur", "Urdu"], ["zh-CN", "Chinese (Simplified)"],
    ["zh-TW", "Chinese (Traditional)"], ["ja", "Japanese"], ["ko", "Korean"],
    ["vi", "Vietnamese"], ["id", "Indonesian"], ["ms", "Malay"],
    ["fil", "Filipino"], ["ha", "Hausa"], ["yo", "Yoruba"], ["zu", "Zulu"],
    ["xh", "Xhosa"], ["af", "Afrikaans"], ["so", "Somali"],
    ["rw", "Kinyarwanda"], ["lg", "Luganda"], ["ny", "Chichewa"]
  ];
  var languageNames = Object.fromEntries(LANGUAGES);
  var originalText = new WeakMap();
  var originalAttrs = new WeakMap();
  var translatedLanguage = new WeakMap();
  var busy = false;
  var queued = false;
  var observer = null;
  var statusNode = null;
  var badge = null;

  function selected() {
    try { return localStorage.getItem(KEY) || "en"; } catch (_) { return "en"; }
  }
  function setStatus(message, error) {
    if (!statusNode) return;
    statusNode.textContent = message;
    statusNode.style.color = error ? "#b91c1c" : "#475569";
  }
  function eligibleText(node) {
    if (!node || node.nodeType !== 3 || !node.nodeValue || !node.nodeValue.trim()) return false;
    var parent = node.parentElement;
    if (!parent) return false;
    if (parent.closest("script,style,noscript,code,pre,textarea,input,select,option,svg,canvas,[contenteditable='true'],[data-no-translate]")) return false;
    if (parent.closest("#jamali-language-dialog")) return false;
    return node.nodeValue.trim().length > 1;
  }
  function textOriginal(node) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    return originalText.get(node);
  }
  function attrNodes() {
    var out = [];
    var elements = document.querySelectorAll("[placeholder],[title],[aria-label]");
    elements.forEach(function (el) {
      if (el.closest("script,style,code,pre,[contenteditable='true'],[data-no-translate],#jamali-language-dialog")) return;
      ["placeholder", "title", "aria-label"].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (!value || value.trim().length < 2) return;
        var map = originalAttrs.get(el);
        if (!map) { map = {}; originalAttrs.set(el, map); }
        if (!(attr in map)) map[attr] = value;
        out.push({ element: el, attr: attr, value: map[attr] });
      });
    });
    return out;
  }
  function getTextTargets() {
    var walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
    var out = [], node;
    while ((node = walker.nextNode())) {
      if (eligibleText(node)) out.push({ node: node, value: textOriginal(node) });
    }
    return out;
  }
  async function translateBatch(values, target) {
    var apiBase = await translationApi();
    var response = await fetch(apiBase + "/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texts: values,
        sourceLanguage: "auto-detect",
        targetLanguage: languageNames[target] || target
      })
    });
    var payload = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(payload.error || "Translation service returned HTTP " + response.status + ".");
    if (!Array.isArray(payload.translations) || payload.translations.length !== values.length) {
      throw new Error("The translation service returned an incomplete result.");
    }
    return payload.translations;
  }
  async function translatePage() {
    if (busy) { queued = true; return; }
    var target = selected();
    if (target === "en") {
      if (observer) observer.disconnect();
      getTextTargets().forEach(function (item) {
        item.node.nodeValue = item.value;
        translatedLanguage.delete(item.node);
      });
      attrNodes().forEach(function (item) { item.element.setAttribute(item.attr, item.value); });
      if (observer) observer.observe(document.body, { childList: true, characterData: true, subtree: true });
      setStatus("Showing original language (English).");
      return;
    }

    busy = true;
    if (observer) observer.disconnect();
    try {
      var textTargets = getTextTargets().filter(function (item) {
        return translatedLanguage.get(item.node) !== target;
      });
      var attrs = attrNodes().filter(function (item) {
        return item.element.getAttribute(item.attr) === item.value ||
          item.element.getAttribute("data-jamali-translated-" + item.attr) !== target;
      });
      var targets = textTargets.map(function (x) { return { kind: "text", ref: x.node, value: x.value }; })
        .concat(attrs.map(function (x) { return { kind: "attr", ref: x, value: x.value }; }));
      var total = targets.length;
      if (!total) { setStatus("Already translated into " + (languageNames[target] || target) + "."); return; }
      setStatus("Translating page… 0/" + total);
      for (var offset = 0; offset < targets.length; offset += 24) {
        var chunk = targets.slice(offset, offset + 24);
        var values = chunk.map(function (x) { return x.value; });
        var translated = await translateBatch(values, target);
        chunk.forEach(function (item, index) {
          var result = String(translated[index] || "").trim();
          if (!result) return;
          if (item.kind === "text") {
            item.ref.nodeValue = result;
            translatedLanguage.set(item.ref, target);
          } else {
            item.ref.element.setAttribute(item.ref.attr, result);
            item.ref.element.setAttribute("data-jamali-translated-" + item.ref.attr, target);
          }
        });
        setStatus("Translating page… " + Math.min(offset + chunk.length, total) + "/" + total);
      }
      setStatus("Page translated into " + (languageNames[target] || target) + ".");
    } catch (error) {
      console.error("JAMAL Z.ai translator:", error);
      setStatus(error.message || "Translation failed. Please try again.", true);
    } finally {
      busy = false;
      if (observer) observer.observe(document.body, { childList: true, characterData: true, subtree: true });
      if (queued) { queued = false; setTimeout(translatePage, 250); }
    }
  }
  function scheduleTranslation() {
    if (selected() === "en") return;
    if (busy) { queued = true; return; }
    clearTimeout(scheduleTranslation.timer);
    scheduleTranslation.timer = setTimeout(translatePage, 450);
  }
  function openPicker() {
    var old = document.getElementById("jamali-language-dialog");
    if (old) old.remove();
    var panel = document.createElement("div");
    panel.id = "jamali-language-dialog";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(15,23,42,.66);display:flex;align-items:center;justify-content:center;padding:18px;font:14px system-ui,sans-serif";
    var card = document.createElement("section");
    card.style.cssText = "width:min(390px,100%);max-height:80vh;overflow:auto;background:#fff;color:#0f172a;border-radius:16px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.3)";
    var title = document.createElement("h2");
    title.textContent = "Choose language";
    title.style.cssText = "margin:0 0 14px;font-size:19px";
    var select = document.createElement("select");
    select.id = "jamali-language-select";
    select.style.cssText = "width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#0f172a;font:inherit";
    LANGUAGES.forEach(function (entry) {
      var option = document.createElement("option");
      option.value = entry[0]; option.textContent = entry[1];
      select.appendChild(option);
    });
    select.value = languageNames[selected()] ? selected() : "en";
    statusNode = document.createElement("p");
    statusNode.setAttribute("aria-live", "polite");
    statusNode.style.cssText = "min-height:20px;margin:12px 0;color:#475569;font-size:12px";
    statusNode.textContent = "Your selection will be used across JAMAL pages.";
    var row = document.createElement("div");
    row.style.cssText = "display:flex;justify-content:flex-end;gap:8px";
    var close = document.createElement("button");
    close.type = "button"; close.textContent = "Close";
    close.style.cssText = "padding:10px 16px;border:0;border-radius:8px;background:#e2e8f0;color:#0f172a;font:inherit;cursor:pointer";
    var apply = document.createElement("button");
    apply.type = "button"; apply.textContent = "Apply language";
    apply.style.cssText = "padding:10px 16px;border:0;border-radius:8px;background:#0f766e;color:#fff;font:inherit;font-weight:700;cursor:pointer";
    close.addEventListener("click", function () { panel.remove(); statusNode = null; });
    apply.addEventListener("click", function () {
      var lang = select.value || "en";
      try { localStorage.setItem(KEY, lang); } catch (_) {}
      window.dispatchEvent(new CustomEvent("JAMALI_LANGUAGE_CHANGED", { detail: { language: lang } }));
      if (badge) badge.textContent = languageNames[lang] || lang;
      apply.disabled = true; apply.textContent = "Applying…";
      translatePage().finally(function () { apply.disabled = false; apply.textContent = "Apply language"; });
    });
    row.appendChild(close); row.appendChild(apply);
    card.appendChild(title); card.appendChild(select); card.appendChild(statusNode); card.appendChild(row);
    panel.appendChild(card);
    panel.addEventListener("click", function (event) { if (event.target === panel) panel.remove(); });
    document.body.appendChild(panel);
  }

  function init() {
    badge = document.getElementById("jamali-language-indicator");
    if (badge) {
      badge.style.cursor = "pointer";
      badge.title = "Click to choose the JAMAL language";
      badge.setAttribute("role", "button");
      badge.setAttribute("tabindex", "0");
      badge.addEventListener("click", openPicker);
      badge.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openPicker(); }
      });
    }
    window.addEventListener("JAMALI_LANGUAGE_CHANGED", scheduleTranslation);
    window.addEventListener("storage", function (event) { if (event && event.key === KEY) scheduleTranslation(); });
    if (window.MutationObserver && document.body) {
      observer = new MutationObserver(function (mutations) {
        if (mutations.some(function (m) { return m.addedNodes && m.addedNodes.length; })) scheduleTranslation();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    if (selected() !== "en") setTimeout(translatePage, 700);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
