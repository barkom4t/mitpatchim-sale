/* מתפתחים ביחד · first-party analytics for the sale page.
   Sends anonymous events to our own collector (MB_CONFIG.analytics.endpoint), which feeds the
   internal admin portal. Privacy by design:
   - no cookies; a random session id lives in sessionStorage (cleared when the tab closes)
   - no personal data: form fields, names, phones and emails are never read
   - the collector never stores IP addresses (only a daily-salted hash for unique counts)
   - respects Global Privacy Control / Do Not Track, and an opt-out for the team's own visits:
     open the site once with ?mb_noanalytics=1 (undo with ?mb_noanalytics=0). */
(function () {
  "use strict";
  var CFG = window.MB_CONFIG || {};
  var ENDPOINT = CFG.analytics && CFG.analytics.endpoint;
  if (!ENDPOINT) return;

  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };

  // Team opt-out via link parameter, remembered on this device
  var params = new URLSearchParams(location.search);
  if (params.has("mb_noanalytics")) {
    ls("mb_noanalytics", params.get("mb_noanalytics") === "0" ? null : "1");
    params.delete("mb_noanalytics");
    var clean = location.pathname + (params.toString() ? "?" + params : "") + location.hash;
    history.replaceState(null, "", clean);
  }
  if (ls("mb_noanalytics") === "1") return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === "1") return;
  if (/bot|crawl|spider|headless|lighthouse|pagespeed|preview/i.test(navigator.userAgent)) return;

  /* ---- Session (30 min of inactivity starts a new one) ---- */
  var now = Date.now();
  var rid = function () { return (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + now).replace(/-/g, "").slice(0, 20); };
  var sid = ss("mb_sid"), last = +ss("mb_last") || 0;
  var newSession = !sid || now - last > 30 * 60 * 1000;
  if (newSession) { sid = rid(); ss("mb_sid", sid); }
  ss("mb_last", String(now));

  /* ---- First-touch attribution for the session ---- */
  var ctx = null;
  try { ctx = JSON.parse(ss("mb_ctx") || "null"); } catch (e) { ctx = null; }
  if (newSession || !ctx) {
    var refHost = "";
    try { refHost = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) { refHost = ""; }
    if (refHost === location.hostname.replace(/^www\./, "")) refHost = "";
    var u = function (k) { return (params.get(k) || "").slice(0, 120); };
    ctx = {
      ref: refHost.slice(0, 120),
      src: u("utm_source"), med: u("utm_medium"), camp: u("utm_campaign"), cont: u("utm_content"), term: u("utm_term"),
      clid: params.has("gclid") || params.has("gbraid") || params.has("wbraid") ? "google" : params.has("fbclid") ? "meta" : params.has("ttclid") ? "tiktok" : "",
      land: (location.hash || "").slice(1, 20),
    };
    ss("mb_ctx", JSON.stringify(ctx));
  }

  /* ---- Queue ---- */
  var queue = [];
  var send = function (useBeacon) {
    if (!queue.length) return;
    var body = JSON.stringify({
      v: 1, s: sid, ctx: ctx, path: location.pathname, sw: Math.round(window.innerWidth),
      lang: (navigator.language || "").slice(0, 10), e: queue.splice(0, 40),
    });
    var blob = new Blob([body], { type: "text/plain;charset=UTF-8" });
    if (useBeacon && navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, blob)) return;
    try { fetch(ENDPOINT, { method: "POST", body: blob, keepalive: true, mode: "cors", credentials: "omit" }).catch(function () {}); } catch (e) { /* offline */ }
  };
  var t = function (type, name, label, value, section) {
    queue.push({ t: type, n: String(name || "").slice(0, 80), l: String(label || "").slice(0, 120), v: typeof value === "number" && isFinite(value) ? value : null, sec: String(section || "").slice(0, 40), ts: Date.now() });
    ss("mb_last", String(Date.now()));
    if (queue.length >= 20) send(false);
  };
  window.MBT = t;
  setInterval(function () { send(false); }, 4000);

  /* ---- Helpers ---- */
  var SECTIONS = [["nv-hero", "hero"], ["nv-perks", "perks"], ["deals", "deals"], ["nv-letter", "letter"], ["nv-voices", "reviews"], ["faq", "faq"], ["nv-final", "final"], ["announce", "topbar"], ["site-header", "header"], ["mobile-panel", "menu"], ["site-footer", "footer"], ["mcta", "sticky_cta"]];
  var sectionOf = function (el) {
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      if (n.dataset && n.dataset.trackSection) return n.dataset.trackSection;
      if (n.classList && n.classList.contains("nv-group")) return "stage_" + (n.dataset.cat || "");
      for (var i = 0; i < SECTIONS.length; i++) if ((n.id && n.id === SECTIONS[i][0]) || (n.classList && n.classList.contains(SECTIONS[i][0]))) return SECTIONS[i][1];
    }
    return "";
  };
  var textOf = function (el) { return ((el.getAttribute("aria-label") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 80); };
  var priceFor = function (key) {
    var p = CFG.products && CFG.products[key];
    var sale = CFG.sale && CFG.sale.prices && CFG.sale.prices[key];
    return (sale || (p && p.price)) || null;
  };
  var currentStage = function () { var g = document.querySelector(".nv-group.is-shown"); return g ? g.dataset.cat : ""; };

  /* ---- Page view + the stage the visitor lands on ---- */
  t("pageview", location.pathname, document.title);
  setTimeout(function () {
    var st = currentStage();
    if (st) t("stage", ctx.land && ctx.land === st ? "deeplink" : "default", st);
  }, 300);

  /* ---- Clicks: what people tap ---- */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest && ev.target.closest("a, button, summary");
    if (!el) return;
    var sec = sectionOf(el), href = el.getAttribute("href") || "";
    if (el.hasAttribute("data-buy")) {
      var key = el.getAttribute("data-buy"), p = CFG.products && CFG.products[key];
      t("buy", key, p ? p.name : textOf(el), priceFor(key), sec);
    } else if (el.closest(".nv-tabs") && el.dataset.f) {
      t("stage", "select", el.dataset.f, null, "deals");
    } else if (/wa\.me|whatsapp/i.test(href)) {
      t("whatsapp", sec || "page", textOf(el), null, sec);
    } else if (/^tel:/.test(href)) {
      t("phone", sec || "page", "", null, sec);
    } else if (el.tagName === "SUMMARY") {
      var where = el.closest(".faq") ? "faq" : "details";
      var owner = el.closest(".t3"); var h = owner && owner.querySelector("h4");
      t(where, textOf(el), h ? textOf(h) : "", null, sec);
    } else if (el.classList.contains("t3-toggle")) {
      var card = el.closest(".t3"); var h4 = card && card.querySelector("h4");
      t("details", "מה כלול", h4 ? textOf(h4) : "", null, sec);
    } else {
      var label = textOf(el);
      var target = "";
      if (href && !/^#/.test(href)) { try { var url = new URL(href, location.href); target = url.hostname === location.hostname ? url.pathname + url.hash : url.hostname; } catch (e) { target = ""; } }
      else if (href) target = href;
      t("click", target || el.tagName.toLowerCase(), label, null, sec);
    }
    if (href && !/^#/.test(href) && !el.hasAttribute("data-buy")) send(true);
    if (el.hasAttribute("data-buy")) send(true);
  }, true);

  /* Videos (course taster / cards explainer) */
  document.addEventListener("play", function (ev) {
    var v = ev.target;
    if (v && v.tagName === "VIDEO" && !v.dataset.mbt) { v.dataset.mbt = "1"; t("video", v.getAttribute("data-track-video") || v.currentSrc.split("/").pop(), "", null, sectionOf(v)); }
  }, true);

  /* ---- Scroll depth ---- */
  var marks = [25, 50, 75, 100], maxDepth = 0;
  var onScroll = function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var d = h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) : 100;
    if (d > maxDepth) maxDepth = d;
    while (marks.length && maxDepth >= marks[0] - 1) t("scroll", String(marks[0]), "", marks.shift());
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---- Which sections were actually seen ---- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        t("view", en.target.dataset.mbSection, "");
      });
    }, { threshold: 0.35 });
    [[".nv-hero", "hero"], [".nv-perks", "perks"], ["#deals", "deals"], [".nv-letter", "letter"], [".nv-voices", "reviews"], [".faq", "faq"], [".nv-final", "final"]].forEach(function (s) {
      var el = document.querySelector(s[0]);
      if (el) { el.dataset.mbSection = s[1]; io.observe(el); }
    });
    // Other pages mark their sections with data-track-section="name"
    document.querySelectorAll("[data-track-section]").forEach(function (el) {
      if (!el.dataset.mbSection) { el.dataset.mbSection = el.dataset.trackSection; io.observe(el); }
    });
  }

  /* ---- Engaged time (only while the tab is visible) ---- */
  var visibleSince = document.visibilityState === "visible" ? Date.now() : 0, engaged = 0, left = false;
  var leave = function () {
    if (visibleSince) { engaged += Date.now() - visibleSince; visibleSince = 0; }
    if (!left && engaged > 0) { left = true; t("leave", String(maxDepth), "", Math.round(engaged / 1000)); }
    send(true);
  };
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") leave();
    else { visibleSince = Date.now(); left = false; engaged = 0; }
  });
  window.addEventListener("pagehide", leave);
})();
