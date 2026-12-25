/* Sawari Saathi — lightweight, dependency-free i18n for a static multi-page site.
   Base language = Hinglish (the HTML as written). Other languages are loaded as a
   plain {sourceString: translatedString} map from assets/locales/<code>.json and
   applied by walking text nodes + a few attributes. A MutationObserver re-applies
   translations to dynamically rendered content (the interactive demo on index). */
(function () {
  "use strict";

  var LANGS = [
    { c: "hinglish", n: "Hinglish" },
    { c: "en", n: "English" },
    { c: "hi", n: "हिन्दी" },
    { c: "mr", n: "मराठी" },
    { c: "bn", n: "বাংলা" },
    { c: "te", n: "తెలుగు" },
    { c: "ta", n: "தமிழ்" },
    { c: "kn", n: "ಕನ್ನಡ" },
    { c: "ml", n: "മലയാളം" },
    { c: "gu", n: "ગુજરાતી" },
    { c: "pa", n: "ਪੰਜਾਬੀ" },
    { c: "ur", n: "اردو" },
    { c: "as", n: "অসমীয়া" }
  ];
  var DEFAULT = "hinglish";
  var RTL = { ur: 1 };
  var KEY = "ss_lang";
  var ATTRS = ["alt", "title", "placeholder", "aria-label"];

  var cur = (function () {
    try { return localStorage.getItem(KEY) || DEFAULT; } catch (e) { return DEFAULT; }
  })();
  if (!LANGS.some(function (l) { return l.c === cur; })) cur = DEFAULT;

  var MAP = null;          // sourceString -> translated
  var applying = false;    // guard so our own DOM writes don't retrigger the observer

  function nativeName(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === code) return LANGS[i].n;
    return code;
  }

  function translateText(node) {
    var orig = node.nodeValue;
    if (!orig) return;
    var key = orig.replace(/\s+/g, " ").trim();
    if (!key) return;
    var t = MAP[key];
    if (t !== undefined && t !== key) {
      var lead = orig.match(/^\s*/)[0];
      var trail = orig.match(/\s*$/)[0];
      node.nodeValue = lead + t + trail;
    }
  }

  function walk(root) {
    if (!MAP) return;
    applying = true;
    try {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      var n, list = [];
      while ((n = w.nextNode())) list.push(n);
      for (var i = 0; i < list.length; i++) translateText(list[i]);
      if (root.querySelectorAll) {
        for (var a = 0; a < ATTRS.length; a++) {
          var attr = ATTRS[a];
          var els = root.querySelectorAll("[" + attr + "]");
          for (var j = 0; j < els.length; j++) {
            var v = els[j].getAttribute(attr); if (!v) continue;
            var k = v.replace(/\s+/g, " ").trim(); if (!k) continue;
            var tt = MAP[k];
            if (tt !== undefined && tt !== k) els[j].setAttribute(attr, tt);
          }
        }
      }
    } finally { applying = false; }
  }

  function observe() {
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function (muts) {
      if (applying || !MAP) return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === "characterData") { translateText(m.target); }
        else {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var node = m.addedNodes[j];
            if (node.nodeType === 3) translateText(node);
            else if (node.nodeType === 1) walk(node);
          }
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function applyLang(done) {
    if (cur === DEFAULT) { MAP = null; if (done) done(); return; }
    var url = "assets/locales/" + cur + ".json";
    fetch(url, { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (json) {
        MAP = json || {};
        document.documentElement.setAttribute("lang", cur);
        document.documentElement.setAttribute("dir", RTL[cur] ? "rtl" : "ltr");
        walk(document.body);
        if (done) done();
      })
      .catch(function () { MAP = {}; if (done) done(); });
  }

  function setLang(code) {
    if (code === cur) return;
    try { localStorage.setItem(KEY, code); } catch (e) {}
    location.reload();
  }

  /* --- header dropdown, injected so every page needs only this script --- */
  function buildDropdown() {
    var nav = document.querySelector("header nav");
    if (!nav) return;
    var anchor = nav.querySelector(".black-btn") || nav.querySelector(".menu") || null;
    var host = anchor ? anchor.parentNode : nav;

    var wrap = document.createElement("details");
    wrap.className = "ss-lang";
    wrap.style.cssText = "position:relative;font-weight:700";

    var sum = document.createElement("summary");
    sum.style.cssText = "cursor:pointer;display:inline-flex;align-items:center;gap:7px;padding:9px 12px;border:2px solid #0F0D0C;border-radius:8px;white-space:nowrap;list-style:none";
    sum.setAttribute("aria-label", "Language");
    sum.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#0F0D0C" stroke-width="2" aria-hidden="true" style="flex:none"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"></path></svg><span>' + nativeName(cur) + "</span>";

    var menu = document.createElement("div");
    menu.style.cssText = "position:absolute;right:0;top:52px;z-index:20;max-height:70vh;overflow:auto;width:190px;background:#FFFFFF;border:2px solid #0F0D0C;border-radius:12px;padding:6px 0;box-shadow:0 14px 30px rgba(0,0,0,.18)";
    for (var i = 0; i < LANGS.length; i++) {
      (function (l) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = l.n;
        var on = l.c === cur;
        b.style.cssText = "display:block;width:100%;text-align:left;font:inherit;font-weight:700;font-size:16px;padding:11px 18px;border:0;cursor:pointer;background:" + (on ? "#FF7A1A" : "transparent") + ";color:#0F0D0C";
        b.addEventListener("click", function () { setLang(l.c); });
        menu.appendChild(b);
      })(LANGS[i]);
    }

    wrap.appendChild(sum);
    wrap.appendChild(menu);
    if (anchor) host.insertBefore(wrap, anchor); else host.appendChild(wrap);
  }

  function init() {
    buildDropdown();
    applyLang(function () { observe(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
