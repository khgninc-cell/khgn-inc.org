/* ==================================================================
   KHGN, Inc. — County ticker
   ------------------------------------------------------------------
   Each county page reads the file ticker.txt in its own folder.
   If that file is missing or empty, it shows /ticker-statewide.txt.

   FILE FORMAT (one item per line):
       Label | Text | Link
   The link is optional. Lines starting with # are notes and are ignored.
   Example:
       100 Years Ago | The Mountain Advocate reports a new bridge. |

   OPTIONAL TITLE (one line anywhere in the file):
       Title: Read the Old Newspapers
   The title stays fixed and highlighted at the start of the ticker,
   like a news channel. Without a Title line, the county name is used.

   ISSUES: on a county page with Town Crier stories, the ticker lists
   each newspaper issue that has stories (name and date), read
   automatically from news.txt. Clicking one chooses that issue in
   The Town Crier. ticker.txt is then used only for its Title line,
   and as a fallback for counties with no stories yet.

   The items crawl slowly from right to left. The crawl pauses when the
   mouse is over it or a link has keyboard focus, and the pause button
   stops it. Visitors whose device asks for reduced motion see one item
   at a time instead, with Previous and Next buttons.
   ================================================================== */
(function () {
  "use strict";
  var SECONDS_PER_ITEM = 10;
  var STATEWIDE = "/ticker-statewide.txt";

  var css = [
    ".kt-bar{background:#241A13;border-top:1px solid #4A392A;color:#EDE0C8;font-family:'Public Sans',Arial,sans-serif}",
    ".kt-inner{max-width:1100px;margin:0 auto;padding:7px 20px;display:flex;align-items:center;gap:12px;min-height:52px;box-sizing:border-box}",
    ".kt-label{flex-shrink:0;font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#D4AF6A}",
    ".kt-stage{flex:1 1 auto;min-width:0}",
    ".kt-item{display:flex;align-items:center;gap:10px;min-width:0;color:#EDE0C8;text-decoration:none;transition:opacity .45s ease}",
    ".kt-item.kt-hidden{opacity:0}",
    "a.kt-item:hover .kt-text,a.kt-item:focus-visible .kt-text{text-decoration:underline}",
    ".kt-item:focus-visible{outline:3px solid #D4AF6A;outline-offset:2px;border-radius:4px}",
    ".kt-tag{flex-shrink:0;font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:999px;background:#D4AF6A;color:#1C140F;white-space:nowrap}",
    ".kt-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}",
    ".kt-ctrls{flex-shrink:0;display:flex;gap:6px}",
    ".kt-btn{width:38px;height:38px;border-radius:6px;border:1px solid #4A392A;background:#1C140F;color:#EDE0C8;cursor:pointer;font-size:14px;line-height:1;display:flex;align-items:center;justify-content:center}",
    ".kt-btn:hover{border-color:#D4AF6A}",
    ".kt-btn:focus-visible{outline:3px solid #D4AF6A;outline-offset:2px}",
    "@media (max-width:700px){.kt-label{display:none}.kt-inner{min-height:66px}.kt-text{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}}",
    "@media (prefers-reduced-motion:reduce){.kt-item{transition:none}}",
    ".kt-title{flex-shrink:0;font-size:14px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:#A63D2F;color:#FFF6E6;padding:7px 12px;border-radius:6px;white-space:nowrap;box-shadow:0 0 0 2px #D4AF6A inset}",
    ".kt-crawl{flex:1 1 auto;min-width:0;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 24px,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 24px,#000 calc(100% - 24px),transparent 100%)}",
    ".kt-track{display:inline-flex;align-items:center;white-space:nowrap;will-change:transform;animation:kt-crawl var(--kt-dur,60s) linear infinite}",
    ".kt-crawl.kt-paused .kt-track{animation-play-state:paused}",
    ".kt-track .kt-item{display:inline-flex;flex-shrink:0;padding-right:34px}",
    ".kt-track .kt-text{overflow:visible;text-overflow:clip;white-space:nowrap;font-size:17px}",
    ".kt-track .kt-item:after{content:'\\2022';color:#D4AF6A;margin-left:34px;font-size:18px}",
    "@keyframes kt-crawl{from{transform:translateX(0)}to{transform:translateX(-50%)}}",
    ".kt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    "@media (max-width:700px){.kt-title{font-size:12px;padding:5px 8px;white-space:normal;max-width:38%}.kt-track .kt-text{font-size:16px}}"
  ].join("");
  var PIXELS_PER_SECOND = 45;

  function parse(text) {
    var items = [];
    items.title = "";
    (text || "").split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var tm = line.match(/^title:\s*(.+)$/i);
      if (tm && line.indexOf("|") === -1) { items.title = tm[1].trim(); return; }
      var parts = line.split("|").map(function (p) { return p.trim(); });
      if (parts.length < 2 || !parts[1]) { return; }
      var href = parts[2] || "";
      if (href && !/^(https?:\/\/|\/)/i.test(href)) { href = ""; }
      items.push({ label: parts[0], text: parts[1], href: href });
    });
    return items;
  }

  function hasFile(name) {
    /* /story-files.json lists each county folder's files; skip ones that are not there */
    var m = location.pathname.match(/\/counties\/([a-z0-9-]+)\//i);
    if (!m || /\//.test(name)) { return Promise.resolve(true); }
    if (!window.__khgnFiles) { window.__khgnFiles = fetch("/story-files.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
    var slug = m[1].toLowerCase();
    return window.__khgnFiles.then(function (f) { return !(f && f.counties && f.counties[slug]) || f.counties[slug].indexOf(name) >= 0; });
  }
  function load(url) {
    return hasFile(url).then(function (ok) {
      if (!ok) { return ""; }
      return fetch(url, { cache: "no-cache" }).then(function (r) {
        return r.ok ? r.text() : "";
      }).catch(function () { return ""; });
    });
  }

  var shell = null;
  function makeShell() {
    var nav = document.querySelector(".site-nav");
    if (!nav || document.querySelector(".kt-bar")) { return null; }
    var style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
    var bar = document.createElement("div"); bar.className = "kt-bar kt-waiting";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<div class="kt-inner"><span class="kt-label">&nbsp;</span><div class="kt-stage"><span class="kt-text">&nbsp;</span></div><div class="kt-ctrls"><span class="kt-btn" style="visibility:hidden"></span></div></div>';
    nav.appendChild(bar);
    return bar;
  }
  function makeItem(it, hidden) {
    var node = document.createElement(it.href ? "a" : "div");
    node.className = "kt-item";
    if (it.href) { node.href = it.href; if (/^https?:/i.test(it.href)) { node.target = "_blank"; node.rel = "noopener"; } }
    if (hidden && it.href) { node.tabIndex = -1; }
    var tag = document.createElement("span"); tag.className = "kt-tag"; tag.textContent = it.label || "News";
    var tx = document.createElement("span"); tx.className = "kt-text"; tx.textContent = it.text;
    node.appendChild(tag); node.appendChild(tx);
    return node;
  }

  function buildCrawl(items, titleText) {
    var nav = document.querySelector(".site-nav");
    var bar = document.createElement("div"); bar.className = "kt-bar";
    bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "News ticker: " + titleText);
    var inner = document.createElement("div"); inner.className = "kt-inner";
    var title = document.createElement("span"); title.className = "kt-title"; title.textContent = titleText;
    var crawl = document.createElement("div"); crawl.className = "kt-crawl";
    var track = document.createElement("div"); track.className = "kt-track";
    var copyA = document.createElement("div"); copyA.style.display = "inline-flex";
    var copyB = document.createElement("div"); copyB.style.display = "inline-flex"; copyB.setAttribute("aria-hidden", "true");
    items.forEach(function (it) { copyA.appendChild(makeItem(it, false)); copyB.appendChild(makeItem(it, true)); });
    track.appendChild(copyA); track.appendChild(copyB); crawl.appendChild(track);
    var ctrls = document.createElement("div"); ctrls.className = "kt-ctrls";
    var toggle = document.createElement("button"); toggle.type = "button"; toggle.className = "kt-btn";
    ctrls.appendChild(toggle);
    inner.appendChild(title); inner.appendChild(crawl); inner.appendChild(ctrls);
    bar.appendChild(inner); nav.appendChild(bar);

    var playing = true, hovering = false;
    function apply() {
      crawl.classList.toggle("kt-paused", !playing || hovering);
      toggle.textContent = playing ? "\u275A\u275A" : "\u25B6";
      toggle.setAttribute("aria-label", playing ? "Pause ticker" : "Play ticker");
    }
    function setSpeed() {
      var w = copyA.getBoundingClientRect().width;
      if (w > 0) { track.style.setProperty("--kt-dur", Math.max(20, Math.round(w / PIXELS_PER_SECOND)) + "s"); }
    }
    toggle.addEventListener("click", function () { playing = !playing; apply(); });
    crawl.addEventListener("mouseenter", function () { hovering = true; apply(); });
    crawl.addEventListener("mouseleave", function () { hovering = false; apply(); });
    crawl.addEventListener("focusin", function () { hovering = true; apply(); });
    crawl.addEventListener("focusout", function () { hovering = false; apply(); });
    window.addEventListener("resize", setSpeed);
    setSpeed(); apply();
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(setSpeed); }
  }

  /* Newest stories and the volunteer ask (county hubs only, not the statewide hub).
     With stories: the 3 newest first, then the usual items, then Volunteers Wanted.
     With none yet: Volunteers Wanted first, then the usual items. */
  var base = null, stories = null;
  var statewide = document.body && document.body.hasAttribute("data-statewide");
  function countyName() { var h = document.querySelector("[data-county-ticker]"); return (h && h.getAttribute("data-county-ticker")) || "this county"; }
  function build(items, labelText, titleText) { base = { items: items, labelText: labelText, titleText: titleText }; compose(); }
  function compose() {
    if (!base) { return; }
    var items = base.items.slice(), title = base.titleText, cn = countyName();
    if (!statewide && stories) {
      if (stories.length) {
        var news = stories.map(function (st) { return { label: "New Story", text: st.title, href: "town-crier.html#" + encodeURIComponent(st.id) }; });
        items = news.concat(items);
        items.push({ label: "Volunteers Wanted", text: "Help find and share more of " + cn + "\u2019s old news. Ask about volunteering.", href: "/volunteer-form.html" });
        title = title || fileTitle || "Read the Old Newspapers";
      } else {
        items.unshift({ label: "Volunteers Wanted", text: cn + " has no Town Crier stories yet. Help bring its old newspapers to life.", href: "/volunteer-form.html" });
      }
    }
    var old = document.querySelector(".kt-bar"); if (old && old.parentNode && old !== shell) { old.parentNode.removeChild(old); }
    draw(items, base.labelText, title);
  }
  function takeStories(list) { stories = list || []; compose(); }
  document.addEventListener("khgn:stories", function (e) { takeStories(e.detail); });

  function draw(items, labelText, titleText) {
    var nav = document.querySelector(".site-nav");
    if (shell && shell.parentNode) { shell.parentNode.removeChild(shell); }
    if (!nav || !items.length || document.querySelector(".kt-bar")) { return; }
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) { buildCrawl(items, titleText || labelText.replace(/:$/, "")); return; }

    var bar = document.createElement("div"); bar.className = "kt-bar";
    bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "News ticker");
    var inner = document.createElement("div"); inner.className = "kt-inner";
    var label = document.createElement("span"); label.className = titleText ? "kt-title" : "kt-label"; label.textContent = titleText || labelText;
    var stage = document.createElement("div"); stage.className = "kt-stage"; stage.setAttribute("aria-live", "polite");
    var ctrls = document.createElement("div"); ctrls.className = "kt-ctrls";
    function btn(txt, aria) { var b = document.createElement("button"); b.type = "button"; b.className = "kt-btn"; b.textContent = txt; b.setAttribute("aria-label", aria); return b; }
    var prev = btn("\u2039", "Previous item"), toggle = btn("\u275A\u275A", "Pause ticker"), next = btn("\u203A", "Next item");
    ctrls.appendChild(prev); ctrls.appendChild(toggle); ctrls.appendChild(next);
    inner.appendChild(label); inner.appendChild(stage); inner.appendChild(ctrls);
    bar.appendChild(inner); nav.appendChild(bar);

    var index = 0, playing = true, hovering = false, timer = null;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { playing = false; }

    function render(i) {
      var it = items[i];
      var node = document.createElement(it.href ? "a" : "div");
      node.className = "kt-item";
      if (it.href) { node.href = it.href; if (/^https?:/i.test(it.href)) { node.target = "_blank"; node.rel = "noopener"; } }
      var tag = document.createElement("span"); tag.className = "kt-tag"; tag.textContent = it.label || "News";
      var tx = document.createElement("span"); tx.className = "kt-text"; tx.textContent = it.text;
      node.appendChild(tag); node.appendChild(tx);
      stage.innerHTML = ""; stage.appendChild(node);
      return node;
    }
    var current = render(0);
    function show(i) {
      index = (i + items.length) % items.length;
      current.classList.add("kt-hidden");
      setTimeout(function () { current = render(index); }, reduce ? 0 : 450);
    }
    function updateToggle() {
      toggle.textContent = playing ? "\u275A\u275A" : "\u25B6";
      toggle.setAttribute("aria-label", playing ? "Pause ticker" : "Play ticker");
    }
    function schedule() {
      clearInterval(timer);
      if (playing && !hovering && items.length > 1) { timer = setInterval(function () { show(index + 1); }, SECONDS_PER_ITEM * 1000); }
    }
    prev.addEventListener("click", function () { show(index - 1); schedule(); });
    next.addEventListener("click", function () { show(index + 1); schedule(); });
    toggle.addEventListener("click", function () { playing = !playing; updateToggle(); schedule(); });
    bar.addEventListener("mouseenter", function () { hovering = true; schedule(); });
    bar.addEventListener("mouseleave", function () { hovering = false; schedule(); });
    bar.addEventListener("focusin", function () { hovering = true; schedule(); });
    bar.addEventListener("focusout", function () { hovering = false; schedule(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { clearInterval(timer); } else { schedule(); } });
    updateToggle(); schedule();
  }

  var fileTitle = "";
  function fromIssues(list) {
    if (!list || !list.length) { return; }
    var items = list.map(function (is) {
      return { label: is.paper, text: is.label + " \u2014 " + (is.count ? is.count + (is.count === 1 ? " story" : " stories") + " transcribed" : "read the whole paper"), href: "town-crier.html#issue=" + is.key };
    });
    var old = document.querySelector(".kt-bar"); if (old && old.parentNode) { old.parentNode.removeChild(old); }
    if (shell && shell.parentNode) { shell.parentNode.removeChild(shell); }
    build(items, "", fileTitle || "Read the Old Newspapers");
  }
  document.addEventListener("khgn:issues", function (e) { fromIssues(e.detail); });

  function init() {
    shell = makeShell();
    if (window.KHGN_STORIES) { stories = window.KHGN_STORIES; }
    var holder = document.querySelector("[data-county-ticker]");
    var countyLabel = holder ? holder.getAttribute("data-county-ticker") : "";
    var countyFile = holder ? (holder.getAttribute("data-ticker-src") || "ticker.txt") : "";
    var first = countyFile ? load(countyFile) : Promise.resolve("");
    first.then(function (t) {
      var items = parse(t);
      fileTitle = items.title || "";
      if (window.KHGN_ISSUES && window.KHGN_ISSUES.length) { fromIssues(window.KHGN_ISSUES); return; }
      if (items.length) { build(items, countyLabel + ":", items.title); return; }
      load(STATEWIDE).then(function (s) {
        var list = parse(s);
        if (list.length) { build(list, "On the Trail:", list.title); }
        else if (shell && shell.parentNode) { shell.parentNode.removeChild(shell); }
      });
    });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
