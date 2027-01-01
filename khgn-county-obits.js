/* ==================================================================
   KHGN, Inc. — County newspapers: The Town Crier and obituaries
   ------------------------------------------------------------------
   Each county page reads two optional files from its own folder:

   news.txt  (articles, separated by a line of three dashes ---)
       Title: King News, January 1922
       Category: Community Letters          (optional, from the KHGN list)
       Date: 1922-01-20                     (optional, issue date)
       Feud: White-Baker-Howard             (optional, from the KHGN feud list)
       Event: Goebel Assassination          (optional, for major events)
       Place: King, Knox County, Kentucky   (optional)
       Source: Mountain Advocate (Barbourville, Ky.), January 20, 1922, page 4
       Link: https://www.loc.gov/resource/...
       Credit: "Busy Bee," Knox County team  (optional; shown below the story as
               "KHGN volunteer transcription by ..., prepared with AI assistance")
       Each following line is one paragraph of the transcription.
       ---

   obituaries.txt  (one entry per line)
       Name | Date of death | Newspaper and date | Text | Credit (optional)

   Lines starting with # are notes and are ignored. Use items at least
   100 years old (public domain), proofread against the original.

   When either file has entries, "The Town Crier" appears at the bottom
   of the county page, set apart from the County Hub above it, with a
   "Read The Town Crier" button near the top of the page. A name search
   appears once there are three or more items. Press Enter (or the
   "Go to next mention" button) to move to each highlighted mention.

   NEWSPAPER ISSUES: stories are grouped by issue, using each story's
   Source (newspaper name, the part before the first "(" or comma) and
   Date lines. Obituaries join their issue when their source names the
   paper and date. Visitors choose an issue from "Choose a newspaper
   issue" (All issues is the default), then filter by category. Each
   issue has its own address, for example #issue=1899-06-17-the-middlesborough-news,
   so a Facebook post can open the hub with that issue already chosen.
   The county ticker lists these issues automatically.

   EXTRA ISSUES (issues.txt): to let visitors read issues that have no
   transcribed stories yet, list each issue's front-page link from the
   Library of Congress, one per line, for example:
       https://www.loc.gov/resource/sn87060032/1921-06-17/ed-1/?sp=1
   The newspaper's name is taken from stories from the same paper; for
   a paper with no stories yet, add it after a bar:
       https://www.loc.gov/resource/sn87060032/1921-06-17/ed-1/?sp=1 | Mountain Advocate
   Links copied from the Library of Congress issue list (loc.gov/item/...)
   work too. These issues join the ticker and the issue list in date order.

   WHOLE-PAPER WORDING: a line at the top of news.txt reading
       Town Crier style: whole paper
   switches that county to wording that invites visitors to read each
   whole newspaper, page by page. Counties without it keep the
   standard wording.

   OTHER NEWSPAPERS: news.txt holds stories from the county's own
   newspaper(s). Clippings from outside papers go in other-news.txt, in
   the same format. Those are shown together under "Stories from Other
   Newspapers" and still appear under All issues and in name searches.
   Obituaries join an issue when their source names one of the papers
   in news.txt; otherwise they show with the other newspapers.
   ================================================================== */
/* ==================================================================
   KHGN, Inc. — Forwarder: The Town Crier moved to its own page
   ------------------------------------------------------------------
   Old links to a hub's Town Crier (#issue=..., #town-crier, #tc-...,
   #cat=...) open the same place on counties/<county>/town-crier.html.
   ================================================================== */
