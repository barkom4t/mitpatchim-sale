/* Meta Pixel for the November sale pages (dataset: "מתפתחים ביחד - אתר מבצעי נובמבר").
   Loaded after main.js. Standard events:
   PageView ........ every page load
   ViewContent ..... the sale page itself
   InitiateCheckout  click on a buy button (value = current price)
   Lead ............ name + phone left in the step before checkout (WeekByWeek page)
   Contact ......... click on a WhatsApp / phone link */
(function () {
  "use strict";
  var PIXEL_ID = "1301610062100500";

  /* Official Meta base code, unchanged apart from being served from this file (the CSP blocks inline scripts). */
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  /* The checkout lives on the Wix store (www.shlomit-schuster.com), which reports to these three pixels.
     The sale page reports to them too, so one visitor's journey (ad click -> sale page -> checkout) is one
     story in the same pixels. _fbp/_fbc cookies are shared across shlomit-schuster.com subdomains. */
  var WIX_PIXELS = ["1357170748353864", "1353697628527975", "5478104132200620"];
  fbq("init", PIXEL_ID);
  WIX_PIXELS.forEach(function (id) { fbq("init", id); });
  fbq("track", "PageView"); // goes to every initialised pixel
  if (document.body && document.body.dataset.page === "nov") fbq("track", "ViewContent", { content_name: "November sale", currency: "ILS" });
  if (document.body && document.body.dataset.page === "wbw1") fbq("track", "ViewContent", { content_ids: ["wbw-year1"], content_type: "product", content_name: "WeekByWeek שנה ראשונה", currency: "ILS" });

  /* Lead (called from wbw1.js after the name + phone step). The sale-page pixel gets the
     standard Lead event with advanced matching (Meta hashes name/phone in the browser before
     sending), which improves ad attribution. The Wix pixels get a custom event only. */
  window.MBPixel = {
    lead: function (item, user) {
      try {
        if (user) {
          var parts = String(user.name || "").trim().split(/\s+/);
          var ud = {};
          if (user.phone) ud.ph = "972" + String(user.phone).replace(/^0/, "");
          if (parts[0]) ud.fn = parts[0].toLowerCase();
          if (parts.length > 1) ud.ln = parts.slice(1).join(" ").toLowerCase();
          ud.country = "il";
          fbq("init", PIXEL_ID, ud);
        }
        var data = { content_ids: [item.key], content_name: item.name, content_type: "product", currency: "ILS" };
        if (item.value) data.value = item.value;
        fbq("trackSingle", PIXEL_ID, "Lead", data);
        WIX_PIXELS.forEach(function (id) { fbq("trackSingleCustom", id, "SaleLead", data); });
      } catch (e) { /* never block checkout */ }
    },
  };

  var CFG = window.MB_CONFIG || { products: {} };
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a");
    if (!a) return;
    if (a.hasAttribute("data-buy")) {
      var key = a.getAttribute("data-buy"), p = CFG.products && CFG.products[key];
      var sale = CFG.sale && CFG.sale.prices && CFG.sale.prices[key];
      var data = { content_ids: [key], content_type: "product", currency: "ILS" };
      if (p) { data.content_name = p.name; data.value = sale || p.price || 0; }
      // Standard event only on the sale-page pixel; the Wix pixels get a custom event so their
      // own InitiateCheckout/Purchase counts from the store stay accurate.
      fbq("trackSingle", PIXEL_ID, "InitiateCheckout", data);
      WIX_PIXELS.forEach(function (id) { fbq("trackSingleCustom", id, "SaleBuyClick", data); });
    } else if (/wa\.me|^tel:/.test(a.getAttribute("href") || "")) {
      fbq("track", "Contact");
    }
  }, true);
})();
