/* JAMAL Z.ai system-wide language translator.
 * Every page loads this shared script. It translates visible page content,
 * controls and dynamically rendered modules while preserving source text.
 * The selected language is shared through localStorage across navigation.
 */
(function jamaliZaiTranslator() {
  "use strict";
  if (window.__JAMALI_ZAI_TRANSLATOR__) return;
  window.__JAMALI_ZAI_TRANSLATOR__ = true;

  var KEY = "jamal_lang";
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
  var lastText = new WeakMap();
  var originalAttrs = new WeakMap();
  var lastAttrs = new WeakMap();
  var busy = false;
  var queued = false;
  var observer = null;
  var statusNode = null;
  var badge = null;
  var originalTitle = document.title;
  var lastTitle = null;

  function selected() {
    try {
      var code = localStorage.getItem(KEY) || "en";
      return languageNames[code] ? code : "en";
    } catch (_) { return "en"; }
  }

  function setDocumentLanguage(code) {
    if (document.documentElement) {
      document.documentElement.lang = code;
      document.documentElement.dir = (code === "ar" || code === "ur") ? "rtl" : "ltr";
    }
  }

  function setStatus(message, error) {
    if (!statusNode || !statusNode.isConnected) return;
    statusNode.textContent = message;
    statusNode.style.color = error ? "#b91c1c" : "#475569";
  }

  function ignored(element) {
    return !element || !!element.closest(
      "script,style,noscript,template,code,pre,svg,canvas,textarea," +
      "[contenteditable='true'],[data-no-translate],#jamali-language-dialog"
    );
  }

  function eligibleText(node) {
    if (!node || node.nodeType !== 3 || !node.nodeValue || !node.nodeValue.trim()) return false;
    if (ignored(node.parentElement)) return false;
    return node.nodeValue.trim().length > 1;
  }

  function sourceText(node) {
    var current = node.nodeValue;
    if (!originalText.has(node)) {
      originalText.set(node, current);
      return current;
    }
    var previousTranslation = lastText.get(node);
    if (previousTranslation !== undefined && current !== previousTranslation) {
      originalText.set(node, current);
      lastText.delete(node);
    } else if (previousTranslation === undefined && current !== originalText.get(node)) {
      originalText.set(node, current);
    }
    return originalText.get(node);
  }

  function collectTextTargets() {
    var walker = document.createTreeWalker(
      document.body || document.documentElement,
      NodeFilter.SHOW_TEXT
    );
    var out = [], node;
    while ((node = walker.nextNode())) {
      if (eligibleText(node)) out.push({ kind: "text", ref: node, value: sourceText(node) });
    }
    return out;
  }

  function collectAttributeTargets() {
    var out = [];
    var elements = document.querySelectorAll("[placeholder],[title],[aria-label],[alt],button,input[type='button'],input[type='submit'],input[type='reset']");
    elements.forEach(function (element) {
      if (ignored(element)) return;
      var attrs = ["placeholder", "title", "aria-label", "alt"];
      if (element.matches("button,input[type='button'],input[type='submit'],input[type='reset']")) attrs.push("value");
      attrs.forEach(function (attr) {
        var current = element.getAttribute(attr);
        if (!current || current.trim().length < 2) return;
        var originals = originalAttrs.get(element);
        var lasts = lastAttrs.get(element);
        if (!originals) { originals = {}; originalAttrs.set(element, originals); }
        if (!lasts) { lasts = {}; lastAttrs.set(element, lasts); }
        if (!(attr in originals)) originals[attr] = current;
        else if (lasts[attr] !== undefined && current !== lasts[attr]) {
          originals[attr] = current;
          delete lasts[attr];
        } else if (lasts[attr] === undefined && current !== originals[attr]) {
          originals[attr] = current;
        }
        out.push({
          kind: "attr",
          ref: element,
          attr: attr,
          value: originals[attr]
        });
      });
    });
    return out;
  }

  async function translateBatch(values, target) {
    var response = await fetch("/api/translate", {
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

  function restoreEnglish() {
    collectTextTargets().forEach(function (item) {
      var last = lastText.get(item.ref);
      if (last !== undefined && item.ref.nodeValue === last) item.ref.nodeValue = item.value;
      lastText.delete(item.ref);
    });
    collectAttributeTargets().forEach(function (item) {
      var lasts = lastAttrs.get(item.ref) || {};
      var last = lasts[item.attr];
      if (last !== undefined && item.ref.getAttribute(item.attr) === last) {
        item.ref.setAttribute(item.attr, item.value);
      }
      delete lasts[item.attr];
    });
    if (lastTitle !== null && document.title === lastTitle) document.title = originalTitle;
    lastTitle = null;
    setDocumentLanguage("en");
  }

  async function translatePage() {
    if (busy) { queued = true; return; }
    var target = selected();
    setDocumentLanguage(target);
    if (target === "en") {
      if (observer) observer.disconnect();
      restoreEnglish();
      if (observer && document.body) observer.observe(document.body, {
        childList: true, characterData: true, subtree: true,
        attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt", "value"]
      });
      setStatus("Showing original language (English).");
      return;
    }

    busy = true;
    if (observer) observer.disconnect();
    try {
      var targets = collectTextTargets().concat(collectAttributeTargets());
      if (document.title && document.title.trim().length > 1) {
        if (lastTitle !== null && document.title !== lastTitle) originalTitle = document.title;
        targets.push({ kind: "title", value: originalTitle });
      }
      if (!targets.length) {
        setStatus("No page text found to translate.");
        return;
      }

      setStatus("Translating the system into " + (languageNames[target] || target) + "…");
      for (var offset = 0; offset < targets.length; offset += 48) {
        if (selected() !== target) { queued = true; break; }
        var chunk = targets.slice(offset, offset + 24);
        var translated = await translateBatch(chunk.map(function (item) { return item.value; }), target);
        chunk.forEach(function (item, index) {
          var result = String(translated[index] == null ? "" : translated[index]).trim();
          if (!result) return;
          if (item.kind === "text") {
            item.ref.nodeValue = result;
            lastText.set(item.ref, result);
          } else if (item.kind === "attr") {
            item.ref.setAttribute(item.attr, result);
            var lasts = lastAttrs.get(item.ref) || {};
            lasts[item.attr] = result;
            lastAttrs.set(item.ref, lasts);
          } else if (item.kind === "title") {
            document.title = result;
            lastTitle = result;
          }
        });
        setStatus("Translating system… " + Math.min(offset + chunk.length, targets.length) + "/" + targets.length);
      }
      if (!queued) setStatus("JAMAL is now displaying " + (languageNames[target] || target) + ".");
    } catch (error) {
      console.error("JAMAL Z.ai translator:", error);
      setStatus(error.message || "Translation failed. Please try again.", true);
    } finally {
      busy = false;
      if (observer && document.body) observer.observe(document.body, {
        childList: true, characterData: true, subtree: true,
        attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt", "value"]
      });
      if (queued) {
        queued = false;
        setTimeout(translatePage, 180);
      }
    }
  }

  function scheduleTranslation() {
    if (busy) { queued = true; return; }
    clearTimeout(scheduleTranslation.timer);
    scheduleTranslation.timer = setTimeout(translatePage, 300);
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
      option.value = entry[0];
      option.textContent = entry[1];
      select.appendChild(option);
    });
    select.value = selected();
    statusNode = document.createElement("p");
    statusNode.setAttribute("aria-live", "polite");
    statusNode.style.cssText = "min-height:20px;margin:12px 0;color:#475569;font-size:12px";
    statusNode.textContent = "Your language choice applies across all JAMAL modules and pages.";
    var row = document.createElement("div");
    row.style.cssText = "display:flex;justify-content:flex-end;gap:8px";
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.style.cssText = "padding:10px 16px;border:0;border-radius:8px;background:#e2e8f0;color:#0f172a;font:inherit;cursor:pointer";
    var apply = document.createElement("button");
    apply.type = "button";
    apply.textContent = "Apply language";
    apply.style.cssText = "padding:10px 16px;border:0;border-radius:8px;background:#0f766e;color:#fff;font:inherit;font-weight:700;cursor:pointer";
    close.addEventListener("click", function () { panel.remove(); statusNode = null; });
    apply.addEventListener("click", function () {
      var lang = select.value || "en";
      try { localStorage.setItem(KEY, lang); } catch (_) {}
      if (badge) badge.textContent = languageNames[lang] || lang;
      apply.disabled = true;
      apply.textContent = "Applying…";
      translatePage().finally(function () {
        apply.disabled = false;
        apply.textContent = "Apply language";
      });
    });
    row.appendChild(close);
    row.appendChild(apply);
    card.appendChild(title);
    card.appendChild(select);
    card.appendChild(statusNode);
    card.appendChild(row);
    panel.appendChild(card);
    panel.addEventListener("click", function (event) {
      if (event.target === panel) { panel.remove(); statusNode = null; }
    });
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
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPicker();
        }
      });
    }
    window.addEventListener("storage", function (event) {
      if (event && event.key === KEY) scheduleTranslation();
    });
    if (window.MutationObserver && document.body) {
      observer = new MutationObserver(function (mutations) {
        if (mutations.some(function (mutation) {
          return mutation.type === "childList" || mutation.type === "characterData" || mutation.type === "attributes";
        })) scheduleTranslation();
      });
      observer.observe(document.body, {
        childList: true, characterData: true, subtree: true,
        attributes: true, attributeFilter: ["placeholder", "title", "aria-label", "alt", "value"]
      });
    }
    setDocumentLanguage(selected());
    if (selected() !== "en") setTimeout(translatePage, 350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