/* shared: which files a county folder has (see /story-files.json) */
var khgnHasFile = window.khgnHasFile || function (name) {
    /* /story-files.json lists which files each county folder has, so pages skip files that are not there (fewer "Not Found" errors). If the list cannot be read, every file is tried as before. */
    var m = location.pathname.match(/\/counties\/([a-z0-9-]+)\//i);
    if (!m || /\//.test(name)) { return Promise.resolve(true); }
    if (!window.__khgnFiles) { window.__khgnFiles = fetch("/story-files.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
    var slug = m[1].toLowerCase();
    return window.__khgnFiles.then(function (f) { return !(f && f.counties && f.counties[slug]) || f.counties[slug].indexOf(name) >= 0; });
  };
window.khgnHasFile = khgnHasFile;
(function () {
  var m = location.pathname.match(/^\/counties\/([a-z0-9-]+)\/(index\.html)?$/i);
  if (!m) { return; }
  function go() {
    if (/^#(issue=|town-crier|tc-|cat=)/i.test(location.hash)) {
      location.replace("/counties/" + m[1].toLowerCase() + "/town-crier.html" + location.hash);
    }
  }
  go();
  window.addEventListener("hashchange", go);
})();

(function () {
  "use strict";
  var SEARCH_MIN = 3;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function slug(t) { return "tc-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function getText(url) {
    return khgnHasFile(url).then(function (ok) { return ok ? fetch(url, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }) : ""; });
  }

  function normPaper(n) { return (n || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  var wholePaper = false;
  function parseNews(text) {
    var arts = [], cur = null;
    (text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (line.charAt(0) === "#") { return; }
      if (/^town crier style:\s*whole paper\s*$/i.test(line) && (!cur || (!cur.title && !cur.paras.length))) { wholePaper = true; return; }
      if (/^-{3,}$/.test(line)) { if (cur) { arts.push(cur); } cur = null; return; }
      if (!line) { return; }
      if (!cur) { cur = { title: "", place: "", source: "", link: "", linklabel: "", photo: "", category: "", date: "", feud: "", event: "", credit: "", paras: [] }; }
      var m = line.match(/^(Title|Place|Source|LinkLabel|Link|Photo|Category|Date|Feud|Event|Credit):\s*(.*)$/i);
      if (m && !cur.paras.length) { cur[m[1].toLowerCase()] = m[2]; return; }
      cur.paras.push(line);
    });
    if (cur) { arts.push(cur); }
    return arts.filter(function (a) { return a.title && a.paras.length; });
  }
  /* KHGN volunteer credit: a modern note, kept apart from the old text and out of name searches */
  function creditLine(c) {
    c = String(c).trim().replace(/[,.;\s]*prepared with AI assistance\.?$/i, "");
    var p = document.createElement("p"); p.className = "tc-credit";
    p.textContent = "KHGN volunteer transcription by " + c + ", prepared with AI assistance";
    return p;
  }
  function parseObits(text) {
    var out = [];
    (text || "").split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var p = line.split("|").map(function (s) { return s.trim(); });
      if (p[0]) { out.push({ name: p[0], date: p[1] || "", source: p[2] || "", text: p[3] || "", credit: p[4] || "" }); }
    });
    return out;
  }

  var MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  function paperOf(src) { return (src || "").split(/[(,]/)[0].trim(); }
  function dateOf(dateLine, src) {
    if (/^\d{4}-\d{2}-\d{2}$/.test((dateLine || "").trim())) { return dateLine.trim(); }
    var m = (src || "").match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s*(\d{4})/i);
    if (!m) { return ""; }
    var mo = MONTHS.indexOf(m[1].toLowerCase()) + 1;
    return m[3] + "-" + (mo < 10 ? "0" : "") + mo + "-" + (m[2].length < 2 ? "0" : "") + m[2];
  }
  function niceDate(iso) {
    var p = iso.split("-"); var mo = MONTHS[Number(p[1]) - 1];
    return mo.charAt(0).toUpperCase() + mo.slice(1) + " " + Number(p[2]) + ", " + p[0];
  }
  function issueKeyOf(paper, iso) { return iso + "-" + paper.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function fullPaperLink(link) {
    var m = (link || "").match(/^(https?:\/\/www\.loc\.gov\/resource\/([^\/]+)\/\d{4}-\d{2}-\d{2}\/ed-\d+\/)/i);
    return m ? { read: m[1] + "?sp=1", browse: "https://www.loc.gov/item/" + m[2] + "/?st=calendar" } : null;
  }

  function countyInfo() {
    var county = document.body.getAttribute("data-county-ticker") || "this county";
    var seat = "";
    document.querySelectorAll(".fact").forEach(function (f) {
      var b = f.querySelector("b");
      if (b && /county seat/i.test(b.textContent)) { seat = f.textContent.replace(b.textContent, "").trim(); }
    });
    return { county: county, seat: seat };
  }

  function addStyle() {
    var css = [
      ".tc-break{margin:56px 0 30px;text-align:center;color:#D4AF6A;font-size:22px;letter-spacing:.6em;display:flex;align-items:center;gap:18px}",
      ".tc-break:before,.tc-break:after{content:'';flex:1;height:2px;background:linear-gradient(90deg,transparent,#B08D57,transparent)}",
      ".tc-mast{text-align:center;background:#1C140F;border:2px solid #B08D57;border-radius:12px;padding:26px 20px 22px;margin:0 0 22px}",
      ".tc-mast h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:clamp(34px,7vw,52px);margin:0;line-height:1.1}",
      ".tc-mast .tc-hear{font-family:'Rye',Georgia,serif;color:#EDE0C8;font-size:clamp(19px,3.6vw,24px);margin:10px 0 6px}",
      ".tc-mast .tc-sub{color:#E0D0AC;font-size:17px;margin:0}",
      "#town-crier .tc-notice{background:#F3D9D3;border-left:6px solid #A63D2F;border-radius:8px;padding:14px 16px;margin:0 0 16px;color:#5A1F16;font-size:18px}",
      "#town-crier .tc-notice b{color:#8E2A1F}",
      "#town-crier .tc-records{background:rgba(0,0,0,.04);border:1px solid #D8C7A3;border-radius:8px;padding:14px 16px;margin:0 0 6px}",
      "#town-crier .tc-records h3{font-family:'Rye',Georgia,serif;font-weight:400;color:#221A12;font-size:21px;margin:0 0 8px}",
      "#town-crier .tc-records ul{margin:0;padding-left:22px}",
      "#town-crier .tc-records li{margin-bottom:6px;color:#221A12}",
      "#town-crier h3.tc-h{font-family:'Rye',Georgia,serif;font-weight:400;color:#221A12;font-size:24px;margin:0 0 12px}",
      "#town-crier .tc-search{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 6px}",
      "#town-crier .tc-search label{font-weight:700}",
      "#town-crier .tc-scope{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:4px 0 8px}",
      "#town-crier .tc-scope label{font-weight:700}",
      "#town-crier .tc-scope select{min-height:50px;padding:8px 12px;font:18px 'Public Sans',sans-serif;border:2px solid #D8C7A3;border-radius:8px;background:#fff;color:#221A12;max-width:100%}",
      "#town-crier .tc-scope button{min-height:50px;padding:8px 16px;border-radius:8px;border:2px solid #A63D2F;background:#fff;color:#A63D2F;font:700 17px 'Public Sans',sans-serif;cursor:pointer}",
      "#town-crier .tc-search input{flex:1 1 240px;min-height:50px;padding:8px 12px;font:18px 'Public Sans',sans-serif;border:2px solid #D8C7A3;border-radius:8px;background:#fff;color:#221A12}",
      "#town-crier .tc-status{font-size:16px;color:#5E5242;min-height:1.2em;margin:0 0 12px}",
      "#town-crier .tc-toc{margin:0;padding:0;list-style:none;display:grid;gap:8px}",
      "#town-crier .tc-toc a{display:block;padding:12px 14px;border:1px solid #D8C7A3;border-radius:8px;background:rgba(0,0,0,.03);text-decoration:none;font-size:18px}",
      "#town-crier .tc-toc a:hover{border-color:#B08D57}",
      "#town-crier .tc-toc span{display:block;font-size:15px;color:#5E5242;font-weight:400}",
      "#town-crier article{scroll-margin-top:120px}",
      "#town-crier article h3{font-family:'Rye',Georgia,serif;font-weight:400;color:#221A12;font-size:25px;margin:0 0 4px}",
      "#town-crier .tc-cat{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:#3A2C20;color:#EDE0C8;border-radius:999px;padding:3px 12px;margin:0 0 8px}",
      "#town-crier .tc-tags{margin:0 0 8px;display:flex;flex-wrap:wrap;gap:8px}",
      "#town-crier .tc-tags .tc-cat{margin:0}",
      "#town-crier .tc-feud{background:#7A2418;color:#fff}",
      "#town-crier .tc-event{background:#1F4E5F;color:#fff}",
      "#town-crier .tc-toc .tc-cat,#town-crier .tc-toc a span.tc-cat{display:inline-block;font-size:13px;padding:2px 10px;margin:4px 0 0;color:#F3E9D2;background:#3A2C20}",
      "#town-crier .tc-place{font-size:17px;font-weight:700;color:#7A3A1E;margin:0 0 2px}",
      "#town-crier .tc-src{font-size:15.5px;color:#5E5242;font-style:italic;margin:0 0 14px}",
      "#town-crier .tc-note{background:#F4EEDF;border-left:5px solid #7A2A1E;padding:10px 14px;margin:12px 0;font-size:16px;color:#2B2419;font-family:Arial,Helvetica,sans-serif}",
      "#town-crier a.tc-photo{color:#7A2A1E;font-weight:700;text-decoration:underline;text-underline-offset:3px}",
      "#town-crier p.tc-p{font-size:19px;line-height:1.7;margin:0 0 10px;color:#221A12}",
      "#town-crier mark{background:#F6D57A;color:#221A12;padding:0 2px;border-radius:3px;scroll-margin-top:140px;scroll-margin-bottom:140px}",
      "#town-crier mark.tc-current{background:#F28C28;box-shadow:0 0 0 2px #A63D2F}",
      "#town-crier .tc-next{min-height:50px;padding:8px 16px;font:700 18px 'Public Sans',sans-serif;background:#A63D2F;color:#fff;border:0;border-radius:8px;cursor:pointer}",
      "#town-crier .tc-next:hover{background:#C2503F}",
      "#town-crier .tc-next:focus-visible{outline:3px solid #D4AF6A;outline-offset:2px}",
      "#town-crier .tc-next[hidden]{display:none}",
      "#town-crier .tc-links{display:flex;flex-wrap:wrap;gap:16px;margin-top:14px;font-size:16px}",
      "#town-crier .tc-obits{list-style:none;margin:0;padding:0;display:grid;gap:10px}",
      "#town-crier .tc-obits li{border:1px solid #D8C7A3;border-radius:8px;padding:12px 14px;background:rgba(0,0,0,.03)}",
      "#town-crier .tc-obits b{display:block;font-size:19px}",
      "#town-crier .tc-obits .tc-date{display:block;font-size:15px;color:#5E5242}",
      "#town-crier .tc-obits .tc-osrc{display:block;font-size:15px;color:#6B5A42;font-style:italic}",
      "#town-crier .tc-credit{font:14px/1.4 system-ui,-apple-system,'Segoe UI',Arial,sans-serif;color:#6B5A42;border-top:1px solid #CDBFA5;margin:12px 0 8px;padding-top:6px}",
      "#town-crier .tc-issues{background:#1C140F;border:2px solid #B08D57;border-radius:12px;padding:16px 18px;margin:0 0 18px;color:#EDE0C8}",
      "#town-crier .tc-howto{margin:0 0 10px;font-size:18px;color:#EDE0C8;line-height:1.55}",
      "#town-crier .tc-howto-h{margin:0 0 8px;font-family:'Rye',Georgia,serif;font-size:23px;color:#F6D57A}",
      "#town-crier .tc-howto-i{font-style:italic;color:#E0D0AC}",
      "#town-crier .tc-opens{flex-basis:100%;margin:2px 0 0;font-size:15px;color:#E0D0AC}",
      "#town-crier .tc-tocwrap{margin:0 0 18px}",
      "#town-crier .tc-tocwrap>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 0}",
      "#town-crier .tc-tocwrap>summary::-webkit-details-marker{display:none}",
      "#town-crier .tc-tocwrap>summary:before{content:'\\25B8';color:#A63D2F;font-size:22px;transition:transform .2s}",
      "#town-crier .tc-tocwrap[open]>summary:before{transform:rotate(90deg)}",
      "#town-crier .tc-tocwrap>summary h3{margin:0}",
      "#town-crier .tc-tocwrap>summary:focus-visible{outline:3px solid #D4AF6A;outline-offset:2px;border-radius:6px}",
      "#town-crier .tc-issues label{display:block;font-weight:800;font-size:19px;color:#D4AF6A;margin:0 0 8px}",
      "#town-crier .tc-issues select{width:100%;min-height:52px;font:18px 'Public Sans',sans-serif;padding:8px 10px;border:2px solid #B08D57;border-radius:8px;background:#fff;color:#221A12}",
      "#town-crier .tc-issue-head{margin:14px 0 0;padding:14px 0 0;border-top:1px solid #4A392A;scroll-margin-top:170px}",
      "#town-crier .tc-issue-head h3{font-family:'Rye',Georgia,serif;font-weight:400;color:#F6D57A;font-size:24px;margin:0 0 10px}",
      "#town-crier .tc-issue-btns{display:flex;flex-wrap:wrap;gap:10px}",
      "#town-crier .tc-issue-btns a,#town-crier .tc-issue-btns button{display:inline-flex;align-items:center;min-height:48px;padding:8px 16px;border-radius:8px;font:700 17px 'Public Sans',sans-serif;text-decoration:none;cursor:pointer}",
      "#town-crier .tc-read{background:#A63D2F;color:#fff;border:0}",
      "#town-crier .tc-read:hover{background:#C2503F}",
      "#town-crier .tc-browse,#town-crier .tc-allbtn{background:transparent;color:#EDE0C8;border:2px solid #B08D57}",
      "#town-crier .tc-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}",
      "#town-crier .tc-chips button{min-height:44px;padding:6px 14px;border-radius:999px;border:2px solid #B08D57;background:transparent;color:#EDE0C8;font:700 16px 'Public Sans',sans-serif;cursor:pointer}",
      "#town-crier .tc-chips button[aria-pressed=true]{background:#D4AF6A;color:#1C140F}",
      "#town-crier .tc-issues a:focus-visible,#town-crier .tc-issues button:focus-visible,#town-crier .tc-issues select:focus-visible{outline:3px solid #F6D57A;outline-offset:2px}",
      ".tab-tc{background:#A63D2F;color:#fff}",
      ".tab-tc:hover{background:#C2503F}"
    ].join("");
    var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
  }

  /* text that can be searched and highlighted */
  var searchable = [];
  function hl(node, text) { node.setAttribute("data-raw", text); node.textContent = text; searchable.push(node); return node; }

  function parseIssues(text) {
    var out = [];
    (text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var parts = line.split("|"), url = parts[0].trim(), name = (parts[1] || "").trim();
      var m = url.match(/loc\.gov\/(?:resource|item)\/([^\/]+)\/(\d{4}-\d{2}-\d{2})\/ed-(\d+)/i);
      if (m) { out.push({ lccn: m[1].toLowerCase(), date: m[2], ed: m[3], name: name }); }
    });
    return out;
  }

  function build(arts, obits, extra) {
    extra = extra || [];
    addStyle();
    var info = countyInfo();
    var wrap = el("div"); wrap.id = "town-crier";

    var brk = el("div", "tc-break", "✦ ✦ ✦"); brk.setAttribute("aria-hidden", "true");
    wrap.appendChild(brk);

    var mast = el("div", "tc-mast");
    mast.appendChild(el("h2", "", "The Town Crier"));
    mast.appendChild(el("p", "tc-hear", "Hear ye, hear ye! Read all about it!"));
    mast.appendChild(el("p", "tc-sub", "News from " + info.county + "’s old newspapers, transcribed by KHGN volunteers from items at least 100 years old."));
    wrap.appendChild(mast);

    /* notice and where to find the records */
    var guide = el("section");
    var notice = el("p", "tc-notice");
    notice.appendChild(el("b", "", "Newspapers are leads, not proof. "));
    notice.appendChild(document.createTextNode("Old newspapers can contain mistakes in names, dates, and places. Use what you find here as a clue, then confirm it in the official records."));
    guide.appendChild(notice);

    wrap.appendChild(guide);

    var items = [];
    var main = el("section");
    var status = null;

    /* ----- newspaper issues ----- */
    var issues = {}, issueOrder = [];
    var OTHER = "other-newspapers";
    var homePapers = [];
    arts.forEach(function (a) { if (!a.other) { var n = normPaper(paperOf(a.source)); if (n && homePapers.indexOf(n) === -1) { homePapers.push(n); } } });
    function noteIssue(paper, iso, link) {
      if (!paper || !iso) { return ""; }
      var key = issueKeyOf(paper, iso);
      if (!issues[key]) { issues[key] = { key: key, paper: paper, date: iso, count: 0, links: null }; issueOrder.push(key); }
      issues[key].count++;
      if (!issues[key].links) { issues[key].links = fullPaperLink(link); }
      return key;
    }
    var otherCount = 0;
    function noteOther() { otherCount++; return OTHER; }
    arts.forEach(function (a) { a.issue = a.other ? noteOther() : noteIssue(paperOf(a.source), dateOf(a.date, a.source), a.link); });
    obits.forEach(function (o) {
      var op = paperOf(o.source);
      if (op && homePapers.indexOf(normPaper(op)) !== -1) { o.issue = noteIssue(op, dateOf("", o.source), ""); }
      else { o.issue = op ? noteOther() : ""; }
    });
    /* issues listed in issues.txt (whole papers, with or without stories) */
    var lccnName = {};
    arts.forEach(function (a) { if (!a.other) { var m = (a.link || "").match(/loc\.gov\/resource\/([^\/]+)\//i); if (m && !lccnName[m[1].toLowerCase()]) { lccnName[m[1].toLowerCase()] = paperOf(a.source); } } });
    extra.forEach(function (x) {
      var paper = lccnName[x.lccn] || x.name || "Newspaper";
      var key = issueKeyOf(paper, x.date);
      var base = "https://www.loc.gov/resource/" + x.lccn + "/" + x.date + "/ed-" + x.ed + "/";
      if (!issues[key]) { issues[key] = { key: key, paper: paper, date: x.date, count: 0, links: null }; issueOrder.push(key); }
      if (!issues[key].links) { issues[key].links = { read: base + "?sp=1", browse: "https://www.loc.gov/item/" + x.lccn + "/?st=calendar" }; }
    });
    issueOrder.sort(function (x, y) { return issues[x].date < issues[y].date ? -1 : issues[x].date > issues[y].date ? 1 : issues[x].paper < issues[y].paper ? -1 : 1; });

    var selIssue = "", selCat = "", scopeSel = null, scopeAll = null, issueBox = null, issueSel = null, issueHead = null, chipBox = null, tocHead = null;
    if (issueOrder.length || otherCount) {
      issueBox = el("div", "tc-issues"); issueBox.id = "tc-read";
      var ilab = el("label", "", "Choose a newspaper issue"); ilab.setAttribute("for", "tc-issue");
      issueSel = el("select"); issueSel.id = "tc-issue";
      var allOpt = el("option", "", "All issues (" + (arts.length + obits.length) + " items)"); allOpt.value = ""; issueSel.appendChild(allOpt);
      var groups = {};
      issueOrder.forEach(function (k) {
        var is = issues[k], yr = is.date.slice(0, 4);
        if (!groups[yr]) { groups[yr] = el("optgroup"); groups[yr].label = yr; issueSel.appendChild(groups[yr]); }
        var op = el("option", "", is.paper + ", " + niceDate(is.date) + (is.count ? " (" + is.count + (is.count === 1 ? " item)" : " items)") : " (whole paper)"));
        op.value = k; groups[yr].appendChild(op);
      });
      if (otherCount) {
        var og = el("option", "", "Stories from Other Newspapers (" + otherCount + (otherCount === 1 ? " item)" : " items)")); og.value = OTHER; issueSel.appendChild(og);
      }
      if (wholePaper) {
        issueBox.appendChild(el("p", "tc-howto-h", "Read the old newspapers, one whole issue at a time."));
        issueBox.appendChild(el("p", "tc-howto", "Pick an issue to see the stories our volunteers transcribed from it, then turn every page of the original at the Library of Congress, just as your ancestors read it the day it came off the press."));
        issueBox.appendChild(el("p", "tc-howto tc-howto-i", "Looking for a person? Search for a name below."));
        ilab.textContent = "Choose a newspaper to read";
      } else {
        issueBox.appendChild(el("p", "tc-howto", "Pick a newspaper issue, or search for a name below."));
      }
      issueBox.appendChild(ilab); issueBox.appendChild(issueSel);
      issueHead = el("div", "tc-issue-head"); issueHead.id = "tc-issue-head"; issueHead.hidden = true;
      issueBox.appendChild(issueHead);
      chipBox = el("div", "tc-chips"); chipBox.setAttribute("role", "group"); chipBox.setAttribute("aria-label", "Show stories by category");
      issueBox.appendChild(chipBox);
      main.appendChild(issueBox);
    }
    if (arts.length + obits.length >= SEARCH_MIN) {
      var srch = el("div", "tc-search"); srch.id = "tc-searchbox";
      var lab = el("label", "", "Search The Town Crier for a name:"); lab.setAttribute("for", "tc-find");
      var inp = el("input"); inp.type = "search"; inp.id = "tc-find"; inp.placeholder = "Type a name, such as a surname"; inp.autocomplete = "off";
      var nextBtn = el("button", "tc-next", "Go to next mention"); nextBtn.type = "button"; nextBtn.id = "tc-next"; nextBtn.hidden = true;
      srch.appendChild(lab); srch.appendChild(inp); srch.appendChild(nextBtn); main.appendChild(srch);
      status = el("p", "tc-status"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); main.appendChild(status);
    }

    /* "Search in" — show or search only one kind of story */
    var catCount = {};
    function catsOf(a) { return (a.category || "Other").split(/\s*;\s*/).filter(Boolean); }
    arts.forEach(function (a) { catsOf(a).forEach(function (c) { catCount[c] = (catCount[c] || 0) + 1; }); });
    if (obits.length) { catCount["Obituaries and Deaths"] = (catCount["Obituaries and Deaths"] || 0) + obits.length; }
    var catNames = Object.keys(catCount).sort();
    window.KHGN_CATEGORIES = catNames.map(function (c) { return { name: c, count: catCount[c] }; });
    if (catNames.length > 1) {
      var sc = el("div", "tc-scope"); sc.id = "tc-scopebox";
      var slab = el("label", "", "Search in:"); slab.setAttribute("for", "tc-scope");
      scopeSel = el("select"); scopeSel.id = "tc-scope";
      var o0 = el("option", "", "All stories"); o0.value = ""; scopeSel.appendChild(o0);
      catNames.forEach(function (c) { var o = el("option", "", c + " (" + catCount[c] + ")"); o.value = c; scopeSel.appendChild(o); });
      scopeAll = el("button", "", "Show all stories"); scopeAll.type = "button"; scopeAll.hidden = true;
      sc.appendChild(slab); sc.appendChild(scopeSel); sc.appendChild(scopeAll);
      var sb = main.querySelector(".tc-search");
      if (sb) { main.insertBefore(sc, sb.nextSibling); } else { main.appendChild(sc); }
    }

    var used = {}, feudMarked = false;
    if (arts.length) {
      var tocWrap = el("details", "tc-tocwrap"); tocWrap.id = "tc-tocwrap";
      var tocSum = el("summary"); tocHead = el("h3", "tc-h", "In This Edition"); tocSum.appendChild(tocHead); tocWrap.appendChild(tocSum);
      main.appendChild(tocWrap);
      var toc = el("ul", "tc-toc"); toc.id = "tc-list";
      arts.forEach(function (a) {
        var id = slug(a.title); while (used[id]) { id += "-2"; } used[id] = 1; a.id = id;
        var li = el("li"), link = el("a"); link.href = "#" + id;
        link.appendChild(document.createTextNode(a.title));
        if (a.place) { link.appendChild(el("span", "", a.place)); }
        if (a.category) { catsOf(a).forEach(function (c) { link.appendChild(el("span", "tc-cat", c)); }); }
        if (a.feud) { link.appendChild(el("span", "tc-cat tc-feud", "Feud: " + a.feud)); }
        if (a.event) { link.appendChild(el("span", "tc-cat tc-event", "Event: " + a.event)); }
        if (a.source) { link.appendChild(el("span", "", a.source)); }
        li.appendChild(link); toc.appendChild(li); a.tocItem = li;
      });
      tocWrap.appendChild(toc);
    }
    wrap.appendChild(main);

    arts.forEach(function (a) {
      var art = el("section"); art.appendChild(el("article"));
      var body = art.firstChild; body.id = a.id;
      if (a.category || a.feud || a.event) {
        var tags = el("p", "tc-tags");
        if (a.category) { catsOf(a).forEach(function (c) { tags.appendChild(el("span", "tc-cat", c)); }); }
        if (a.feud) { tags.appendChild(el("span", "tc-cat tc-feud", "Feud: " + a.feud)); }
        if (a.event) { tags.appendChild(el("span", "tc-cat tc-event", "Event: " + a.event)); }
        body.appendChild(tags);
      }
      body.appendChild(hl(el("h3"), a.title));
      if (a.place) { body.appendChild(hl(el("p", "tc-place"), a.place)); }
      if (a.source) { body.appendChild(el("p", "tc-src", (/^the /i.test(a.source) ? "From " : "From the ") + a.source)); }
      a.paras.forEach(function (p) {
        if (/^https?:\/\//i.test(a.photo) && /^\[photograph/i.test(p)) {
          var pp = el("p", "tc-p"), pa = el("a", "tc-photo", p + " \u2014 see the photograph"); pa.href = a.photo; pa.target = "_blank"; pa.rel = "noopener"; pp.appendChild(pa); body.appendChild(pp); return;
        }
        var kn = p.match(/^\[KHGN(?:, Inc\.)? note:\s*([\s\S]*?)\]?$/i);
        if (kn) { var np = el("p", "tc-note"); var nb = el("strong", "", "KHGN, Inc. note: "); np.appendChild(nb); np.appendChild(document.createTextNode(kn[1])); body.appendChild(np); return; }
        body.appendChild(hl(el("p", "tc-p"), p));
      });
      if (a.credit) { body.appendChild(creditLine(a.credit)); }
      var links = el("div", "tc-links");
      if (/^https?:\/\//i.test(a.link)) {
        var o = el("a", "", a.linklabel || "See the original newspaper page"); o.href = a.link; o.target = "_blank"; o.rel = "noopener"; links.appendChild(o);
      }
      if (/^https?:\/\//i.test(a.photo)) { var ph = el("a", "", "See the photograph"); ph.href = a.photo; ph.target = "_blank"; ph.rel = "noopener"; links.appendChild(ph); }
      var back = el("a", "", "Back to the list of articles"); back.href = arts.length ? "#tc-tocwrap" : "#town-crier"; links.appendChild(back);
      body.appendChild(links);
      if (!feudMarked && catsOf(a).some(function (c) { return /^feuds?$/i.test(c); })) { art.id = "tc-feuds"; feudMarked = true; }
      wrap.appendChild(art);
      items.push({ issue: a.issue, cat: catsOf(a)[0], cats: catsOf(a), box: art, toc: a.tocItem, text: (a.title + " " + a.place + " " + a.category + " " + a.feud + " " + a.event + " " + a.paras.join(" ")).toLowerCase() });
    });

    if (obits.length) {
      var os = el("section"); os.id = "tc-obituaries";
      os.appendChild(el("h3", "tc-h", "From the Obituary Columns"));
      var ol = el("ul", "tc-obits");
      obits.forEach(function (o) {
        var li = el("li");
        li.appendChild(hl(el("b"), o.name));
        if (o.date) { li.appendChild(el("span", "tc-date", o.date)); }
        if (o.text) { li.appendChild(hl(el("p", "tc-p"), o.text)); }
        if (o.source) { li.appendChild(el("span", "tc-osrc", "Source: " + o.source)); }
        if (o.credit) { li.appendChild(creditLine(o.credit)); }
        ol.appendChild(li);
        items.push({ issue: o.issue, cat: "Obituaries and Deaths", cats: ["Obituaries and Deaths"], box: li, toc: null, text: (o.name + " " + o.text).toLowerCase() });
      });
      os.appendChild(ol);
      wrap.appendChild(os);
      var oldObits = document.getElementById("obituaries");
      if (oldObits) { oldObits.hidden = true; }
    }

    /* place The Town Crier after the County Hub content, before the closing note */
    /* The Town Crier now has its own page (town-crier.html). The hub keeps
       it hidden, only for its data (the menus and the ticker use it). */
    window.KHGN_TC_ITEMS = arts.length + obits.length;
    wrap.hidden = true;
    var note = document.querySelector("body > .small-note");
    if (note) { note.parentNode.insertBefore(wrap, note); } else { document.body.appendChild(wrap); }

    /* The "On this page" bar (below) now links to The Town Crier. */

    /* ----- one filter for issue, category, and name search ----- */
    var obitBox = document.getElementById("tc-obituaries");
    function applyFilters(q) {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (!selIssue || it.issue === selIssue) && (!selCat || it.cats.indexOf(selCat) !== -1) && (!q || it.text.indexOf(q) !== -1);
        it.box.hidden = !ok; if (it.toc) { it.toc.hidden = !ok; }
        if (ok) { shown++; }
      });
      if (obitBox) { obitBox.hidden = !obitBox.querySelector(".tc-obits li:not([hidden])"); }
      var tocList = document.getElementById("tc-list");
      var tw0 = document.getElementById("tc-tocwrap");
      if (tw0) { var anyToc = tocList && tocList.querySelector("li:not([hidden])"); tw0.hidden = !anyToc; if (q && anyToc) { tw0.open = true; } }
      return shown;
    }
    function drawChips() {
      if (!chipBox) { return; }
      chipBox.innerHTML = "";
      chipBox.hidden = !selIssue;
      if (!selIssue) { return; }
      var cats = [];
      items.forEach(function (it) { if (!selIssue || it.issue === selIssue) { it.cats.forEach(function (c) { if (cats.indexOf(c) === -1) { cats.push(c); } }); } });
      if (selCat && cats.indexOf(selCat) === -1) { selCat = ""; }
      cats.sort();
      [""].concat(cats).forEach(function (c) {
        var b = el("button", "", c || "All categories"); b.type = "button";
        b.setAttribute("aria-pressed", String(c === selCat));
        b.addEventListener("click", function () { selCat = c; drawChips(); syncScope(); applyFilters(currentQuery()); });
        chipBox.appendChild(b);
      });
    }
    function currentQuery() { var f = document.getElementById("tc-find"); return f ? f.value.trim().toLowerCase() : ""; }
    function clearSearch() {
      var f = document.getElementById("tc-find"); if (!f || !f.value) { return; }
      f.value = ""; searchable.forEach(function (n) { n.innerHTML = esc(n.getAttribute("data-raw")); });
      if (status) { status.textContent = ""; } var nb = document.getElementById("tc-next"); if (nb) { nb.hidden = true; }
    }
    function setTocHead(key) {
      if (!tocHead) { return; }
      var tw = document.getElementById("tc-tocwrap");
      tocHead.textContent = key === OTHER ? "Stories from Other Newspapers" : key ? "In This Edition: " + issues[key].paper + ", " + niceDate(issues[key].date) : selCat ? "Stories in " + selCat : "List of all stories (" + arts.length + ")";
      if (tw) { tw.open = !!key || !!selCat; }
    }
    function selectIssue(key, scroll) {
      if (key && !issues[key] && !(key === OTHER && otherCount)) { key = ""; }
      selIssue = key; selCat = "";
      if (issueSel) { issueSel.value = key; }
      if (key) { clearSearch(); }
      if (issueHead) {
        issueHead.innerHTML = ""; issueHead.hidden = !key;
        if (key === OTHER) {
          issueHead.appendChild(el("h3", "", "Stories from Other Newspapers"));
          issueHead.appendChild(el("p", "", "Each story below has its own link to the original newspaper page."));
          var ob = el("div", "tc-issue-btns"), ab2 = el("button", "tc-allbtn", "Show all issues"); ab2.type = "button";
          ab2.addEventListener("click", function () { selectIssue("", false); if (issueSel) { issueSel.focus(); } });
          ob.appendChild(ab2); issueHead.appendChild(ob);
        } else if (key) {
          var is = issues[key];
          issueHead.appendChild(el("h3", "", is.paper + ", " + niceDate(is.date)));
          var btns = el("div", "tc-issue-btns");
          if (is.links) {
            var rd = el("a", "tc-read", wholePaper ? "Read this whole newspaper, page by page" : "Read the whole paper at the Library of Congress"); rd.href = is.links.read; rd.target = "_blank"; rd.rel = "noopener"; btns.appendChild(rd);
            var bw = el("a", "tc-browse", "Browse every issue on a calendar"); bw.href = is.links.browse; bw.target = "_blank"; bw.rel = "noopener"; btns.appendChild(bw);
          }
          var ab = el("button", "tc-allbtn", "Show all issues"); ab.type = "button";
          ab.addEventListener("click", function () { selectIssue("", false); if (issueSel) { issueSel.focus(); } });
          btns.appendChild(ab);
          if (wholePaper && is.links) { btns.appendChild(el("p", "tc-opens", "Opens at the Library of Congress, where you can zoom in and turn the pages.")); }
          issueHead.appendChild(btns);
          if (!is.count) { issueHead.appendChild(el("p", "tc-howto tc-howto-i", "Our volunteers have not transcribed stories from this issue yet. Use the button above to read the whole newspaper.")); }
        }
      }
      setTocHead(key);
      drawChips(); syncScope(); applyFilters(currentQuery());
      try {
        var base = location.pathname + location.search;
        history.replaceState(null, "", key ? base + "#issue=" + key : base);
      } catch (e) {}
      if (scroll && issueBox) {
        var goTo = function (smooth) {
          var target = key ? issueHead : issueBox, off = 12;
          /* leave room for the sticky site menu and the "On this page" bar */
          [".site-nav", ".kc-jump"].forEach(function (sel) {
            var n = document.querySelector(sel);
            if (n && /sticky|fixed/.test(getComputedStyle(n).position)) { off += n.getBoundingClientRect().height; }
          });
          window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - off, behavior: smooth ? "smooth" : "auto" });
        };
        goTo(true);
        /* the page can still be settling (banner, photos); scroll again once it has */
        setTimeout(function () { goTo(false); }, 900);
        if (document.readyState !== "complete") { window.addEventListener("load", function () { goTo(false); }, { once: true }); }
      }
    }
    if (issueSel) { issueSel.addEventListener("change", function () { selectIssue(this.value, false); }); }

    if (status) {
      document.getElementById("tc-find").addEventListener("input", function () {
        var q = this.value.trim().toLowerCase(), shown = 0, re = null;
        if (q && selIssue) {
          selIssue = ""; if (issueSel) { issueSel.value = ""; } if (issueHead) { issueHead.hidden = true; }
          syncScope(); setTocHead("");
          try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
          drawChips();
        }
        if (q) { re = new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"); }
        searchable.forEach(function (n) {
          var raw = n.getAttribute("data-raw");
          n.innerHTML = re ? esc(raw).replace(re, "<mark>$1</mark>") : esc(raw);
        });
        shown = applyFilters(q);
        var inCat = selCat ? " in " + selCat : "";
        status.textContent = q ? (shown ? shown + (shown === 1 ? " item" : " items") + inCat + (shown === 1 ? " mentions" : " mention") + " “" + this.value.trim() + ".” Press Enter or the button to go to each mention." : "No items" + inCat + " mention “" + this.value.trim() + ".”" + (selCat ? " Try Search in: All stories." : "")) : (selCat ? scopeMsg() : "");
        cur = -1;
        document.getElementById("tc-next").hidden = !(q && shown);
      });
      /* step through the highlighted mentions, one at a time */
      var cur = -1;
      function goNext() {
        var marks = Array.prototype.filter.call(document.querySelectorAll("#town-crier mark"), function (m) { return m.offsetParent !== null; });
        if (!marks.length) { return; }
        marks.forEach(function (m) { m.classList.remove("tc-current"); });
        cur = (cur + 1) % marks.length;
        var m = marks[cur];
        m.classList.add("tc-current");
        m.scrollIntoView({ behavior: "smooth", block: "center" });
        var q = document.getElementById("tc-find").value.trim();
        status.textContent = "Mention " + (cur + 1) + " of " + marks.length + " for “" + q + ".” " + (cur + 1 === marks.length ? (marks.length > 1 ? "That's the last one. Press Enter to start over at the first." : "That's the only one.") : "Press Enter or the button for the next one.");
      }
      document.getElementById("tc-next").addEventListener("click", goNext);
      document.getElementById("tc-find").addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); goNext(); }
      });
    }

    function scopeMsg() {
      var n = items.filter(function (it) { return it.cats.indexOf(selCat) !== -1; }).length;
      return "Showing " + n + (n === 1 ? " story" : " stories") + " in " + selCat + ". Type a name above to search only these.";
    }
    function syncScope() {
      if (scopeSel) { scopeSel.value = (!selIssue && selCat) ? selCat : ""; }
      if (scopeAll) { scopeAll.hidden = !(!selIssue && selCat); }
    }
    function showCategory(c, scroll) {
      selIssue = ""; selCat = c || "";
      if (issueSel) { issueSel.value = ""; } if (issueHead) { issueHead.hidden = true; }
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
      drawChips(); syncScope(); setTocHead("");
      applyFilters(currentQuery());
      if (status) { var f0 = document.getElementById("tc-find"); status.textContent = selCat && !(f0 && f0.value.trim()) ? scopeMsg() : (selCat ? status.textContent : ""); }
      if (scroll) {
        var box = document.getElementById("tc-searchbox") || document.getElementById("tc-scopebox");
        if (box) { box.scrollIntoView({ behavior: "smooth", block: "start" }); }
        var f = document.getElementById("tc-find");
        if (f) { setTimeout(function () { f.focus({ preventScroll: true }); }, 400); }
      }
    }
    if (scopeSel) {
      scopeSel.addEventListener("change", function () {
        var q = currentQuery();
        showCategory(this.value, false);
        var f = document.getElementById("tc-find");
        if (q && f) { f.dispatchEvent(new Event("input")); }
      });
      scopeAll.addEventListener("click", function () { showCategory("", false); var f = document.getElementById("tc-find"); if (f && f.value) { f.dispatchEvent(new Event("input")); } scopeSel.focus(); });
    }
    window.KHGN_SHOW_CATEGORY = function (c) { showCategory(c, true); var f = document.getElementById("tc-find"); if (f && f.value) { f.dispatchEvent(new Event("input")); } };

    drawChips(); setTocHead("");
    function fromHash(scroll) {
      var m = location.hash.match(/^#issue=([a-z0-9-]+)$/i);
      if (m) { selectIssue(m[1].toLowerCase(), scroll); return true; }
      return false;
    }
    if (!fromHash(true) && location.hash && /^#(town-crier|tc-)/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) { target.scrollIntoView(); }
    }
    window.addEventListener("hashchange", function () { fromHash(true); });

    /* share the 3 newest stories (by newspaper date) with the county ticker */
    var dated = arts.map(function (a, i) { return { title: a.title, id: a.id, date: /^\d{4}-\d{2}-\d{2}/.test(a.date) ? a.date.slice(0, 10) : "", i: i }; });
    dated.sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : y.i - x.i; });
    window.KHGN_STORIES = dated.slice(0, 3);
    try { document.dispatchEvent(new CustomEvent("khgn:stories", { detail: window.KHGN_STORIES })); } catch (e) {}

    /* share the issue list with the county ticker */
    window.KHGN_ISSUES = issueOrder.map(function (k) { var is = issues[k]; return { key: k, paper: is.paper, date: is.date, label: niceDate(is.date), count: is.count, browse: is.links ? is.links.browse : "" }; });
    try { document.dispatchEvent(new CustomEvent("khgn:issues", { detail: window.KHGN_ISSUES })); } catch (e) {}
  }

  function init() {
    if (!document.body.hasAttribute("data-county-ticker") || window.KHGN_TOWN_CRIER) { return; }
    window.KHGN_TOWN_CRIER = true;
    var obitBox = document.getElementById("obituaries");
    var obitSrc = (obitBox && obitBox.getAttribute("data-src")) || "obituaries.txt";
    /* the statewide hub keeps no obituaries or issues list, so it does not look for those files */
    var sw = document.body.hasAttribute("data-statewide");
    Promise.all([getText("news.txt"), sw ? Promise.resolve("") : getText(obitSrc), getText("other-news.txt"), sw ? Promise.resolve("") : getText("issues.txt")]).then(function (r) {
      var others = parseNews(r[2]); others.forEach(function (a) { a.other = true; });
      var arts = parseNews(r[0]).concat(others), obits = parseObits(r[1]), extra = parseIssues(r[3]);
      if (arts.length || obits.length || extra.length) { build(arts, obits, extra); }
      if (!arts.length && !sw) { noStories(); }
    });
  }

  /* A county with no Town Crier stories yet: tell the ticker, and show a box asking for volunteers.
     It goes away by itself once the county has its first story. */
  function noStories() {
    window.KHGN_STORIES = [];
    try { document.dispatchEvent(new CustomEvent("khgn:stories", { detail: [] })); } catch (e) {}
    if (document.getElementById("khgn-nostories")) { return; }
    var cn = document.body.getAttribute("data-county-ticker") || "this county";
    var st = el("style"); st.textContent = [
      "#khgn-nostories{max-width:1100px;margin:18px auto;box-sizing:border-box;background:#1C140F;color:#EDE0C8;border:2px solid #D4AF6A;border-radius:12px;padding:16px 20px;font-size:18px;line-height:1.55}",
      "#khgn-nostories h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:26px;margin:0 0 6px}",
      "#khgn-nostories p{margin:0 0 12px;color:#EDE0C8}",
      "#khgn-nostories .ns-btns{display:flex;flex-wrap:wrap;gap:10px}",
      "#khgn-nostories .ns-btns a{display:inline-block;background:#D4AF6A;color:#1C140F;font-weight:800;text-decoration:none;padding:11px 16px;border-radius:8px;font-size:18px}",
      "#khgn-nostories .ns-btns a:focus-visible,#khgn-nostories .ns-btns a:hover{background:#F6D57A;outline:3px solid #FFF6E6}",
      "@media (max-width:640px){#khgn-nostories{margin:14px 10px}#khgn-nostories .ns-btns a{flex:1 1 100%;text-align:center}}"
    ].join("\n"); document.head.appendChild(st);
    var box = el("section"); box.id = "khgn-nostories"; box.setAttribute("aria-labelledby", "khgn-nostories-h");
    var h = el("h2", "", "No stories yet for " + cn); h.id = "khgn-nostories-h"; box.appendChild(h);
    box.appendChild(el("p", "", "The Town Crier needs volunteers to transcribe this county\u2019s newspapers that are at least 100 years old. It\u2019s free, and training is provided."));
    var bt = el("div", "ns-btns");
    [["Ask about volunteering", "/volunteer-form.html"], ["How to write for the Town Crier", "/writing-for-the-town-crier.html"], ["Start the Tipple Trial", "/tipple-trial.html"]].forEach(function (x) {
      var a = el("a", "", x[0]); a.href = x[1]; bt.appendChild(a);
    });
    box.appendChild(bt);
    var tries = 0;
    (function place() {
      var front = document.querySelector(".kc-front") || document.querySelector(".kc-jump");
      if (front && front.parentNode) { front.parentNode.insertBefore(box, front.nextSibling); return; }
      if (++tries < 25) { setTimeout(place, 200); return; }
      var note = document.querySelector("body > .small-note");
      if (note) { note.parentNode.insertBefore(box, note); } else { document.body.appendChild(box); }
    })();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();

/* ==================================================================
   KHGN, Inc. — Seasonal county banner
   ------------------------------------------------------------------
   Each county folder may hold up to four banners:
       banner-fall.webp    (shows about Sept. 22 to Dec. 20)
       banner-winter.webp  (about Dec. 21 to March 19)
       banner-spring.webp  (about March 20 to June 20)
       banner-summer.webp  (about June 21 to Sept. 21)
   The page shows the current season's banner. If that one is not
   uploaded yet, it shows the most recent earlier season instead.
   A county with no banner files looks exactly as before.
   ================================================================== */
(function () {
  "use strict";
  var ORDER = ["winter", "spring", "summer", "fall"];
  function currentSeason(d) {
    var md = (d.getMonth() + 1) * 100 + d.getDate();
    if (md >= 1221 || md < 320) { return "winter"; }
    if (md < 621) { return "spring"; }
    if (md < 922) { return "summer"; }
    return "fall";
  }
  function init() {
    var county = document.body.getAttribute("data-county-ticker");
    var h1 = document.querySelector("h1");
    if (!county || !h1 || document.querySelector(".kc-banner")) { return; }
    var start = ORDER.indexOf(currentSeason(new Date()));
    var tries = [0, 1, 2, 3].map(function (k) { return ORDER[(start - k + 4) % 4]; });
    var style = document.createElement("style");
    style.textContent = ".kc-banner{margin:6px 0 18px}.kc-banner img{display:block;width:100%;height:auto;aspect-ratio:1200/626;border-radius:10px;border:1px solid #4A392A;background:#1C140F}.kc-banner figcaption{font-size:14px;font-style:italic;color:#E0D0AC;margin-top:6px;text-align:right}";
    document.head.appendChild(style);
    var fig = document.createElement("figure"); fig.className = "kc-banner";
    var img = document.createElement("img");
    img.width = 1200; img.height = 626; img.decoding = "async";
    var cap = document.createElement("figcaption");
    cap.textContent = "Banner created with the help of AI, with human review.";
    fig.appendChild(img); fig.appendChild(cap);
    var i = 0;
    function next() {
      if (i >= tries.length) { if (fig.parentNode) { fig.parentNode.removeChild(fig); } return; }
      var s = tries[i++];
      img.alt = county + ", Kentucky History and Genealogy Network, Inc., " + s + " banner";
      img.src = "banner-" + s + ".webp";
    }
    img.addEventListener("error", next);
    h1.parentNode.insertBefore(fig, h1);
    next();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();

/* ==================================================================
   KHGN, Inc. — County Hub navigation bar
   ------------------------------------------------------------------
   One bar under the county name holds everything for getting around:
     * Page sections: At a Glance, Getting Started, Photographs,
       The Town Crier, Feuds, Obituaries, Events, Neighboring Counties.
       A button only appears when that section is on the page.
     * The county's Facebook group (taken from the page's Facebook tab).
     * "More": Research Help, About KHGN, Inc., and any other tabs the
       page had (such as a game). Help and About open a panel just below
       the bar, without leaving the page.
   The page's old row of tabs is hidden once its links are in the bar.
   A short line under the county name says KHGN, Inc. is independent of
   local societies, with a link that opens the About panel.

   SHARED WORDING (main folder, plain text, edit once for all hubs):
     research-help.txt   the Research Help panel
     about-khgn.txt      the About panel; its "Short:" line is the
                         line shown under the county name
   In those files: "## " starts a heading, "- " starts a bullet, a blank
   line starts a new paragraph, lines starting with # are notes.
   {county} and {seat} are filled in for each hub, and a line reading
   just {records} is replaced by the county's list of where to find records.
   If a file is missing, built-in wording is used instead.
   On larger screens the bar stays under the site menu while scrolling;
   on phones it scrolls sideways and moves with the page.
   ================================================================== */
(function () {
  "use strict";
  var SECTIONS = [
    { id: "about", label: "At a Glance" },
    { id: "getting-started", label: "Getting Started" },
    { id: "photos", label: "Photographs" },
    { id: "town-crier", label: "The Town Crier" },
    { id: "tc-feuds", label: "Feuds" },
    { id: "tc-obituaries", label: "Obituaries" },
    { id: "events", label: "Events" },
    { id: "neighbors", label: "Neighboring Counties" }
  ];
  var DEFAULT_HELP = [
    "## How to use this page",
    "- Use the buttons in this bar to jump to each part of the page.",
    "- In The Town Crier, pick a newspaper issue, or search for a name. Choose \"Read the whole paper\" to turn the pages of the original at the Library of Congress.",
    "- To find a name or word anywhere on this page, press Ctrl + F (on a Mac, Command + F). On a phone, open your browser's menu and choose Find in page.",
    "",
    "## Where to find the records for {county}",
    "{records}",
    "",
    "## Reading old newspapers",
    "- Old newspapers can contain mistakes in names, dates, ages, and places. Spellings changed often.",
    "- Use what you find as a clue, then confirm it in the official records."
  ].join("\n");
  var DEFAULT_ABOUT = [
    "Short: Independent of local historical and genealogical societies.",
    "## About KHGN, Inc.",
    "KHGN, Inc. (Kentucky History and Genealogy Network, Inc.) is a 501(c)(3) nonprofit. It is independent of, and not affiliated with, any county historical or genealogical society. We encourage you to visit your local society and library, and to take part in their programs.",
    "",
    "Our research is free. Volunteers transcribe items from public records and newspapers at least 100 years old, list the source for each one, and link to the original wherever we can."
  ].join("\n");

  var CATS = ["photos", "tc-feuds", "tc-obituaries", "getting-started", "events"];
  var bar, list, panel, menus, helpBtn = null, opener = null, drop = null, sig = "", spy = null, helpText = null, aboutText = null, societies = null, papers = null, districts = null, guides = null, maps = null, mapLegend = null, papersTitle = "", papersNotes = [], tabLinks = [], fbLink = null, fbMore = [], hubsLink = null, nbrFb = null, here = {}, front = null, frontSub = null, warn = null, stash = null, crierPlaced = false, hashDone = false;

  function addStyle() {
    var css = [
      ".kc-jump{position:relative;background:#1C140F;border:1px solid #4A392A;border-radius:12px;padding:8px 10px;margin:0 0 14px;z-index:900}",
      "@media (min-width:701px){.kc-jump{position:sticky;top:var(--kc-nav-h,68px)}}",
      ".kc-row{display:flex;align-items:center;gap:8px}",
      ".kc-jump ul.kc-list{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:7px;flex:1 1 auto;min-width:0}",
      "@media (max-width:700px){.kc-jump ul.kc-list{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kc-jump ul.kc-list>li{min-width:0}.kc-jump ul.kc-list a,.kc-jump ul.kc-list button.kc-b{width:100%;justify-content:center;padding:8px 8px;font-size:16px}.kc-menu{min-width:0;width:calc(100% - 4px)}}",
      ".kc-jump ul.kc-list li{flex-shrink:0}",
      ".kc-jump a,.kc-jump button.kc-b{display:inline-flex;align-items:center;min-height:46px;padding:8px 13px;border-radius:999px;border:2px solid #B08D57;color:#EDE0C8;background:transparent;text-decoration:none;font:700 16px 'Public Sans',Arial,sans-serif;cursor:pointer;white-space:nowrap}",
      ".kc-jump a:hover,.kc-jump button.kc-b:hover{background:#3A2C20;color:#D4AF6A}",
      ".kc-jump a[aria-current='true']{background:#D4AF6A;border-color:#D4AF6A;color:#1C140F}",
      ".kc-jump a.kc-tc,.kc-jump button.kc-b.kc-tc{border-color:#A63D2F}",
      ".kc-jump button.kc-b.kc-tc.kc-here,.kc-jump button.kc-b.kc-tc[aria-expanded='true']{background:#A63D2F;border-color:#A63D2F;color:#fff}",
      ".kc-jump a.kc-tc[aria-current='true']{background:#A63D2F;border-color:#A63D2F;color:#fff}",
      ".kc-jump a.kc-feud{border-color:#7A2418}",
      ".kc-jump a.kc-feud[aria-current='true']{background:#7A2418;border-color:#7A2418;color:#fff}",
      ".kc-jump a.kc-fb,.kc-jump button.kc-b.kc-fb{background:#2F5F8A;border-color:#2F5F8A;color:#fff}",
      ".kc-jump a.kc-search{background:#D4AF6A;border-color:#D4AF6A;color:#1C140F}",
      ".kc-jump a.kc-search:hover{background:#E0BE7E;color:#1C140F}",
      ".kc-jump a.kc-fb:hover,.kc-jump button.kc-b.kc-fb:hover{background:#3B72A3;color:#fff}",
      ".kc-jump button.kc-b.kc-here{background:#D4AF6A;border-color:#D4AF6A;color:#1C140F}",
      ".kc-menu .kc-sep{border-top:1px solid #4A392A;margin:6px 4px}",
      ".kc-menu .kc-note{padding:8px 12px;color:#E0D0AC;font-size:16px}",
      ".kc-jump button.kc-b[aria-expanded='true']{background:#D4AF6A;border-color:#D4AF6A;color:#1C140F}",
      ".kc-menu{position:absolute;max-height:70vh;overflow:auto;background:#1C140F;border:2px solid #B08D57;border-radius:10px;padding:6px;min-width:230px;z-index:950;box-shadow:0 8px 24px rgba(0,0,0,.45)}",
      ".kc-menu a,.kc-menu button{display:flex;width:100%;min-height:46px;align-items:center;padding:8px 12px;border:0;border-radius:6px;background:transparent;color:#EDE0C8;font:700 17px 'Public Sans',Arial,sans-serif;text-align:left;text-decoration:none;cursor:pointer}",
      ".kc-menu a:hover,.kc-menu button:hover,.kc-menu a:focus-visible,.kc-menu button:focus-visible{background:#3A2C20;color:#D4AF6A;outline:none}",
      ".kc-panel{margin:10px 2px 2px;padding:14px 16px;background:#2B211A;border:1px solid #4A392A;border-radius:10px;color:#EDE0C8;max-height:60vh;overflow:auto}",
      ".kc-panel h3{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:21px;margin:12px 0 6px}",
      ".kc-panel h3:first-child{margin-top:0}",
      ".kc-panel p{margin:0 0 10px;font-size:17px;line-height:1.6}",
      ".kc-panel ul{margin:0 0 10px;padding-left:22px;display:block}",
      ".kc-panel li{margin-bottom:6px;font-size:17px;line-height:1.5;white-space:normal}",
      ".kc-panel a{color:#E8C886;font-weight:700}",
      ".kc-panel ul.kc-papers{list-style:none;padding-left:0}",
      ".kc-panel summary.kc-allsoc{cursor:pointer;display:inline-block;min-height:44px;line-height:44px;padding:0 16px;margin:4px 0 10px;border:2px solid #B08D57;border-radius:999px;font-weight:700;color:#EDE0C8}",
      ".kc-panel h4{color:#D4AF6A;font-size:18px;margin:10px 0 4px}",
      ".kc-panel ul.kc-papers li{margin-bottom:10px}",
      ".kc-panel .kc-has{display:inline-block;margin-left:6px;padding:1px 10px;border-radius:999px;background:#D4AF6A;color:#1C140F;font-size:14px;font-weight:700}",
      ".kc-panel .kc-gsum{font-weight:700;color:#E0D0AC}",
      ".kc-panel .kc-gnote{font-size:15px;color:#C9B994}",
      ".kc-panel ul.kc-years{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}",
      ".kc-panel ul.kc-years li{margin:0}",
      ".kc-panel ul.kc-years a{display:block;text-align:center;white-space:normal;overflow-wrap:anywhere;padding:12px 6px;border:2px solid #D4AF6A;border-radius:10px;text-decoration:none;font-size:19px}",
      ".kc-panel ul.kc-years a:hover{background:#3A2C20}",
      ".kc-panel ul.kc-years.kc-one{grid-template-columns:minmax(0,max-content);max-width:100%}",
      ".kc-panel ul.kc-years.kc-one a{padding:12px 20px;white-space:normal}",
      ".kc-panel .kc-pick{border-left:4px solid #D4AF6A;background:#1C140F;padding:8px 14px;margin:0 0 12px}",
      ".kc-panel .kc-pick p{margin:4px 0}",
      ".kc-panel ol{margin:0 0 10px;padding-left:24px}",
      ".kc-panel .kc-ns label,.kc-panel .kc-ns legend{display:block;font-weight:700;font-size:17px;margin:10px 0 4px;color:#EDE0C8}",
      ".kc-panel .kc-ns input[type=text],.kc-panel .kc-ns input[type=number],.kc-panel .kc-ns select{width:100%;max-width:420px;min-height:44px;font:17px 'Public Sans',Arial,sans-serif;padding:6px 10px;border-radius:8px;border:2px solid #B08D57;background:#1C140F;color:#EDE0C8;box-sizing:border-box}",
      ".kc-panel .kc-ns input[type=number]{width:120px}",
      ".kc-panel .kc-ns fieldset{border:0;padding:0;margin:0}",
      ".kc-panel .kc-ns .kc-radio{display:flex;align-items:center;gap:8px;font-weight:400;margin:4px 0;min-height:36px}",
      ".kc-panel .kc-ns .kc-radio input{width:22px;height:22px;accent-color:#D4AF6A}",
      ".kc-panel .kc-ns .kc-yrs{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end}",
      ".kc-panel .kc-ns .kc-yrs label{margin-top:0}",
      ".kc-panel .kc-ns button[type=submit]{min-height:48px;padding:8px 22px;border-radius:8px;border:2px solid #D4AF6A;background:#D4AF6A;color:#1C140F;font:700 18px 'Public Sans',Arial,sans-serif;cursor:pointer;margin:14px 0 6px}",
      ".kc-panel .kc-ns .kc-hint{font-size:15px;color:#C9B994;margin:2px 0 0}",
      ".kc-panel ol li{margin-bottom:6px;font-size:17px;line-height:1.5}",
      ".kc-panel .kc-close{min-height:44px;padding:6px 14px;border-radius:8px;border:2px solid #B08D57;background:transparent;color:#EDE0C8;font:700 16px 'Public Sans',Arial,sans-serif;cursor:pointer;margin-top:4px}",
      ".kc-jump a:focus-visible,.kc-jump button:focus-visible{outline:3px solid #D4AF6A;outline-offset:2px}",
      ".kc-indep{font-size:16px;color:#E0D0AC;margin:-4px 0 14px}",
      ".kc-front{text-align:center;background:#1C140F;border:2px solid #B08D57;border-radius:12px;padding:24px 20px 20px;margin:0 0 12px}",
      ".kc-front h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:clamp(34px,7vw,52px);margin:0;line-height:1.1}",
      ".kc-front .kc-hear{font-family:'Rye',Georgia,serif;color:#EDE0C8;font-size:clamp(19px,3.6vw,24px);margin:10px 0 6px}",
      ".kc-front .kc-fsub{color:#E0D0AC;font-size:17px;margin:0}",
      ".kc-warn{margin:2px 2px 10px;padding:8px 12px;border-left:4px solid #A63D2F;background:#2B211A;border-radius:6px;color:#EDE0C8;font-size:16px;line-height:1.5}",
      ".kc-warn b{color:#F0B8A8}",
      ".kc-jump.kc-stuck .kc-warn{display:none}",
      ".kc-panel[data-kind='glance'] #about,.kc-panel[data-kind='photos'] #photos{margin:0 0 10px}",
      ".kc-indep button{background:none;border:0;padding:0 2px;color:#D4AF6A;font:700 16px 'Public Sans',Arial,sans-serif;text-decoration:underline;cursor:pointer}",
      "body section[id],#town-crier,#town-crier article,#tc-read,#tc-searchbox{scroll-margin-top:var(--kc-offset,150px)}"
    ].join("");
    var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
  }

  function visible(node) { return node && !node.hidden && node.offsetParent !== null; }
  function getText(url) { return khgnHasFile(url).then(function (ok) { return ok ? fetch(url, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }) : ""; }); }

  function countyInfo() {
    var county = document.body.getAttribute("data-county-ticker") || "this county";
    var seat = "";
    document.querySelectorAll(".fact").forEach(function (f) {
      var b = f.querySelector("b");
      if (b && /county seat/i.test(b.textContent)) { seat = f.textContent.replace(b.textContent, "").trim(); }
    });
    return { county: county, seat: seat };
  }
  function recordsList(info) {
    var at = info.seat ? (/ and /.test(info.seat) ? " at the courthouses in " + info.seat : " at the courthouse in " + info.seat) : " at the county courthouse";
    var ul = document.createElement("ul");
    [
      ["Marriages, deeds, and wills: ", "the County Clerk’s office" + at],
      ["Court cases and divorces: ", "the Circuit Court Clerk’s office" + at],
      ["Birth and death certificates, 1911 and later: ", "the Kentucky Office of Vital Statistics"],
      ["Older records and microfilm: ", "the Kentucky Department for Libraries and Archives (KDLA)"],
      ["Land grants and patents: ", "the Kentucky Land Office, Kentucky Secretary of State"],
      ["If the courthouse burned, or the county formed later: ", "check the parent and neighboring counties too"]
    ].forEach(function (r) { var li = document.createElement("li"), b = document.createElement("b"); b.textContent = r[0]; li.appendChild(b); li.appendChild(document.createTextNode(r[1])); ul.appendChild(li); });
    return ul;
  }

  /* turn the plain-text wording into page content */
  function renderText(text, box) {
    var info = countyInfo(), para = [], ul = null;
    function fill(t) { return t.replace(/\{county\}/g, info.county).replace(/\{seat\}/g, info.seat || "the county seat"); }
    function flushPara() { if (para.length) { var p = document.createElement("p"); p.textContent = fill(para.join(" ")); box.appendChild(p); para = []; } }
    function flushList() { ul = null; }
    text.split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (line.charAt(0) === "#" && line.indexOf("## ") !== 0) { return; }
      if (/^short:/i.test(line)) { return; }
      if (!line) { flushPara(); flushList(); return; }
      if (line === "{records}") { flushPara(); flushList(); box.appendChild(recordsList(info)); return; }
      if (line === "{societies}") { flushPara(); flushList(); box.appendChild(societiesList(info)); return; }
      if (line.indexOf("## ") === 0) { flushPara(); flushList(); var h = document.createElement("h3"); h.textContent = fill(line.slice(3)); box.appendChild(h); return; }
      if (line.indexOf("- ") === 0) { flushPara(); if (!ul) { ul = document.createElement("ul"); box.appendChild(ul); } var li = document.createElement("li"); li.textContent = fill(line.slice(2)); ul.appendChild(li); return; }
      flushList(); para.push(line);
    });
    flushPara();
  }
  /* local societies for this county, from the shared societies.txt */
  function hubSlug() { var m = location.pathname.match(/\/counties\/([^\/]+)/i); return m ? m[1].toLowerCase() : ""; }
  function parseSocieties(t) {
    var out = [];
    t.split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var f = line.split("|").map(function (x) { return x.trim(); });
      if (f.length >= 2 && f[0] && f[1]) { out.push({ county: f[0].toLowerCase().replace(/\s+county$/, "").replace(/\s+/g, "-"), name: f[1], url: f[2] || "", note: f[3] || "" }); }
    });
    return out;
  }
  function societyItems(list) {
    var ul = document.createElement("ul");
    list.forEach(function (x) {
      var li = document.createElement("li");
      if (/^https?:\/\//i.test(x.url)) {
        var a = document.createElement("a"); a.href = x.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = x.name;
        a.setAttribute("aria-label", x.name + " (opens their website in a new tab)");
        li.appendChild(a);
      } else { var b = document.createElement("b"); b.textContent = x.name; li.appendChild(b); }
      if (x.note) { li.appendChild(document.createTextNode(". " + x.note)); }
      ul.appendChild(li);
    });
    return ul;
  }
  /* district Facebook groups for this county, from the shared districts.txt:
       Group name | Facebook link | County, County, County            */
  function parseDistricts(t) {
    var out = [];
    t.split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var f = line.split("|").map(function (x) { return x.trim(); });
      if (f.length < 3 || !f[0] || !/^https?:\/\//i.test(f[1])) { return; }
      var cs = f[2].split(",").map(function (c) { return c.trim().toLowerCase().replace(/\s+county$/, "").replace(/\s+/g, "-"); }).filter(Boolean);
      out.push({ name: f[0], url: f[1], counties: cs });
    });
    return out;
  }
  function myDistricts() { var slug = hubSlug(); return (districts || []).filter(function (d) { return d.counties.indexOf(slug) !== -1; }); }
  function countyLabel(slug) { return slug.split("-").map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(" ") + " County"; }
  function societiesList(info) {
    var slug = hubSlug(), all = societies || [], box = document.createElement("div");
    var mine = all.filter(function (x) { return x.county === slug; });
    if (mine.length) { box.appendChild(societyItems(mine)); }
    else {
      var p = document.createElement("p");
      p.textContent = "We have not listed a society for " + info.county + " yet. If you know of one, please let us know.";
      box.appendChild(p);
    }
    var others = all.filter(function (x) { return x.county !== slug; });
    if (others.length) {
      var d = document.createElement("details"), sm = document.createElement("summary");
      sm.textContent = "See societies in all counties"; sm.className = "kc-allsoc";
      d.appendChild(sm);
      var order = [], by = {};
      all.forEach(function (x) { if (!by[x.county]) { by[x.county] = []; order.push(x.county); } by[x.county].push(x); });
      order.sort().forEach(function (c) {
        var h = document.createElement("h4"); h.textContent = countyLabel(c); d.appendChild(h);
        d.appendChild(societyItems(by[c]));
      });
      box.appendChild(d);
    }
    return box;
  }

  function shortLine(text) { var m = (text || "").match(/^\s*short:\s*(.+)$/im); return m ? m[1].trim() : ""; }

  function tagNeighbors() {
    if (document.getElementById("neighbors")) { return; }
    var hs = document.querySelectorAll("section > h2");
    for (var i = 0; i < hs.length; i++) {
      if (/neighbou?ring counties/i.test(hs[i].textContent) && !hs[i].parentNode.id) { hs[i].parentNode.id = "neighbors"; return; }
    }
  }

  function offsets() {
    var nav = document.querySelector(".site-nav");
    var navH = nav ? nav.offsetHeight : 0;
    var pinned = window.matchMedia("(min-width:701px)").matches;
    var barH = pinned && bar ? bar.querySelector(".kc-row").offsetHeight + 18 : 0;
    document.documentElement.style.setProperty("--kc-nav-h", navH + "px");
    document.documentElement.style.setProperty("--kc-offset", (navH + barH + 16) + "px");
  }

  function openPanel(kind, from) {
    var same = panel.getAttribute("data-kind") === kind && !panel.hidden;
    closeDrop();
    if (same) { closePanel(); return; }
    opener = from || helpBtn;
    unstash();
    panel.innerHTML = ""; panel.setAttribute("data-kind", kind); panel.hidden = false;
    var gm = /^guide:(\d+)$/.exec(kind);
    var mm = /^map:(\d+)$/.exec(kind);
    if (kind === "glance" || kind === "photos") { var sec = document.getElementById(kind === "glance" ? "about" : "photos"); if (sec) { panel.appendChild(sec); } }
    else if (gm) { renderGuide(panel, guides[Number(gm[1])]); }
    else if (mm) { renderMapGuide(panel, maps[Number(mm[1])]); }
    else if (kind === "papers") { renderPapers(panel); }
    else if (RESEARCH[kind]) { researchInto(panel, kind); }
    else { renderText(kind === "help" ? (helpText || DEFAULT_HELP) : (aboutText || DEFAULT_ABOUT), panel); }
    var c = document.createElement("button"); c.type = "button"; c.className = "kc-close"; c.textContent = "Close";
    c.addEventListener("click", function () { closePanel(); if (opener) { opener.focus(); } });
    panel.appendChild(c);
    panel.setAttribute("aria-label", kind === "glance" ? countyName() + " at a Glance" : kind === "photos" ? "Photographs" : kind === "help" ? "Research Help" : kind === "papers" ? (papersTitle || "Newspapers") : kind === "locphotos" ? "Photos at the Library of Congress" : kind === "newssearch" ? "Search the Newspapers at the Library of Congress" : kind === "civilwar" ? "Civil War Soldier Photos" : kind === "uss" ? "Battleship USS Kentucky" : kind === "courts" ? "Kentucky Court Cases" : kind === "milland" ? "Military Land Grants" : kind === "freedmen" ? "Freedmen's Bureau Records" : kind === "nara" ? "The National Archives" : kind === "roadmaps" ? "Old County Road Maps" : kind === "abmc" ? "Soldiers Buried Overseas" : kind === "topo" ? "Old Survey Maps" : kind === "congress" ? "Kentucky in the Records of Congress" : kind === "kymaps" ? "Kentucky Maps at the Library of Congress" : kind === "training" ? "KHGN Training: the Tipple Trial" : gm ? (guides[Number(gm[1])].paper + " reading guide") : mm ? (maps[Number(mm[1])].paper + " town map guide") : "About KHGN, Inc.");
    if (helpBtn) { helpBtn.setAttribute("aria-expanded", String(kind === "help")); }
    panel.focus(); offsets();
  }
  /* ---- the county's newspapers (newspapers.txt), oldest first ---- */
  function parsePapers(t) {
    var out = [];
    t.split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var m = line.match(/^title:\s*(.+)$/i); if (m) { papersTitle = m[1]; return; }
      m = line.match(/^note:\s*(.+)$/i); if (m) { papersNotes.push(m[1]); return; }
      var f = line.split("|").map(function (x) { return x.trim(); });
      if (f.length >= 4 && /^[a-z]{1,3}\d{6,}$/i.test(f[3])) {
        out.push({ name: f[0], town: f[1], years: f[2], lccn: f[3].toLowerCase(), online: f[4] || "" });
      }
    });
    return out;
  }
  /* ---- KHGN reading guides (guide.txt): one paper per block, blocks separated by --- ----
       Paper: Breathitt County News
       Place: Jackson, Kentucky
       Summary: Weekly. Issues online 1903 to 1909.
       LCCN: sn86069667
       ## About this newspaper
       Plain lines are paragraphs. "- " lines are bullets.
       Year: 1903 | https://www.loc.gov/resource/sn86069667/1903-05-29/ed-1/?sp=1
       Pick: September 18, 1903: "Fifty Shots Exchanged" | One-line description
       PickLink: Read our transcription | https://khgn-inc.org/counties/breathitt/#town-crier
  */
  function parseGuides(t) {
    var out = [], g = null, sec = null;
    function start() { g = { paper: "", place: "", summary: "", lccn: "", sections: [], years: [], picks: [] }; sec = null; }
    t.split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (line.charAt(0) === "#" && line.indexOf("## ") !== 0) { return; }
      if (/^-{3,}$/.test(line)) { if (g && g.paper) { out.push(g); } g = null; return; }
      if (!line) { if (sec) { sec.items.push({ br: true }); } return; }
      if (!g) { start(); }
      var m = line.match(/^(Paper|Place|Summary|LCCN):\s*(.+)$/i);
      if (m) { g[m[1].toLowerCase()] = m[2].trim(); return; }
      m = line.match(/^Year:\s*(\d{4})\s*\|\s*(https?:\/\/\S+)$/i);
      if (m) { g.years.push({ year: m[1], url: m[2] }); return; }
      m = line.match(/^Pick:\s*(.+)$/i);
      if (m) { var pp = m[1].split("|"); g.picks.push({ title: pp[0].trim(), text: (pp[1] || "").trim(), links: [] }); return; }
      m = line.match(/^PickLink:\s*(.+?)\s*\|\s*(https?:\/\/\S+)$/i);
      if (m) { if (g.picks.length) { g.picks[g.picks.length - 1].links.push({ label: m[1], url: m[2] }); } return; }
      if (line.indexOf("## ") === 0) { sec = { head: line.slice(3), items: [] }; g.sections.push(sec); return; }
      if (!sec) { sec = { head: "", items: [] }; g.sections.push(sec); }
      sec.items.push(line.indexOf("- ") === 0 ? { li: line.slice(2) } : { p: line });
    });
    if (g && g.paper) { out.push(g); }
    out.forEach(function (x) { x.lccn = x.lccn.toLowerCase(); });
    return out;
  }
  function guideFor(lccnOrName) {
    var k = String(lccnOrName || "").toLowerCase();
    return (guides || []).reduce(function (hit, g, i) { return hit !== -1 ? hit : (g.lccn && g.lccn === k) || normName(g.paper) === normName(k) ? i : -1; }, -1);
  }
  function renderGuide(box, g) {
    function add(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } box.appendChild(e); return e; }
    function newTab(a) { a.target = "_blank"; a.rel = "noopener"; return a; }
    add("h3", "", g.paper);
    if (g.place || g.summary) { add("p", "kc-gsum", [g.place, g.summary].filter(Boolean).join(" \u00B7 ")); }
    add("p", "kc-gnote", "Free to read at the Library of Congress. KHGN, Inc. is not affiliated with the Library of Congress.");
    g.sections.forEach(function (s) {
      if (s.head) { add("h3", "", s.head); }
      var ul = null;
      s.items.forEach(function (it) {
        if (it.li) { if (!ul) { ul = add("ul"); } var li = document.createElement("li"); li.textContent = it.li; ul.appendChild(li); }
        else if (it.p) { ul = null; add("p", "", it.p); }
        else { ul = null; }
      });
    });
    if (g.years.length) {
      add("h3", "", "Read an issue: choose a year");
      var yl = add("ul", "kc-years");
      g.years.forEach(function (y) {
        var li = document.createElement("li"), a = newTab(document.createElement("a"));
        a.href = y.url; a.textContent = y.year; a.setAttribute("aria-label", y.year + ": first issue of the year, at the Library of Congress (opens in a new tab)");
        li.appendChild(a); yl.appendChild(li);
      });
      add("p", "kc-gnote", "Each year opens the first issue of that year. From there, use the arrows at the top of the Library's page to go to the next issue.");
    }
    if (g.picks.length) {
      add("h3", "", "Worth reading");
      g.picks.forEach(function (pk) {
        var d = add("div", "kc-pick"), b = document.createElement("b"); b.textContent = pk.title; d.appendChild(b);
        if (pk.text) { var t = document.createElement("p"); t.textContent = pk.text; d.appendChild(t); }
        pk.links.forEach(function (l) {
          var p = document.createElement("p"), a = document.createElement("a"); a.href = l.url; a.textContent = "\u25B8 " + l.label;
          if (!/khgn-inc\.org/i.test(l.url)) { newTab(a); }
          else {
            /* a link to a story on this same hub: close the guide and go straight to the story */
            a.addEventListener("click", function (e) {
              var u; try { u = new URL(l.url, location.href); } catch (er) { return; }
              if (u.pathname.replace(/\/$/, "") !== location.pathname.replace(/\/$/, "") || !u.hash) { return; }
              var t = document.getElementById(decodeURIComponent(u.hash.slice(1))); if (!t) { return; }
              e.preventDefault(); closePanel();
              /* open the story's category in The Town Crier, then bring the story into view */
              var cat = t.querySelector(".tc-tags .tc-cat:not(.tc-feud):not(.tc-event)");
              if (cat && window.KHGN_SHOW_CATEGORY) { window.KHGN_SHOW_CATEGORY(cat.textContent.trim()); }
              try { history.replaceState(null, "", u.hash); } catch (er2) {}
              setTimeout(function () { t.scrollIntoView({ behavior: "smooth", block: "start" }); }, cat ? 700 : 50);
            });
          }
          p.appendChild(a); d.appendChild(p);
        });
      });
    }
    add("h3", "", "How to read a page");
    var ol = add("ol");
    ["Choose a year above. The front page opens at the Library of Congress in a new tab.",
     "Use + to zoom in. Drag the page to move around it.",
     "On a phone, turn it sideways for a bigger page.",
     "Use the arrows at the top to turn pages or go to the next issue."].forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ol.appendChild(li); });
    if (g.lccn) {
      add("h3", "", "Prefer the calendar?");
      var cp = add("p"), ca = newTab(document.createElement("a"));
      ca.href = "https://www.loc.gov/item/" + g.lccn + "/?st=calendar"; ca.textContent = "Open the Library's calendar of every issue";
      cp.appendChild(ca);
      add("p", "kc-gnote", "The calendar opens on the first year it has. Choose another year at the top.");
    }
    if (g.lccn) {
      var gsb = add("button", "kc-close"); gsb.type = "button"; gsb.style.margin = "4px 8px 8px 0"; gsb.textContent = "Search this newspaper";
      gsb.addEventListener("click", function () { if (window.KHGN_NS_PRESET) { window.KHGN_NS_PRESET("lccn:" + g.lccn.toLowerCase()); } openPanel("newssearch", opener); });
    }
  }
  /* ---- KHGN town map guides (maps.txt): Sanborn fire insurance maps at the Library of Congress ----
       Town: Columbia
       Summary: Sanborn maps, 1913 and 1922.
       ## About these maps   (plain lines and "- " bullets, as in guide.txt)
       Edition: 1913 | link to Sheet 1 (the key map) of that edition
       Sheet: Sheet 3: The courthouse square | One-line description
       SheetLink: Open Sheet 3 | link
       Towns are separated by a line of three dashes. */
  function parseMaps(t) {
    return parseGuides(String(t).replace(/^(\s*)Town:/gim, "$1Paper:").replace(/^(\s*)Edition:/gim, "$1Year:")
      .replace(/^(\s*)SheetLink:/gim, "$1PickLink:").replace(/^(\s*)Sheet:/gim, "$1Pick:"));
  }
  function renderMapGuide(box, g) {
    function add(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } box.appendChild(e); return e; }
    function newTab(a) { a.target = "_blank"; a.rel = "noopener"; return a; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    add("h3", "", g.paper + ": Town Maps");
    if (g.summary) { add("p", "kc-gsum", g.summary); }
    add("p", "kc-gnote", "Maps drawn by the Sanborn Map Company. Credit: Library of Congress, Geography and Map Division, Sanborn Maps Collection. Our thanks to the Library of Congress for scanning these maps and making them free for everyone.");
    add("p", "kc-gnote", "Sanborn fire insurance maps, free to view at the Library of Congress. KHGN, Inc. links only to maps from 1926 or earlier, and is not affiliated with the Library of Congress.");
    g.sections.forEach(function (s) {
      if (s.head) { add("h3", "", s.head); }
      var ul = null;
      s.items.forEach(function (it) {
        if (it.li) { if (!ul) { ul = add("ul"); } var li = document.createElement("li"); li.textContent = it.li; ul.appendChild(li); }
        else if (it.p) { ul = null; add("p", "", it.p); }
        else { ul = null; }
      });
    });
    if (g.years.length) {
      add("h3", "", "Open a map at the Library of Congress: choose a year");
      var yl = add("ul", "kc-years");
      g.years.forEach(function (y) {
        var li = document.createElement("li"), a = newTab(document.createElement("a"));
        a.href = y.url; a.textContent = y.year; a.setAttribute("aria-label", y.year + " map of " + g.paper + ": opens Sheet 1, the key map, at the Library of Congress (opens in a new tab)");
        li.appendChild(a); yl.appendChild(li);
      });
      add("p", "kc-gnote", "Each year opens the map at the Library of Congress website (loc.gov) in a new tab, starting on Sheet 1, the key map, which shows which numbered sheet covers each part of town.");
    }
    if (g.picks.length) {
      add("h3", "", "Sheets worth a look");
      g.picks.forEach(function (pk) {
        var d = add("div", "kc-pick"), b = document.createElement("b"); b.textContent = pk.title; d.appendChild(b);
        if (pk.text) { var t = document.createElement("p"); t.textContent = pk.text; d.appendChild(t); }
        pk.links.forEach(function (l) { var p = document.createElement("p"), a = newTab(document.createElement("a")); a.href = l.url; a.textContent = "▸ " + l.label; p.appendChild(a); d.appendChild(p); });
      });
    }
    /* the shared legend (sanborn-legend.txt in the main folder) is used when it loads; the lines below are the backup */
    if (mapLegend) {
      parseGuides("Paper: x\n" + mapLegend)[0].sections.forEach(function (s) {
        if (s.head) { add("h3", "", s.head); }
        var ul = null;
        s.items.forEach(function (it) {
          if (it.li) { if (!ul) { ul = add(/^\d+\.\s/.test(it.li) ? "ol" : "ul"); } var li = document.createElement("li"); li.textContent = it.li.replace(/^\d+\.\s+/, ""); ul.appendChild(li); }
          else if (it.p) { ul = null; add("p", /^note:/i.test(it.p) ? "kc-gnote" : "", it.p.replace(/^note:\s*/i, "")); }
          else { ul = null; }
        });
      });
      return;
    }
    add("h3", "", "How to read a Sanborn map");
    list("ol", ["Choose a year above. Sheet 1 opens at the Library of Congress in a new tab. Sheet 1 is the key map: a small map of the whole town, cut into numbered areas.",
      "Find your street or building on the key map. The large number printed on that area is the sheet to open.",
      "Use the arrows at the top of the Library's page to move to that sheet. The picture numbers at the Library can be a step or two off from the sheet numbers, because of title and index pages, so check the sheet number printed in the corner.",
      "Use + to zoom in. Drag the map to move around it. On a phone, turn it sideways."]);
    add("h3", "", "Map legend");
    add("p", "", "Colors show what each building was made of:");
    list("ul", ["Pink or red: brick or tile", "Yellow: wood frame", "Blue: stone or concrete", "Gray: iron or other metal",
      "Olive green: fire-resistant construction", "Green, often with an X or a dot: a special fire hazard, such as a boiler or oven"]);
    add("p", "", "Letters and numbers on the buildings:");
    list("ul", ["D or Dwg: a dwelling (a house)", "S: a store", "F: a flat or apartment", "Sal: a saloon", "B: a basement",
      "A small number on a building: how many stories it had. \"2\" is two stories; \"2B\" is two stories with a basement.",
      "Small numbers along the street side: house numbers. Street names and numbers have often changed since.",
      "Large numbers in boxes: sheet numbers, as on the key map."]);
    add("p", "kc-gnote", "Each edition has its own key, usually on Sheet 1 or the title page. If our legend and the map's key disagree, the map's key is right. Sanborn maps show towns, not the countryside.");
  }
  /* ---- Research guides: kept in research.js, loaded the first time one is opened ----
       To add a guide: write it in research.js, add its kind to RESEARCH below,
       and add its menu button and panel name in this file. */
  var RESEARCH = { locphotos: 1, newssearch: 1, uss: 1, civilwar: 1, congress: 1, kymaps: 1, courts: 1, milland: 1, freedmen: 1, nara: 1, roadmaps: 1, abmc: 1, topo: 1, training: 1 };
  var trainingHref = "/tipple-trial.html", pendingPreset = null, researchWait = null;
  /* the papers list and reading guides set Search the Newspapers to their own paper;
     until the guides file has loaded, remember the choice here */
  window.KHGN_NS_PRESET = function (scope) { pendingPreset = scope; };
  function researchCtx() {
    return {
      countyName: countyName, hubSlug: hubSlug,
      guides: function () { return guides; }, papers: function () { return papers; },
      trainingHref: function () { return trainingHref; },
      preset: function () { var p = pendingPreset; pendingPreset = null; return p; }
    };
  }
  function loadResearch(cb) {
    if (window.KHGN_RESEARCH) { cb(false); return; }
    if (!researchWait) {
      researchWait = [];
      var s = document.createElement("script");
      s.src = "/research.js?v=20261227h";
      s.onload = function () {
        var w = researchWait; researchWait = null;
        if (window.KHGN_RESEARCH) { window.KHGN_RESEARCH.init(researchCtx()); }
        w.forEach(function (f) { f(!window.KHGN_RESEARCH); });
      };
      s.onerror = function () { var w = researchWait; researchWait = null; w.forEach(function (f) { f(true); }); };
      document.head.appendChild(s);
    }
    researchWait.push(cb);
  }
  function researchInto(panel, kind) {
    var slot = document.createElement("div");
    slot.className = "kc-rslot";
    panel.appendChild(slot);
    loadResearch(function (failed) {
      if (!slot.parentNode) { return; }
      if (failed) { slot.textContent = "This guide could not load. Please refresh the page and try again."; return; }
      window.KHGN_RESEARCH.render(kind, slot, researchCtx());
      if (typeof offsets === "function") { offsets(); }
    });
  }

  function normName(n) { return String(n || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z]/g, ""); }
  function renderPapers(box) {
    var h = document.createElement("h3"); h.textContent = papersTitle || "Newspapers at the Library of Congress"; box.appendChild(h);
    var p = document.createElement("p");
    p.textContent = "Each newspaper's name opens a calendar of every issue at the Library of Congress, in a new tab. The calendar opens on the first year it has; choose a later year near the top to see more issues. \"Front pages\" shows every front page of that newspaper as pictures, in date order.";
    box.appendChild(p);
    var withStories = {};
    (window.KHGN_ISSUES || []).forEach(function (x) { if (x.count) { withStories[normName(x.paper)] = true; } });
    var towns = [], byTown = {};
    papers.forEach(function (x) { if (!byTown[x.town]) { byTown[x.town] = []; towns.push(x.town); } byTown[x.town].push(x); });
    towns.forEach(function (t) {
      if (towns.length > 1 || t) { var th = document.createElement("h3"); th.textContent = t; box.appendChild(th); }
      var ul = document.createElement("ul"); ul.className = "kc-papers";
      byTown[t].forEach(function (x) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "https://www.loc.gov/item/" + x.lccn + "/?st=calendar"; a.target = "_blank"; a.rel = "noopener";
        a.textContent = x.name;
        a.setAttribute("aria-label", x.name + ", every issue on a calendar (opens in a new tab)");
        li.appendChild(a);
        li.appendChild(document.createTextNode(", " + x.years + (x.online ? ". " + x.online : "") + " "));
        var fp = document.createElement("a");
        fp.href = "https://www.loc.gov/collections/chronicling-america/?dl=page&fa=number_page:0000000001%7Cnumber_lccn:" + x.lccn + "&sb=date&st=gallery";
        fp.target = "_blank"; fp.rel = "noopener"; fp.textContent = "Front pages";
        fp.setAttribute("aria-label", x.name + ", every front page as pictures in date order (opens in a new tab)");
        li.appendChild(fp);
        if (withStories[normName(x.name)]) { var b = document.createElement("span"); b.className = "kc-has"; b.textContent = "Stories on our site"; li.appendChild(b); }
        var gp = guideFor(x.lccn);
        if (gp !== -1) { var gb = document.createElement("button"); gb.type = "button"; gb.className = "kc-close"; gb.style.margin = "6px 0 0 8px"; gb.textContent = "Our reading guide"; gb.addEventListener("click", function () { openPanel("guide:" + gp, opener); }); li.appendChild(gb); }
        ul.appendChild(li);
      });
      box.appendChild(ul);
    });
    papersNotes.forEach(function (n) { var q = document.createElement("p"); q.textContent = n; box.appendChild(q); });
    var sbn = document.createElement("button"); sbn.type = "button"; sbn.className = "kc-close"; sbn.style.margin = "4px 8px 8px 0"; sbn.textContent = "Search these newspapers";
    sbn.addEventListener("click", function () { if (window.KHGN_NS_PRESET) { window.KHGN_NS_PRESET(papers.length === 1 ? "lccn:" + papers[0].lccn : "ky"); } openPanel("newssearch", opener); });
    box.appendChild(sbn);
  }

  function closePanel() { unstash(); panel.hidden = true; panel.removeAttribute("data-kind"); if (helpBtn) { helpBtn.setAttribute("aria-expanded", "false"); } offsets(); }

  /* ---- drop-down menus (Categories, Border Counties, Facebook, More) ---- */
  function closeDrop() {
    if (!drop) { return; }
    drop.menu.hidden = true; drop.btn.setAttribute("aria-expanded", "false"); drop = null;
  }
  function placeMenu(btn, m) {
    var br = bar.getBoundingClientRect(), r = btn.getBoundingClientRect();
    m.style.top = (r.bottom - br.top + 6) + "px";
    m.hidden = false;
    var left = r.left - br.left, w = m.offsetWidth;
    left = Math.max(0, Math.min(left, bar.clientWidth - w));
    m.style.left = left + "px";
  }
  function menuLink(m, href, label, newTab) {
    var a = document.createElement("a"); a.href = href; a.textContent = label;
    if (newTab) { a.target = "_blank"; a.rel = "noopener"; }
    a.addEventListener("click", function () { closeDrop(); });
    m.appendChild(a); return a;
  }
  function menuButton(m, label, fn) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = label;
    b.addEventListener("click", fn); m.appendChild(b); return b;
  }
  function menuSep(m) { var d = document.createElement("div"); d.className = "kc-sep"; d.setAttribute("role", "presentation"); m.appendChild(d); }
  function menuNote(m, text) { var d = document.createElement("div"); d.className = "kc-note"; d.setAttribute("role", "status"); d.textContent = text; m.appendChild(d); return d; }

  function addDrop(label, cls, fill, ids) {
    var li = document.createElement("li"), btn = document.createElement("button"), m = document.createElement("div");
    btn.type = "button"; btn.className = "kc-b" + (cls ? " " + cls : ""); btn.textContent = label + " \u25BE";
    btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-haspopup", "true");
    m.className = "kc-menu"; m.hidden = true; m.id = "kc-menu-" + label.toLowerCase().replace(/[^a-z]+/g, "-");
    m.setAttribute("aria-label", label); btn.setAttribute("aria-controls", m.id);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (drop && drop.btn === btn) { closeDrop(); return; }
      closeDrop();
      m.innerHTML = ""; fill(m);
      drop = { btn: btn, menu: m };
      btn.setAttribute("aria-expanded", "true");
      placeMenu(btn, m);
      var first = m.querySelector("a,button"); if (first) { first.focus(); }
    });
    li.appendChild(btn); list.appendChild(li); menus.appendChild(m);
    (ids || []).forEach(function (id) { here[id] = btn; });
    return btn;
  }
  function addLink(href, label, cls, id) {
    var li = document.createElement("li"), a = document.createElement("a");
    a.href = href; a.textContent = label; if (cls) { a.className = cls; }
    li.appendChild(a); list.appendChild(li);
    if (id) { here[id] = a; }
    return a;
  }

  function neighborLinks() {
    var box = document.getElementById("neighbors"), out = [];
    if (!box) { return out; }
    box.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (h && h.charAt(0) !== "#" && a.textContent.trim()) { out.push({ href: a.href, label: a.textContent.trim() }); }
    });
    return out;
  }
  function findHubsLink() {
    var all = document.querySelectorAll("a[href]");
    for (var i = 0; i < all.length; i++) {
      if (/county hubs/i.test(all[i].textContent) && /socialmedia/i.test(all[i].getAttribute("href"))) { return all[i].href; }
    }
    return "/socialmedia.html";
  }

  /* find each bordering county's Facebook group from its own hub page */
  function loadNeighborGroups(nb) {
    if (nbrFb) { return Promise.resolve(nbrFb); }
    return Promise.all(nb.map(function (n) {
      return fetch(n.href).then(function (r) { return r.ok ? r.text() : ""; }).then(function (html) {
        if (!html) { return null; }
        var doc = new DOMParser().parseFromString(html, "text/html");
        var a = doc.querySelector("a.tab-fb[href]");
        if (!a) { return null; }
        return { href: new URL(a.getAttribute("href"), n.href).href, label: n.label };
      }).catch(function () { return null; });
    })).then(function (list) { nbrFb = list.filter(Boolean); return nbrFb; });
  }

  /* ---- front page: The Town Crier masthead on top, then this box ---- */
  function countyName() { return document.body.getAttribute("data-county-ticker") || "This county"; }
  function unstash() {
    if (!stash || !panel) { return; }
    ["about", "photos"].forEach(function (id) { var s = document.getElementById(id); if (s && panel.contains(s)) { stash.appendChild(s); } });
  }
  function layout() {
    if (!front) { return; }
    ["about", "photos", "neighbors"].forEach(function (id) {
      var s = document.getElementById(id);
      if (s && !stash.contains(s) && !panel.contains(s)) { stash.appendChild(s); }
    });
    var crier = document.getElementById("town-crier");
    if (crier && !crier.hidden && !crierPlaced) {
      crierPlaced = true;
      var m = crier.querySelector(".tc-mast"), b = crier.querySelector(".tc-break"), n = crier.querySelector(".tc-notice");
      if (m) { m.parentNode.removeChild(m); }
      if (b) { b.parentNode.removeChild(b); }
      if (n && n.parentNode) { n.parentNode.hidden = true; }
            bar.parentNode.insertBefore(crier, bar.nextSibling);
    }
    if (!hashDone && /^#(about|photos)$/.test(location.hash)) {
      var want = location.hash.slice(1), ws = document.getElementById(want);
      if (ws && (want !== "about" || !ws.hidden)) { hashDone = true; setTimeout(function () { openPanel(want === "about" ? "glance" : "photos", null); bar.scrollIntoView(); }, 50); }
    }
  }
  function buildFront() {
    front = document.createElement("div"); front.className = "kc-front"; front.id = "kc-front";
    var h = document.createElement("h2"); h.textContent = "Search " + countyName() + " Records"; front.appendChild(h);
    var hear = document.createElement("p"); hear.className = "kc-hear"; hear.textContent = "Where to look, and how to use what you find."; front.appendChild(hear);
    frontSub = document.createElement("p"); frontSub.className = "kc-fsub";
    frontSub.textContent = "Use the menus below for records, research guides, maps, and the old newspapers at the Library of Congress. For stories transcribed from the old papers, read The Town Crier.";
    front.appendChild(frontSub);
    warn = document.createElement("p"); warn.className = "kc-warn";
    var wb = document.createElement("b"); wb.textContent = "Newspapers are leads, not proof. "; warn.appendChild(wb);
    warn.appendChild(document.createTextNode("Old newspapers can contain mistakes in names, dates, and places. Use what you find as a clue, then confirm it in the official records."));
    bar.insertBefore(warn, bar.firstChild);
    stash = document.createElement("div"); stash.hidden = true; stash.className = "kc-stash"; document.body.appendChild(stash);
    /* hide the warning while the box is pinned under the site menu */
    if ("IntersectionObserver" in window) {
      var mark = document.createElement("div"); mark.setAttribute("aria-hidden", "true"); mark.style.height = "1px";
      bar.parentNode.insertBefore(mark, bar);
      new IntersectionObserver(function (es) { es.forEach(function (e) { bar.classList.toggle("kc-stuck", !e.isIntersecting && e.boundingClientRect.top < 0); offsets(); }); }).observe(mark);
    }
  }

  function render() {
    tagNeighbors();
    layout();
    var has = {};
    SECTIONS.forEach(function (s) { if (visible(document.getElementById(s.id))) { has[s.id] = s.label; } });
    var nb = neighborLinks();
    var now = Object.keys(has).join(",") + "|" + nb.length + "|" + (papers ? papers.length : 0) + "|" + myDistricts().length + "|" + (guides ? guides.length : 0) + "|" + (maps ? maps.length : 0) + "|" + (window.KHGN_ISSUES || []).length + "|" + (document.getElementById("about") && !document.getElementById("about").hidden ? 1 : 0) + (document.getElementById("photos") ? 1 : 0);
    if (now === sig) { return; }
    sig = now;
    closeDrop(); list.innerHTML = ""; menus.innerHTML = ""; here = {};

    var aboutSec = document.getElementById("about"), photoSec = document.getElementById("photos");
    var glance = addDrop("At a Glance", "", function (m) {
      if (front && aboutSec && !aboutSec.hidden) { menuButton(m, "County Facts and History", function () { openPanel("glance", glance); }); }
      else if (has.about) { menuLink(m, "#about", "At a Glance"); }
      if (front && photoSec) { menuButton(m, "Photographs", function () { openPanel("photos", glance); }); }
      menuButton(m, "About KHGN, Inc.", function () { openPanel("about", glance); });
    }, has.about ? ["about"] : []);
    var hubSlug = (location.pathname.match(/\/counties\/([a-z0-9-]+)\//i) || [])[1];
    addLink("/search.html" + (hubSlug ? "?county=" + encodeURIComponent(hubSlug) : ""), "Search Records", "kc-search").setAttribute("aria-label", "Search Records: search every county's clippings, obituaries and photographs");

    var cats = CATS.filter(function (id) { return has[id]; });
    var tcCats = window.KHGN_CATEGORIES || [];
    if (cats.length || tcCats.length) {
      addDrop("Categories", "", function (m) {
        if (has.photos) { menuLink(m, "#photos", has.photos); }
        if (tcCats.length) {
          tcCats.forEach(function (c) {
            menuLink(m, "town-crier.html#cat=" + encodeURIComponent(c.name), c.name + " (" + c.count + ")");
          });
        } else {
          ["tc-feuds", "tc-obituaries"].forEach(function (id) { if (has[id]) { menuLink(m, "#" + id, has[id]); } });
        }
        ["getting-started", "events"].forEach(function (id) { if (has[id]) { menuLink(m, "#" + id, has[id]); } });
      }, cats);
    }

    var crier = addDrop("Research Guides", "kc-tc", function (m) {
      menuLink(m, "town-crier.html", "Read The Town Crier");
      /* Read a Newspaper: the county's list of papers if it has one,
         otherwise the Library of Congress calendar of every issue */
      if (papers && papers.length) {
        menuButton(m, "Read a Newspaper", function () { openPanel("papers", crier); });
      }
      var cal = [], seen = {};
      if (papers && papers.length) { cal = null; }
      (window.KHGN_ISSUES || []).forEach(function (x) {
        if (cal && x.browse && !seen[x.browse]) { seen[x.browse] = true; cal.push(x); }
      });
      function lccnOf(u) { var mm = /\/item\/([^\/]+)\//i.exec(u || ""); return mm ? mm[1] : ""; }
      function guideBtn(label, gi) { menuButton(m, label, function () { openPanel("guide:" + gi, crier); }).setAttribute("aria-label", label + ": KHGN reading guide for the " + guides[gi].paper); }
      var guided = {};
      if (!cal) { /* list shown above */ }
      else if (cal.length === 1) {
        var g1 = guideFor(lccnOf(cal[0].browse)); if (g1 === -1) { g1 = guideFor(cal[0].paper); }
        if (g1 !== -1) { guided[g1] = 1; guideBtn("Read a Newspaper", g1); }
        else { menuLink(m, cal[0].browse, "Read a Newspaper", true).setAttribute("aria-label", "Read a Newspaper: every " + cal[0].paper + " issue on a calendar at the Library of Congress (opens in a new tab)"); }
      } else if (cal.length > 1) {
        cal.forEach(function (x) {
          var nm = "Read the " + x.paper.replace(/^the /i, ""), gx = guideFor(lccnOf(x.browse)); if (gx === -1) { gx = guideFor(x.paper); }
          if (gx !== -1) { guided[gx] = 1; guideBtn(nm, gx); }
          else { menuLink(m, x.browse, nm, true).setAttribute("aria-label", nm + ": every issue on a calendar at the Library of Congress (opens in a new tab)"); }
        });
      }
      if (!cal) { cal = []; }
      (guides || []).forEach(function (g, gi) { if (!guided[gi] && !(papers && papers.length)) { guided[gi] = 1; guideBtn(guides.length === 1 && !cal.length ? "Read a Newspaper" : "Guide: " + g.paper, gi); } });
      if (cal.length || Object.keys(guided).length || (papers && papers.length)) { /* done */ }
      else if ((window.KHGN_ISSUES || []).length) {
        menuLink(m, "town-crier.html#tc-read", "Read a Newspaper");
      }
      if ((window.KHGN_TC_ITEMS || 0) >= 3) {
        menuLink(m, "town-crier.html#tc-searchbox", "Search for a Name");
      }
      menuButton(m, "Search the Newspapers", function () { openPanel("newssearch", crier); }).setAttribute("aria-label", "Search the Newspapers: search old newspapers at the Library of Congress");
      (maps || []).forEach(function (g, mi) {
        var lbl = maps.length === 1 ? "Town Maps" : "Town Maps: " + g.paper;
        menuButton(m, lbl, function () { openPanel("map:" + mi, crier); }).setAttribute("aria-label", lbl + ": KHGN guide to the Sanborn maps of " + g.paper);
      });
      menuButton(m, "Photos at the Library of Congress", function () { openPanel("locphotos", crier); });
      if (document.body.hasAttribute("data-statewide")) { menuButton(m, "Civil War Soldier Photos", function () { openPanel("civilwar", crier); }).setAttribute("aria-label", "Civil War Soldier Photos: Kentucky soldiers in the Liljenquist Family Collection at the Library of Congress");
        menuButton(m, "Battleship USS Kentucky", function () { openPanel("uss", crier); }).setAttribute("aria-label", "Battleship USS Kentucky: the ship, and photos at the Library of Congress");
        menuButton(m, "Kentucky Maps", function () { openPanel("kymaps", crier); }).setAttribute("aria-label", "Kentucky Maps: old maps of Kentucky at the Library of Congress");
        menuButton(m, "Records of Congress", function () { openPanel("congress", crier); }).setAttribute("aria-label", "Records of Congress: search Kentucky in legislative records at the Library of Congress");
        menuButton(m, "Kentucky Court Cases", function () { openPanel("courts", crier); }).setAttribute("aria-label", "Kentucky Court Cases: find Kentucky Reports volumes by year at case.law"); }
      menuButton(m, "Military Land Grants", function () { openPanel("milland", crier); }).setAttribute("aria-label", "Military Land Grants: find Revolutionary War land in Kentucky at the Secretary of State's Land Office");
      menuButton(m, "Freedmen's Bureau Records", function () { openPanel("freedmen", crier); }).setAttribute("aria-label", "Freedmen's Bureau Records: search 1865 to 1872 records at the Smithsonian");
      menuButton(m, "The National Archives", function () { openPanel("nara", crier); }).setAttribute("aria-label", "The National Archives: the 1950 Census, Camp Nelson, and the free National Archives Catalog");
      menuButton(m, "Old County Road Maps", function () { openPanel("roadmaps", crier); }).setAttribute("aria-label", "Old County Road Maps: 1930s to today, with churches, schools, and cemeteries, at the Kentucky Transportation Cabinet");
      menuButton(m, "Old Survey Maps", function () { openPanel("topo", crier); }).setAttribute("aria-label", "Old Survey Maps: U.S. Geological Survey maps from 1884 to 2006, with churches, schools, and cemeteries");
      menuButton(m, "Soldiers Buried Overseas", function () { openPanel("abmc", crier); }).setAttribute("aria-label", "Soldiers Buried Overseas: World War I and II burials and the missing, American Battle Monuments Commission");
      if (!document.body.hasAttribute("data-statewide")) { menuLink(m, "/counties/kentucky/", "More Kentucky Guides (Court Cases, Maps, Congress, Civil War Photos) on the Statewide Hub"); }
      menuButton(m, "Research Help", function () { openPanel("help", crier); });
    }, has["town-crier"] ? ["town-crier"] : []);
    /* Direct links to a guide: khgn-inc.org/counties/<county>/#courts opens that guide.
       Names: papers, newssearch, locphotos, milland, freedmen, nara, roadmaps, abmc, topo, help, and on the statewide hub
       civilwar, uss, kymaps, congress, courts. */
    (function () {
      var DIRECT = { papers: 1, newssearch: 1, locphotos: 1, milland: 1, freedmen: 1, nara: 1, roadmaps: 1, abmc: 1, topo: 1, help: 1, civilwar: 1, uss: 1, kymaps: 1, congress: 1, courts: 1 };
      function fromHash() {
        var k = (location.hash || "").replace(/^#/, "").toLowerCase();
        if (!DIRECT[k] || (k !== "help" && k !== "papers" && !RESEARCH[k])) { return; }
        if (panel.getAttribute("data-kind") === k && !panel.hidden) { return; }
        openPanel(k, crier);
        setTimeout(function () { try { panel.scrollIntoView({ block: "start" }); } catch (e) {} }, 80);
      }
      setTimeout(fromHash, 300);
      window.addEventListener("hashchange", fromHash);
    })();

    var statewide = document.body.hasAttribute("data-statewide");
    addDrop(statewide ? "County Hubs" : "Border Counties", "", function (m) {
      nb.forEach(function (n) { menuLink(m, n.href, n.label); });
      if (nb.length) { menuSep(m); }
      menuLink(m, hubsLink, "All County Hubs");
      /* every county hub links to the statewide hub */
      if (!statewide) { menuLink(m, "/counties/kentucky/", "Kentucky Statewide Hub"); }
    }, has.neighbors ? ["neighbors"] : []);

    var dg = myDistricts();
    if (fbLink && !nb.length && !dg.length && !fbMore.length) {
      var fa = addLink(fbLink.href, "Facebook", "kc-fb");
      fa.target = "_blank"; fa.rel = "noopener"; fa.setAttribute("aria-label", fbLink.textContent.trim() || "Facebook group");
    } else if (fbLink || nb.length || dg.length) {
      addDrop("Facebook", "kc-fb", function (m) {
        if (fbLink) { menuLink(m, fbLink.href, fbLink.textContent.trim() || "Our Facebook group", true); }
        fbMore.forEach(function (a) { menuLink(m, a.href, a.textContent.trim(), true); });
        if (dg.length) {
          menuSep(m);
          menuNote(m, dg.length === 1 ? "District group:" : "District groups:");
          dg.forEach(function (d) { menuLink(m, d.url, d.name, true).setAttribute("aria-label", d.name + ", district Facebook group (opens in a new tab)"); });
        }
        if (!nb.length) { return; }
        menuSep(m);
        var note = menuNote(m, "Bordering county groups:");
        loadNeighborGroups(nb).then(function (groups) {
          if (!drop || drop.menu !== m) { return; }
          if (!groups.length) { note.textContent = "No bordering county groups yet."; return; }
          groups.forEach(function (g) { menuLink(m, g.href, g.label + " on Facebook", true); });
        });
      });
    }

    if (tabLinks.length) {
      var moreBtn = addDrop("Pathfinder", "", function (m) {
        tabLinks.forEach(function (a) {
          /* the Tipple Trial link opens a short invitation to KHGN's training first */
          if (/tipple-trial/i.test(a.getAttribute("href") || "")) {
            trainingHref = a.href;
            menuButton(m, "Training: Start the Tipple Trial", function () { openPanel("training", moreBtn); }).setAttribute("aria-label", "Training: an invitation to KHGN's Tipple Trial");
          } else { menuLink(m, a.href, a.textContent.trim(), !!a.target); }
        });
      });
    }

    offsets(); watch();
  }

  /* highlight the button for the section being read */
  function watch() {
    if (!("IntersectionObserver" in window)) { return; }
    if (spy) { spy.disconnect(); }
    spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) { return; }
        var on = here[e.target.id];
        list.querySelectorAll("a,button").forEach(function (x) {
          if (x.tagName === "A") { x.setAttribute("aria-current", x === on ? "true" : "false"); }
          else { x.classList.toggle("kc-here", x === on); }
        });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    Object.keys(here).forEach(function (id) { var t = document.getElementById(id); if (t) { spy.observe(t); } });
  }

  function init() {
    if (!document.body.hasAttribute("data-county-ticker") || document.querySelector(".kc-jump")) { return; }
    addStyle();
    var tabs = document.querySelector(".tabs"), h1 = document.querySelector("h1");
    var anchor = tabs || h1;
    if (!anchor) { return; }

    /* collect the page's own tabs; they move into the bar */
    if (tabs) {
      Array.prototype.forEach.call(tabs.querySelectorAll("a"), function (a) {
        if (a.classList.contains("tab-tc")) { return; }
        if (a.classList.contains("tab-fb")) { if (!fbLink) { fbLink = a; } else { fbMore.push(a); } return; }
        tabLinks.push(a);
      });
      tabs.hidden = true; tabs.style.display = "none";
    }
    hubsLink = findHubsLink();

    bar = document.createElement("nav"); bar.className = "kc-jump"; bar.setAttribute("aria-label", "County hub");
    var row = document.createElement("div"); row.className = "kc-row";
    list = document.createElement("ul"); list.className = "kc-list";
    menus = document.createElement("div"); menus.className = "kc-menus";
    row.appendChild(list); bar.appendChild(row); bar.appendChild(menus);
    panel = document.createElement("div"); panel.className = "kc-panel"; panel.hidden = true; panel.tabIndex = -1; panel.setAttribute("role", "region");
    bar.appendChild(panel);

    document.addEventListener("click", function (e) { if (drop && !drop.menu.contains(e.target) && !drop.btn.contains(e.target)) { closeDrop(); } });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") { return; }
      if (drop) { var b = drop.btn; closeDrop(); b.focus(); }
      else if (!panel.hidden) { closePanel(); if (opener) { opener.focus(); } }
    });
    list.addEventListener("scroll", function () { if (drop) { placeMenu(drop.btn, drop.menu); } });
    window.addEventListener("resize", closeDrop);

    /* the independence line, under the county name */
    var indep = document.createElement("p"); indep.className = "kc-indep";
    var legal = document.querySelector("p.legal");
    var after = (legal && legal.parentNode === anchor.parentNode) ? legal : h1;
    function setIndep(txt) {
      indep.innerHTML = "";
      indep.appendChild(document.createTextNode(txt + " "));
      var ab = document.createElement("button"); ab.type = "button"; ab.textContent = "About KHGN, Inc.";
      ab.addEventListener("click", function () { openPanel("about", ab); bar.scrollIntoView({ behavior: "smooth", block: "start" }); });
      indep.appendChild(ab);
    }
    setIndep(shortLine(DEFAULT_ABOUT));
    if (after) { after.parentNode.insertBefore(indep, after.nextSibling); }
    anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    if (!document.body.hasAttribute("data-statewide")) { buildFront(); bar.parentNode.insertBefore(front, bar); }

    getText("/societies.txt").then(function (t) { if (t.trim()) { societies = parseSocieties(t); } });
    getText("/districts.txt").then(function (t) { if (t.trim()) { districts = parseDistricts(t); render(); } });
    if (!document.body.hasAttribute("data-statewide")) getText("guide.txt").then(function (t) { if (t.trim()) { var gs = parseGuides(t); if (gs.length) { guides = gs; render(); } } });
    if (!document.body.hasAttribute("data-statewide")) getText("/sanborn-legend.txt").then(function (t) { if (t.trim()) { mapLegend = t; } });
    /* the statewide hub has its own Kentucky Maps panel, so it does not look for a maps.txt */
    if (!document.body.hasAttribute("data-statewide")) getText("maps.txt").then(function (t) { if (t.trim()) { var ms = parseMaps(t); if (ms.length) { maps = ms; render(); } } });
    if (!document.body.hasAttribute("data-statewide")) getText("newspapers.txt").then(function (t) { if (t.trim()) { var ps = parsePapers(t); if (ps.length) { papers = ps; render(); } } });
    getText("/research-help.txt").then(function (t) { if (t.trim()) { helpText = t; } });
    getText("/about-khgn.txt").then(function (t) { if (t.trim()) { aboutText = t; var sh = shortLine(t); if (sh) { setIndep(sh); } } });

    render();
    /* sections such as At a Glance and The Town Crier load a moment later */
    var pending = null;
    new MutationObserver(function () {
      if (pending) { return; }
      pending = setTimeout(function () { pending = null; render(); }, 150);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    window.addEventListener("resize", offsets);
    if (location.hash && !/^#issue=/.test(location.hash)) { setTimeout(function () { var t = document.getElementById(location.hash.slice(1)); if (t) { t.scrollIntoView(); } }, 400); }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();

/* ==================================================================
   KHGN, Inc. — County photographs
   ------------------------------------------------------------------
   Each county page may read photos.txt in its own folder. Photos are
   separated by a line of three dashes ---  Lines starting with # are
   notes and are ignored.

       Title: Noah Garland with his sons and some of their families
       Image: photos/garland-family-1940.jpg   (optional: leave this line out
                                                to describe and link only)
       Description: What the picture shows, for readers who cannot see it.
       Place: Near Barbourville, Knox County, Kentucky
       Date: November 1940
       Credit: Marion Post Wolcott, photographer. Library of Congress, ...
       Link: https://www.loc.gov/item/2017805740/
       ---

   Use only pictures that are free to use, such as Library of Congress
   items marked "No known restrictions," and always give the credit line.
   When the file has entries, a "Photographs" section appears above The
   Town Crier, with a "Photographs" button in the On this page bar.
   ================================================================== */
(function () {
  "use strict";
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function parse(text) {
    var out = [], cur = null;
    (text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line || line.charAt(0) === "#") { return; }
      if (/^-{3,}$/.test(line)) { if (cur) { out.push(cur); } cur = null; return; }
      var m = line.match(/^(Title|Image|Description|Place|Date|Credit|Link):\s*(.*)$/i);
      if (!m) { return; }
      if (!cur) { cur = {}; }
      cur[m[1].toLowerCase()] = m[2];
    });
    if (cur) { out.push(cur); }
    return out.filter(function (p) { return p.description && (p.image || /^https?:\/\//i.test(p.link || "")); });
  }
  function addStyle() {
    var css = [
      "#photos h2{margin-top:0}",
      "#photos .kc-photo{margin:0 0 28px;padding:0 0 22px;border-bottom:1px solid #D8C7A3}",
      "#photos .kc-photo:last-child{border-bottom:0;margin-bottom:0;padding-bottom:0}",
      "#photos .kc-photo img{display:block;width:100%;height:auto;max-height:560px;object-fit:contain;background:#1C140F;border-radius:8px;border:1px solid #4A392A}",
      "#photos .kc-photo h3{font-family:'Rye',Georgia,serif;font-weight:400;color:#221A12;font-size:22px;margin:14px 0 4px}",
      "#photos .kc-photo .kc-pmeta{font-size:16px;font-weight:700;color:#7A3A1E;margin:0 0 8px}",
      "#photos .kc-photo .kc-pdesc{font-size:18px;line-height:1.65;color:#221A12;margin:0 0 8px}",
      "#photos .kc-photo .kc-pcredit{font-size:15px;font-style:italic;color:#5E5242;margin:0 0 8px}",
      "#photos .kc-photo .kc-plink{font-size:17px}",
      "#photos .kc-photo-text{border-left:5px solid #B08D57;padding-left:16px}",
      "#photos .kc-plabel{display:inline-block;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#3A2C20;color:#EDE0C8;border-radius:999px;padding:3px 12px;margin:0}",
      "#photos .kc-photo-text h3{margin-top:8px}"
    ].join("");
    var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
  }
  function build(photos) {
    addStyle();
    var sec = el("section"); sec.id = "photos";
    sec.appendChild(el("h2", "", "Photographs"));
    photos.forEach(function (p) {
      var fig = el("figure", "kc-photo");
      var img = null;
      if (p.image) { img = el("img"); img.src = p.image; img.alt = p.description; img.loading = "lazy"; img.decoding = "async"; }
      if (!img) { fig.className = "kc-photo kc-photo-text"; }
      else if (/^https?:\/\//i.test(p.link || "")) {
        var a = el("a"); a.href = p.link; a.target = "_blank"; a.rel = "noopener";
        a.setAttribute("aria-label", (p.title || "Photograph") + ", at the original source (opens in a new tab)");
        a.appendChild(img); fig.appendChild(a);
      } else { fig.appendChild(img); }
      if (!img) { fig.appendChild(el("p", "kc-plabel", "Photograph")); }
      var cap = el("figcaption");
      if (p.title) { cap.appendChild(el("h3", "", p.title)); }
      var meta = [p.place, p.date].filter(Boolean).join(" · ");
      if (meta) { cap.appendChild(el("p", "kc-pmeta", meta)); }
      cap.appendChild(el("p", "kc-pdesc", p.description));
      if (p.credit) { cap.appendChild(el("p", "kc-pcredit", "Credit: " + p.credit)); }
      if (/^https?:\/\//i.test(p.link || "")) {
        var l = el("a", "kc-plink", img ? "See the original at the Library of Congress" : "View the photograph at the Library of Congress"); l.href = p.link; l.target = "_blank"; l.rel = "noopener";
        if (!/loc\.gov/i.test(p.link)) { l.textContent = img ? "See the original" : "View the photograph"; }
        var lp = el("p"); lp.appendChild(l); cap.appendChild(lp);
      }
      fig.appendChild(cap);
      sec.appendChild(fig);
    });
    var crier = document.getElementById("town-crier"), note = document.querySelector("body > .small-note");
    if (crier) { crier.parentNode.insertBefore(sec, crier); }
    else if (note) { note.parentNode.insertBefore(sec, note); }
    else { document.body.appendChild(sec); }
    if (location.hash === "#photos") { sec.scrollIntoView(); }
  }
  function init() {
    if (!document.body.hasAttribute("data-county-ticker") || window.KHGN_PHOTOS) { return; }
    window.KHGN_PHOTOS = true;
    /* the statewide hub uses only the Library of Congress photo search, so it does not look for a photos.txt */
    if (document.body.hasAttribute("data-statewide")) { window.KHGN_PHOTOS_TEXT = ""; return; }
    (typeof khgnHasFile === "function" ? khgnHasFile("photos.txt") : Promise.resolve(true)).then(function (ok) { return ok ? fetch("photos.txt", { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }) : ""; })
      .then(function (t) { window.KHGN_PHOTOS_TEXT = t || ""; var p = parse(t); if (p.length) { build(p); } });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();

/* ==================================================================
   THIS WEEK IN HISTORY (statewide hub)
   Reads /thisweek.txt (Date | County | Newspaper | Headline | Link) and
   shows a story printed within 3 days of today's date in an earlier
   year. If nothing falls in that week, it shows the nearest date under
   "From the Archives". Only items 100 or more years old are shown.
   The list is rebuilt from the county files when clippings are added.
   ================================================================== */
(function () {
  if (!document.body || !document.body.hasAttribute("data-statewide")) { return; }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function niceDate(iso) { var p = iso.split("-"); return MONTHS[Number(p[1]) - 1] + " " + Number(p[2]) + ", " + p[0]; }
  function dayOfYear(m, d) { if (m === 2 && d === 29) { d = 28; } return Math.round((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86400000) + 1; }
  function dist(a, b) { var x = Math.abs(a - b); return Math.min(x, 365 - x); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  fetch("/thisweek.txt", { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }).then(function (text) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
    var limit = (y - 100) + "-" + pad(m) + "-" + pad(d), today = dayOfYear(m, d);
    var rows = [];
    (text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line || line.charAt(0) === "#") { return; }
      var p = line.split("|").map(function (s) { return s.trim(); });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p[0] || "") || p[0] > limit) { return; }
      if (!/^\/[^\s]*$/.test(p[4] || "")) { return; }
      var mo = Number(p[0].slice(5, 7)), da = Number(p[0].slice(8, 10));
      rows.push({ date: p[0], county: p[1] || "", paper: p[2] || "", head: p[3] || "", link: p[4], gap: dist(dayOfYear(mo, da), today) });
    });
    if (!rows.length) { return; }

    var inWeek = rows.filter(function (r) { return r.gap <= 3; });
    var archive = !inWeek.length;
    var pool = archive ? rows : inWeek;
    var best = Math.min.apply(null, pool.map(function (r) { return r.gap; }));
    var top = pool.filter(function (r) { return r.gap === best; });
    var lead = top[(today + y) % top.length];
    var more = inWeek.filter(function (r) { return r !== lead; }).sort(function (a, b) { return a.gap - b.gap || (a.date < b.date ? -1 : 1); }).slice(0, 3);

    if (!document.getElementById("khgn-tw-style")) {
      var st = el("style"); st.id = "khgn-tw-style";
      st.textContent = [
        "#this-week{background:#1C140F;color:#EDE0C8;border:2px solid #B08D57;border-radius:12px;padding:14px 16px;margin:0 0 18px}",
        "#this-week h2{margin:0 0 4px;color:#D4AF6A}",
        "#this-week .tw-sub{margin:0 0 10px;color:#C9B79A;font-size:15px}",
        "#this-week .tw-when{margin:0 0 4px;color:#D4AF6A;font-weight:700}",
        "#this-week .tw-lead{margin:0 0 8px;font-size:20px;line-height:1.35}",
        "#this-week a{color:#F6D57A}",
        "#this-week h3{margin:12px 0 4px;font-size:17px;color:#D4AF6A}",
        "#this-week ul{margin:0;padding-left:20px}",
        "#this-week li{margin:4px 0;color:#EDE0C8}"
      ].join("\n");
      document.head.appendChild(st);
    }

    function label(r) { return r.head || ("Read the whole " + r.paper + " issue"); }
    var box = el("section"); box.id = "this-week"; box.setAttribute("aria-labelledby", "this-week-h");
    var h = el("h2", "", archive ? "From the Archives" : "This Week in History"); h.id = "this-week-h";
    box.appendChild(h);
    box.appendChild(el("p", "tw-sub", archive ? "A story from the old newspapers on KHGN's county hubs, from the nearest date we have." : "A story printed this week in an earlier year, from the old newspapers on KHGN's county hubs."));
    box.appendChild(el("p", "tw-when", niceDate(lead.date) + " · " + lead.county + " · " + lead.paper));
    var lp = el("p", "tw-lead"); var la = el("a", "", label(lead)); la.href = lead.link; lp.appendChild(la); box.appendChild(lp);
    if (more.length) {
      box.appendChild(el("h3", "", "Also this week"));
      var ul = el("ul");
      more.forEach(function (r) {
        var li = el("li"); var a = el("a", "", label(r)); a.href = r.link;
        li.appendChild(a); li.appendChild(document.createTextNode(" (" + niceDate(r.date) + ", " + r.county + ")"));
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    var at = document.getElementById("about") || document.getElementById("getting-started");
    if (at && at.parentNode) { at.parentNode.insertBefore(box, at); } else { document.body.appendChild(box); }
  });
})();


/* Section tabs (County Hub / The Town Crier / Community / Search Records / Training) */
(function () { if (document.querySelector('script[src="/khgn-sections.js"]')) { return; } var s = document.createElement("script"); s.src = "/khgn-sections.js"; s.defer = true; document.head.appendChild(s); })();

/* ==================================================================
   KHGN, Inc. — Load the hub "shelves" (khgn-hub-shelves.js) on the
   120 county hub pages (not the statewide hub, not Town Crier pages).
   ================================================================== */
(function () {
  if (!/^\/counties\/[a-z0-9-]+\/(index\.html)?$/i.test(location.pathname)) { return; }
  if (!document.body || document.body.hasAttribute("data-statewide") || window.KHGN_SHELVES_LOADER) { return; }
  window.KHGN_SHELVES_LOADER = true;
  var s = document.createElement("script"); s.src = "/khgn-hub-shelves.js"; s.defer = true;
  document.body.appendChild(s);
})();
