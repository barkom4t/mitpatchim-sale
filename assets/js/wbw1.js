/* WeekByWeek year-1 page (weekbyweek-year1.html). Loaded after main.js:
   sale-only bits, the hero deck, the card flip + hotspots, parents' messages, the sticky buy bar. */
(function () {
  "use strict";
  var CFG = window.MB_CONFIG || {};
  var track = function (name, label, value, section) { if (window.MBT) window.MBT("click", name, label, value, section); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- BUYME and the November sale follow the central config ---- */
  if (!CFG.acceptsBuyme) document.querySelectorAll(".buyme-only").forEach(function (el) { el.hidden = true; });
  var now = Date.now();
  var saleOn = CFG.sale && CFG.sale.prices && CFG.sale.prices["wbw-year1"] && now >= Date.parse(CFG.sale.start) && now <= Date.parse(CFG.sale.end);
  if (!saleOn) document.querySelectorAll(".sale-only").forEach(function (el) { el.hidden = true; });
  document.body.classList.toggle("w1-sale-on", !!saleOn);

  // The site's mobile bottom bar: show the price on the button
  var price = saleOn ? CFG.sale.prices["wbw-year1"] : (CFG.products && CFG.products["wbw-year1"] && CFG.products["wbw-year1"].price);
  setTimeout(function () {
    var m = document.querySelector(".mcta .btn");
    if (m && price) m.firstChild.textContent = (saleOn ? "להזמנה במחיר מבצע · ₪" : "להזמנת הערכה · ₪") + price + " ";
  }, 0);

  /* ---- Hero deck: cards fan out once on load, follow the pointer a little on desktop ---- */
  var stack = document.querySelector("[data-stack]");
  if (stack) {
    requestAnimationFrame(function () { setTimeout(function () { stack.classList.add("is-in"); }, reduce ? 0 : 150); });
    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      stack.addEventListener("pointermove", function (e) {
        var r = stack.getBoundingClientRect();
        stack.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        stack.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      stack.addEventListener("pointerleave", function () { stack.style.setProperty("--mx", 0); stack.style.setProperty("--my", 0); });
    }
  }

  /* ---- Card: hotspots on the front, flip to the journal on the back ---- */
  var flip = document.querySelector("[data-flip]");
  var sideBtns = document.querySelectorAll("[data-side]");
  var spotsList = document.querySelector("[data-spots-list]"), backNote = document.querySelector("[data-backnote]");
  /* ---- Handwriting: the journal lines on the back of a card write themselves ---- */
  var writeInk = function (box) {
    if (!box) return;
    var lines = [].slice.call(box.querySelectorAll("[data-line]"));
    clearTimeout(box._t);
    lines.forEach(function (l) { l.textContent = ""; l.classList.remove("is-typing"); });
    if (reduce) { lines.forEach(function (l) { l.textContent = l.dataset.line; }); return; }
    var li = 0, ci = 0;
    var step = function () {
      var l = lines[li]; if (!l) return;
      l.classList.add("is-typing");
      var t = l.dataset.line;
      ci++; l.textContent = t.slice(0, ci);
      if (ci >= t.length) { l.classList.remove("is-typing"); li++; ci = 0; box._t = setTimeout(step, 380); }
      else box._t = setTimeout(step, 55 + Math.random() * 70);
    };
    box._t = setTimeout(step, 700);
  };
  var autoInk = document.querySelectorAll("[data-ink-auto]");
  if (autoInk.length && "IntersectionObserver" in window) {
    var inkIo = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { inkIo.unobserve(e.target); writeInk(e.target); } });
    }, { threshold: 0.6 });
    autoInk.forEach(function (b) { inkIo.observe(b); });
  } else autoInk.forEach(writeInk);

  var setSide = function (side, user) {
    if (!flip) return;
    if (side === "back") writeInk(flip.querySelector("[data-ink]"));
    flip.classList.toggle("is-back", side === "back");
    sideBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.side === side)); });
    if (spotsList) spotsList.hidden = side === "back";
    if (backNote) backNote.hidden = side !== "back";
    if (user) track("card_flip", side, null, "card");
  };
  sideBtns.forEach(function (b) { b.addEventListener("click", function () { setSide(b.dataset.side, true); }); });
  var flipBtn = document.querySelector("[data-flip-btn]");
  if (flipBtn) flipBtn.addEventListener("click", function () { setSide(flip.classList.contains("is-back") ? "front" : "back", true); });
  // A small nudge the first time the card is seen, so people notice it turns
  if (flip && "IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); setTimeout(function () { flip.classList.add("nudge"); }, 600); }
    }, { threshold: 0.6 });
    io.observe(flip);
  }

  var spots = document.querySelectorAll(".w1-spot"), items = document.querySelectorAll("[data-spots-list] [data-spot]");
  var pick = function (n) {
    spots.forEach(function (s) { s.classList.toggle("is-on", s.dataset.spot === n); s.setAttribute("aria-pressed", String(s.dataset.spot === n)); });
    items.forEach(function (li) { if (li.dataset.spot === n) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current"); });
  };
  spots.forEach(function (s) { s.addEventListener("click", function () { pick(s.dataset.spot); }); });
  items.forEach(function (li) { li.addEventListener("click", function () { pick(li.dataset.spot); }); });
  if (spots.length) pick("1");

  /* ---- Checkout: short lead step (name + phone), then the Wix store with UTMs ---- */
  // The visitor's own campaign tags travel on to the store, so Wix reports the same source.
  var utmFor = function () {
    var out = {}, ctx = null;
    try { ctx = JSON.parse(sessionStorage.getItem("mb_ctx") || "null"); } catch (e) { ctx = null; }
    var q = new URLSearchParams(location.search);
    [["utm_source", "src"], ["utm_medium", "med"], ["utm_campaign", "camp"], ["utm_content", "cont"], ["utm_term", "term"]].forEach(function (k) {
      var v = q.get(k[0]) || (ctx && ctx[k[1]]) || "";
      if (v) out[k[0]] = v;
    });
    if (!out.utm_source) { out.utm_source = "sale_site"; out.utm_medium = "landing_page"; out.utm_campaign = "wbw1_november"; }
    return out;
  };
  var checkoutUrl = function (a) {
    var href = a.getAttribute("href") || "";
    try {
      var u = new URL(href, location.href);
      if (u.hostname === location.hostname) return href;
      var utm = utmFor();
      Object.keys(utm).forEach(function (k) { if (!u.searchParams.has(k)) u.searchParams.set(k, utm[k]); });
      return u.toString();
    } catch (e) { return href; }
  };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var leadDlg = document.querySelector("[data-lead-dialog]");
  var leadForm = leadDlg && leadDlg.querySelector("[data-lead-form]");
  var pending = null;
  var go = function (url) { if (url) window.location.href = url; };

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a[data-buy]");
    if (!a) return;
    var url = checkoutUrl(a);
    ev.preventDefault();
    // Already left details on this device: straight to checkout
    if (!leadDlg || typeof leadDlg.showModal !== "function" || ls("mb_lead_done") === "1") { go(url); return; }
    pending = { url: url, key: a.getAttribute("data-buy") };
    leadDlg.showModal();
    if (window.MBT) window.MBT("form", "open", pending.key, null, "lead");
    setTimeout(function () { var f = leadDlg.querySelector("#lead-name"); if (f) f.focus(); }, 50);
  });

  if (leadDlg && leadForm) {
    var err = leadForm.querySelector("[data-lead-err]");
    var close = function () { if (leadDlg.open) leadDlg.close(); };
    leadDlg.querySelector("[data-lead-close]").addEventListener("click", function () { close(); if (window.MBT) window.MBT("form", "close", pending && pending.key, null, "lead"); });
    leadDlg.addEventListener("click", function (e) { if (e.target === leadDlg) close(); });
    var normPhone = function (v) {
      var d = String(v || "").replace(/[^\d+]/g, "");
      if (d.indexOf("+972") === 0) d = "0" + d.slice(4); else if (d.indexOf("972") === 0 && d.length >= 12) d = "0" + d.slice(3);
      d = d.replace(/\D/g, "");
      return /^0(5\d|7\d)\d{7}$/.test(d) ? d : "";
    };
    leadForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var nameEl = leadForm.querySelector("#lead-name"), phoneEl = leadForm.querySelector("#lead-phone");
      var name = nameEl.value.replace(/\s+/g, " ").trim(), phone = normPhone(phoneEl.value);
      nameEl.setAttribute("aria-invalid", String(name.length < 2));
      phoneEl.setAttribute("aria-invalid", String(!phone));
      if (name.length < 2) { err.textContent = "נא למלא שם מלא"; err.hidden = false; nameEl.focus(); return; }
      if (!phone) { err.textContent = "נא להזין מספר טלפון תקין"; err.hidden = false; phoneEl.focus(); return; }
      err.hidden = true;
      var btn = leadForm.querySelector("button[type=submit]"); btn.disabled = true;
      var key = (pending && pending.key) || "wbw-year1";
      var p = CFG.products && CFG.products[key];
      var value = (CFG.sale && CFG.sale.prices && CFG.sale.prices[key]) || (p && p.price) || null;
      var ctx = null; try { ctx = JSON.parse(sessionStorage.getItem("mb_ctx") || "null"); } catch (x) { ctx = null; }
      // 1) our own lead store (admin portal)
      var ep = CFG.analytics && CFG.analytics.endpoint;
      var sent = Promise.resolve();
      if (ep) {
        sent = fetch(ep.replace(/\/collect$/, "/lead"), {
          method: "POST", mode: "cors", credentials: "omit", keepalive: true,
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: JSON.stringify({ name: name, phone: phone, product: key, value: value, sid: sessionStorage.getItem("mb_sid") || "", ctx: ctx || {}, path: location.pathname }),
        }).catch(function () {});
      }
      // 2) Meta pixel + first-party analytics
      if (window.MBPixel) window.MBPixel.lead({ key: key, name: (p && p.name) || key, value: value }, { name: name, phone: phone });
      if (window.MBT) window.MBT("lead", key, (p && p.name) || key, value, "lead");
      ls("mb_lead_done", "1");
      var url = pending && pending.url;
      var t = setTimeout(function () { go(url); }, 1200);
      sent.then(function () { clearTimeout(t); setTimeout(function () { go(url); }, 150); });
    });
  }

  /* ---- Parents' messages: tap to enlarge ---- */
  var lb = document.querySelector("[data-lb]");
  if (lb && typeof lb.showModal === "function") {
    var big = lb.querySelector("img");
    document.querySelectorAll(".w1-msg").forEach(function (b, i) {
      b.addEventListener("click", function () {
        var img = b.querySelector("img");
        big.src = img.src; big.alt = img.alt;
        lb.showModal();
        track("message_open", String(i + 1), null, "reviews");
      });
    });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("w1-lb-x")) lb.close(); });
  }

  /* ---- Desktop sticky buy bar: after the hero, hidden around the order section and the footer ---- */
  var bar = document.querySelector("[data-bar]"), hero = document.querySelector(".w1-hero"), order = document.getElementById("order");
  if (bar && hero) {
    var footer = document.querySelector(".site-footer");
    var zones = [order, document.querySelector(".w1-saleband"), document.querySelector(".w1-final")].filter(function (z) { return z && !z.hidden; });
    var update = function () {
      var past = hero.getBoundingClientRect().bottom < 0;
      // Hide it where the page already shows a big buy button (sale band, order, final)
      var atOrder = zones.some(function (z) { var o = z.getBoundingClientRect(); return o.top < window.innerHeight - 80 && o.bottom > 80; });
      var nearEnd = footer && footer.getBoundingClientRect().top < window.innerHeight;
      var show = past && !atOrder && !nearEnd;
      bar.classList.toggle("show", show);
      bar.setAttribute("aria-hidden", String(!show));
      bar.querySelector("a").tabIndex = show ? 0 : -1;
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }
})();
