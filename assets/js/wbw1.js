/* WeekByWeek year-1 page (weekbyweek-year1.html): the week finder and the card hotspots.
   Loaded after main.js. Developmental lines are the same general ranges the site's age tool uses. */
(function () {
  "use strict";
  var CFG = window.MB_CONFIG || {};
  var track = function (name, label, value, section) { if (window.MBT) window.MBT("click", name, label, value, section); };

  /* BUYME and sale-only bits follow the central config */
  if (!CFG.acceptsBuyme) document.querySelectorAll(".buyme-only").forEach(function (el) { el.hidden = true; });
  var now = Date.now();
  var saleOn = CFG.sale && CFG.sale.prices && CFG.sale.prices["wbw-year1"] && now >= Date.parse(CFG.sale.start) && now <= Date.parse(CFG.sale.end);
  if (!saleOn) document.querySelectorAll(".sale-only").forEach(function (el) { el.hidden = true; });

  /* ---------------- Week finder ---------------- */
  var BANDS = [
    { max: 1.5, title: "השבועות הראשונים", happen: ["הבכי נוטה לעלות בשבועות הראשונים, וזה טבעי", "מגע, ריח וקול מרגיעים את התינוק", "קשר עין ראשון ותגובה לקולות מוכרים"] },
    { max: 3, title: "חודש שני ושלישי", happen: ["החיוך החברתי הראשון מגיע בדרך כלל בתקופה הזאת", "הרמת ראש קצרה בשכיבה על הבטן", "גילוי הידיים ומעקב בעיניים"] },
    { max: 6, title: "חודש 3 עד 6", happen: ["רבים מתחילים להתהפך בחודשים האלה", "הושטת יד, תפיסת חפצים והכנסתם לפה", "צחוק, מלמול ומשחק הדדי"] },
    { max: 9, title: "חודש 6 עד 9", happen: ["ישיבה יציבה ותחילת זחילה אצל רבים", "חרדת זרים מופיעה אצל הרבה תינוקות", "תחילת טעימות, וחשיבות של בטיחות בבית"] },
    { max: 99, title: "חודש 9 עד 12", happen: ["עמידה עם תמיכה, ואצל חלק מהתינוקות גם צעדים ראשונים", "הבנה של מילים ומחוות כמו ״ביי״", "חרדת נטישה ורצון להיות קרובים"] },
  ];
  var DAY = 864e5;
  var root = document.querySelector("[data-weektool]");
  if (root) {
    var $ = function (s) { return root.querySelector(s); };
    var deck = $("[data-deck]"), dateIn = $("[data-date]"), range = $("[data-range]"), rangeOut = $("[data-range-out]");
    var resNum = $("[data-res-num]"), resTitle = $("[data-res-title]"), resText = $("[data-res-text]");
    var bandBox = $("[data-res-band]"), bandTitle = $("[data-band-title]"), bandList = $("[data-band-list]");
    var ctaY1 = $("[data-res-cta]"), ctaY2 = $("[data-res-y2]");
    var mode = "born", lastTracked = "", trackTimer = 0;

    var cards = [];
    for (var i = 1; i <= 52; i++) {
      var c = document.createElement("span");
      c.className = "w1-mini";
      c.textContent = i;
      deck.appendChild(c);
      cards.push(c);
    }
    var todayStr = new Date(now - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    var setLimits = function () {
      // born: up to today; due: from today on (a past due date is handled like a birth date anyway)
      if (mode === "born") { dateIn.max = todayStr; dateIn.removeAttribute("min"); }
      else { dateIn.min = new Date(now - 60 * DAY).toISOString().slice(0, 10); dateIn.removeAttribute("max"); }
      $("[data-date-label]").textContent = mode === "born" ? "תאריך הלידה" : "תאריך הלידה המשוער";
    };
    var plural = function (n, one, many) { return n === 1 ? one : n + " " + many; };

    var paint = function (week) {
      cards.forEach(function (el, idx) {
        var n = idx + 1;
        el.className = "w1-mini" + (week && n < week ? " is-past" : "") + (n === week ? " is-now" : "");
      });
      root.classList.toggle("has-week", !!week);
    };

    var show = function (state, source) {
      bandBox.hidden = true; ctaY1.hidden = true; ctaY2.hidden = true;
      if (state.kind === "week") {
        var w = state.week, left = 53 - w;
        resNum.textContent = w;
        resTitle.textContent = w === 52 ? "השבוע האחרון של השנה הראשונה" : "שבוע " + w + ": הקלף שלכם הוא מספר " + w;
        resText.innerHTML = (w === 1 ? "מתחילים מההתחלה. " : "") +
          "מהקלף הזה ועד יום ההולדת הראשון מחכים לכם " + plural(left, "קלף אחד", "קלפים") + ", " + plural(left, "סרטון אחד", "סרטונים") + " ו" + (left === 1 ? "" : "־") + plural(left, "עמוד יומן אחד", "עמודי יומן") + "." +
          (w === 4 ? ' זה בדיוק <a href="#card">הקלף שמוצג למטה</a>: "נמר על העץ".' : "") +
          (w > 1 && w !== 4 ? " גם הסרטונים של הקלפים הקודמים פתוחים לצפייה בכל זמן." : "");
        var months = ((w - 1) * 7) / 30.44, band = BANDS.filter(function (b) { return months < b.max; })[0];
        bandTitle.textContent = "מה קורה בדרך כלל ב" + band.title.replace(/^ה/, "");
        bandList.innerHTML = band.happen.map(function (h) { return "<li>" + h + "</li>"; }).join("");
        bandBox.hidden = false; ctaY1.hidden = false;
        paint(w);
      } else if (state.kind === "due") {
        var wk = Math.max(1, Math.ceil(state.days / 7));
        resNum.textContent = "1";
        resTitle.textContent = "הקלף הראשון מחכה לשבוע הראשון בבית";
        resText.textContent = "הלידה המשוערת בעוד " + plural(wk, "שבוע", "שבועות") + ". כל 52 הקלפים, הסרטונים ועמודי היומן עוד לפניכם, ואם זו מתנה, זו מתנה שנפתחת מחדש כל שבוע במשך שנה.";
        ctaY1.hidden = false;
        paint(0);
        cards[0].classList.add("is-now");
        root.classList.add("has-week");
      } else if (state.kind === "y2") {
        resNum.textContent = "52+";
        resTitle.textContent = "הבייבי כבר אחרי השנה הראשונה";
        resText.textContent = "מזל טוב! בשלב הזה ערכת WeekByWeek לשנה השנייה מתאימה יותר: 53 קלפי פעילות לפעוט הסקרן, עם סרטון בכל קלף. וערכת השנה הראשונה? מתנה מושלמת לחברים שרק ילדו.";
        ctaY2.hidden = false;
        paint(53);
      } else if (state.kind === "future") {
        resNum.textContent = "?";
        resTitle.textContent = "התאריך הזה עוד לא הגיע";
        resText.textContent = "אם הבייבי עוד בבטן, בחרו למעלה \"עוד בבטן / קונים במתנה\" והזינו את תאריך הלידה המשוער.";
        paint(0);
      }
      // analytics: one event per distinct answer, after the visitor settles
      var key = source + ":" + (state.week || state.kind);
      clearTimeout(trackTimer);
      trackTimer = setTimeout(function () { if (key !== lastTracked) { lastTracked = key; track("week_tool", key, state.week || null, "week_tool"); } }, 1200);
    };

    var fromDate = function () {
      if (!dateIn.value) return;
      var d = Date.parse(dateIn.value + "T00:00:00");
      if (isNaN(d)) return;
      var today = Date.parse(todayStr + "T00:00:00");
      var days = Math.round((today - d) / DAY);
      if (days < 0) { show(mode === "due" ? { kind: "due", days: -days } : { kind: "future" }, mode); return; }
      var w = Math.floor(days / 7) + 1;
      if (w > 52) { show({ kind: "y2" }, mode); return; }
      range.value = w; rangeOut.textContent = w;
      show({ kind: "week", week: w }, mode);
    };

    root.querySelectorAll("[data-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.dataset.mode;
        root.querySelectorAll("[data-mode]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        setLimits();
        if (dateIn.value) fromDate();
        dateIn.focus();
      });
    });
    dateIn.addEventListener("change", fromDate);
    dateIn.addEventListener("input", fromDate);
    range.addEventListener("input", function () {
      var w = +range.value;
      rangeOut.textContent = w;
      dateIn.value = "";
      show({ kind: "week", week: w }, "slider");
    });
    setLimits();
  }

  /* ---------------- Card hotspots ---------------- */
  var spots = document.querySelectorAll(".w1-spot"), items = document.querySelectorAll("[data-spots-list] [data-spot]");
  var pick = function (n) {
    spots.forEach(function (s) { s.classList.toggle("is-on", s.dataset.spot === n); s.setAttribute("aria-pressed", String(s.dataset.spot === n)); });
    items.forEach(function (li) { if (li.dataset.spot === n) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current"); });
  };
  spots.forEach(function (s) { s.addEventListener("click", function () { pick(s.dataset.spot); }); });
  items.forEach(function (li) { li.addEventListener("click", function () { pick(li.dataset.spot); }); });
  if (spots.length) pick("1");
})();

/* Real messages from parents: tap to enlarge */
(function () {
  "use strict";
  var lb = document.querySelector("[data-lb]");
  if (!lb || typeof lb.showModal !== "function") return;
  var big = lb.querySelector("img");
  document.querySelectorAll(".w1-msg").forEach(function (b) {
    b.addEventListener("click", function () {
      var img = b.querySelector("img");
      big.src = img.src; big.alt = img.alt;
      lb.showModal();
    });
  });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("w1-lb-x")) lb.close(); });
})();
