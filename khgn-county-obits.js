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
(function () {
  "use strict";
  var SEARCH_MIN = 3;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function slug(t) { return "tc-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function getText(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; });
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
      if (!cur) { cur = { title: "", place: "", source: "", link: "", linklabel: "", category: "", date: "", feud: "", event: "", credit: "", paras: [] }; }
      var m = line.match(/^(Title|Place|Source|LinkLabel|Link|Category|Date|Feud|Event|Credit):\s*(.*)$/i);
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
    arts.forEach(function (a) { var c = a.category || "Other"; catCount[c] = (catCount[c] || 0) + 1; });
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
        if (a.category) { link.appendChild(el("span", "tc-cat", a.category)); }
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
        if (a.category) { tags.appendChild(el("span", "tc-cat", a.category)); }
        if (a.feud) { tags.appendChild(el("span", "tc-cat tc-feud", "Feud: " + a.feud)); }
        if (a.event) { tags.appendChild(el("span", "tc-cat tc-event", "Event: " + a.event)); }
        body.appendChild(tags);
      }
      body.appendChild(hl(el("h3"), a.title));
      if (a.place) { body.appendChild(hl(el("p", "tc-place"), a.place)); }
      if (a.source) { body.appendChild(el("p", "tc-src", "From the " + a.source)); }
      a.paras.forEach(function (p) { body.appendChild(hl(el("p", "tc-p"), p)); });
      if (a.credit) { body.appendChild(creditLine(a.credit)); }
      var links = el("div", "tc-links");
      if (/^https?:\/\//i.test(a.link)) {
        var o = el("a", "", a.linklabel || "See the original newspaper page"); o.href = a.link; o.target = "_blank"; o.rel = "noopener"; links.appendChild(o);
      }
      var back = el("a", "", "Back to the list of articles"); back.href = arts.length ? "#tc-tocwrap" : "#town-crier"; links.appendChild(back);
      body.appendChild(links);
      if (!feudMarked && /^feuds?$/i.test(a.category)) { art.id = "tc-feuds"; feudMarked = true; }
      wrap.appendChild(art);
      items.push({ issue: a.issue, cat: a.category || "Other", box: art, toc: a.tocItem, text: (a.title + " " + a.place + " " + a.category + " " + a.feud + " " + a.event + " " + a.paras.join(" ")).toLowerCase() });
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
        items.push({ issue: o.issue, cat: "Obituaries and Deaths", box: li, toc: null, text: (o.name + " " + o.text).toLowerCase() });
      });
      os.appendChild(ol);
      wrap.appendChild(os);
      var oldObits = document.getElementById("obituaries");
      if (oldObits) { oldObits.hidden = true; }
    }

    /* place The Town Crier after the County Hub content, before the closing note */
    var note = document.querySelector("body > .small-note");
    if (note) { note.parentNode.insertBefore(wrap, note); } else { document.body.appendChild(wrap); }

    /* The "On this page" bar (below) now links to The Town Crier. */

    /* ----- one filter for issue, category, and name search ----- */
    var obitBox = document.getElementById("tc-obituaries");
    function applyFilters(q) {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (!selIssue || it.issue === selIssue) && (!selCat || it.cat === selCat) && (!q || it.text.indexOf(q) !== -1);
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
      items.forEach(function (it) { if ((!selIssue || it.issue === selIssue) && cats.indexOf(it.cat) === -1) { cats.push(it.cat); } });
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
      var n = items.filter(function (it) { return it.cat === selCat; }).length;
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
    });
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
    "KHGN, Inc. (Kentucky History and Genealogy Network, Inc.) is a 501(c)(3) nonprofit. It is independent of, and not affiliated with, any county historical or genealogical society. We encourage you to support your local society.",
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
      ".kc-panel ul.kc-years a{display:block;text-align:center;padding:12px 6px;border:2px solid #D4AF6A;border-radius:10px;text-decoration:none;font-size:19px}",
      ".kc-panel ul.kc-years a:hover{background:#3A2C20}",
      ".kc-panel ul.kc-years.kc-one{grid-template-columns:minmax(0,max-content)}",
      ".kc-panel ul.kc-years.kc-one a{padding:12px 20px}",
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
  function getText(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }); }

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
    else if (kind === "locphotos") { renderLocPhotos(panel); }
    else if (kind === "newssearch") { renderNewsSearch(panel); }
    else if (kind === "civilwar") { renderCivilWar(panel); }
    else if (kind === "uss") { renderUSS(panel); }
    else if (kind === "courts") { renderCourts(panel); }
    else if (kind === "milland") { renderMilLand(panel); }
    else if (kind === "congress") { renderCongress(panel); }
    else if (kind === "kymaps") { renderKyMaps(panel); }
    else if (kind === "training") { renderTraining(panel); }
    else { renderText(kind === "help" ? (helpText || DEFAULT_HELP) : (aboutText || DEFAULT_ABOUT), panel); }
    var c = document.createElement("button"); c.type = "button"; c.className = "kc-close"; c.textContent = "Close";
    c.addEventListener("click", function () { closePanel(); if (opener) { opener.focus(); } });
    panel.appendChild(c);
    panel.setAttribute("aria-label", kind === "glance" ? countyName() + " at a Glance" : kind === "photos" ? "Photographs" : kind === "help" ? "Research Help" : kind === "papers" ? (papersTitle || "Newspapers") : kind === "locphotos" ? "Photos at the Library of Congress" : kind === "newssearch" ? "Search the Newspapers at the Library of Congress" : kind === "civilwar" ? "Civil War Soldier Photos" : kind === "uss" ? "Battleship USS Kentucky" : kind === "courts" ? "Kentucky Court Cases" : kind === "milland" ? "Military Land Grants" : kind === "congress" ? "Kentucky in the Records of Congress" : kind === "kymaps" ? "Kentucky Maps at the Library of Congress" : kind === "training" ? "KHGN Training: the Tipple Trial" : gm ? (guides[Number(gm[1])].paper + " reading guide") : mm ? (maps[Number(mm[1])].paper + " town map guide") : "About KHGN, Inc.");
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
  /* ---- Photos at the Library of Congress: one search link built from the county's name ---- */
  function renderLocPhotos(box) {
    function add(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } box.appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    var county = (document.body.getAttribute("data-county-ticker") || "").trim();
    var words = county.toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/).filter(Boolean);
    var url;
    if (document.body.hasAttribute("data-statewide")) { url = "https://www.loc.gov/photos/?q=kentucky"; }
    else {
      if (words[words.length - 1] !== "county") { words.push("county"); }
      url = "https://www.loc.gov/photos/?q=" + words.join("+") + "+kentucky";
    }
    add("h3", "", county + ": Photos at the Library of Congress");
    add("p", "", "The Library of Congress holds photographs of many Kentucky places. This button searches its collection for photos described as taken in " + county + ".");
    var yl = add("ul", "kc-years kc-one"), p = document.createElement("li"), a = document.createElement("a"); yl.appendChild(p);
    a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = "See " + county + " photos at the Library of Congress";
    a.setAttribute("aria-label", "See " + county + " photos at the Library of Congress (opens loc.gov in a new tab)");
    p.appendChild(a);
    if (!document.body.hasAttribute("data-statewide")) add("p", "", "If the search shows no results, the Library of Congress has no photos described for this county yet. As the Library adds new photos, they will appear here automatically.");
    add("p", "kc-gnote", "Opens the Library of Congress website (loc.gov) in a new tab. The search matches words in each photo's description, so a few results may be from somewhere else. KHGN, Inc. only links to these photos and is not affiliated with the Library of Congress.");
    /* towns from photos.txt lines like  "Town: Corbin | Railroad town on the Knox-Whitley line" */
    var towns = [];
    String(window.KHGN_PHOTOS_TEXT || "").split(/\r?\n/).forEach(function (raw) {
      var m = raw.trim().match(/^Town:\s*([^|]+?)\s*(?:\|\s*(.*))?$/i);
      if (m && m[1]) { towns.push({ name: m[1], text: (m[2] || "").trim() }); }
    });
    if (towns.length) {
      add("h3", "", "Search by town");
      add("p", "", "Old photos are often labeled with the town's name instead of the county's, so a town search can find more.");
      towns.forEach(function (tw) {
        var d = add("div", "kc-pick"), b = document.createElement("b"); b.textContent = tw.name; d.appendChild(b);
        if (tw.text) { var t = document.createElement("p"); t.textContent = tw.text; d.appendChild(t); }
        var q = tw.name.toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/).filter(Boolean).join("+");
        var tp = document.createElement("p"), ta = document.createElement("a");
        ta.href = "https://www.loc.gov/photos/?q=" + q + "+kentucky"; ta.target = "_blank"; ta.rel = "noopener";
        ta.textContent = "\u25B8 See " + tw.name + " photos at the Library of Congress";
        ta.setAttribute("aria-label", "See " + tw.name + ", Kentucky photos at the Library of Congress (opens loc.gov in a new tab)");
        tp.appendChild(ta); d.appendChild(tp);
      });
    }
    add("h3", "", "Can I use a photo? Check its rights first");
    add("p", "", "Some photos at the Library are free for anyone to use, and some are not. Each photo's own page tells you which.");
    list("ol", ["Click a photo in the results to open its page.",
      "Scroll down to the section called \"Rights & Access.\" Near the top of the page you may also see a short \"Rights Advisory\" line.",
      "Read what it says before you copy, print, or share the photo."]);
    add("p", "", "What the notes usually mean:");
    list("ul", ["\"No known restrictions on publication\": generally free to use and share.",
      "\"Publication may be restricted\" or \"Rights status not evaluated\": someone may still own the rights. Ask before you publish it.",
      "Only a small picture shows, with a note about restricted access: the full photo can be seen only at the Library itself.",
      "When you share a photo, include the credit line from its page, for example \"Library of Congress, Prints & Photographs Division.\""]);
    add("p", "kc-gnote", "KHGN, Inc. cannot give legal advice about rights. The Library's note on each photo is the best guide, and the Library's staff can answer questions through its Ask a Librarian service.");
  }
  /* ---- Search the Newspapers: KHGN's short form that opens the Library of Congress search, already filled in ----
       Results open at loc.gov in a new tab. The words and choices stay in the form for the next search. */
  var nsState = null;
  /* the papers list and reading guides open the search set to their own paper */
  window.KHGN_NS_PRESET = function (scope) {
    if (!nsState) { renderNewsSearch(document.createElement("div")); }
    var county = nsState.scope;
    nsState.scope = scope;
    if (/^lccn:/.test(scope) && !/^lccn:/.test(county)) { nsState.placeSaved = nsState.place; nsState.place = ""; }
    else if (!/^lccn:/.test(scope) && /^lccn:/.test(county) && nsState.placeSaved !== undefined) { nsState.place = nsState.placeSaved; }
  };
  function renderNewsSearch(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    var county = (document.body.getAttribute("data-county-ticker") || "").trim();
    var cw = county.replace(/[^A-Za-z\s]/g, " ").trim().split(/\s+/).filter(Boolean);
    if (cw.length && cw[cw.length - 1].toLowerCase() !== "county") { cw.push("County"); }
    var defPlace = document.body.hasAttribute("data-statewide") ? "" : cw.join(" ");
    if (!nsState) { nsState = { words: "", place: defPlace, scope: "ky", match: "all", from: "", to: "1926" }; }
    var myPapers = (papers || []).filter(function (x) { return x.lccn; }), seenL = {};
    myPapers.forEach(function (x) { seenL[x.lccn] = 1; });
    (guides || []).forEach(function (g) { if (g.lccn && !seenL[g.lccn.toLowerCase()]) { seenL[g.lccn.toLowerCase()] = 1; myPapers.push({ name: g.paper, years: "", lccn: g.lccn.toLowerCase() }); } });
    add("h3", "", "Search the Newspapers");
    add("p", "", "Search the words printed in old newspapers at the Library of Congress. Type a name or words, choose where to look, and press Search. Your results open at the Library of Congress in a new tab. Close that tab to come back here and search again.");
    var f = add("form", "kc-ns"); f.setAttribute("role", "search"); f.setAttribute("aria-label", "Search the newspapers at the Library of Congress");
    function field(id, label, hint, type) {
      var l = add("label", "", label, f); l.setAttribute("for", id);
      var i = add("input", "", "", f); i.type = type || "text"; i.id = id; i.autocomplete = "off";
      if (hint) { var h = add("p", "kc-hint", hint, f); h.id = id + "-hint"; i.setAttribute("aria-describedby", h.id); }
      return i;
    }
    var wIn = field("kc-ns-words", "Name or words", "For example: Smith, or John Smith, or steamboat.");
    wIn.value = nsState.words;
    var pIn = field("kc-ns-place", "Place words (you can change or clear these)", "Pages must also have these words. Try a town, such as Hickman or Corbin. Add Ky to leave out places with the same name in other states. Clear the box to search the name alone.");
    pIn.value = nsState.place;
    var sl = add("label", "", "Search in", f); sl.setAttribute("for", "kc-ns-scope");
    var sel = add("select", "", "", f); sel.id = "kc-ns-scope";
    function opt(v, t) { var o = add("option", "", t, sel); o.value = v; return o; }
    myPapers.forEach(function (x) { opt("lccn:" + x.lccn, "Only the " + x.name.replace(/^the\s+/i, "") + (x.years && x.name.indexOf("(") === -1 ? " (" + x.years + ")" : "")); });
    opt("ky", "All Kentucky newspapers");
    opt("all", "All newspapers, every state");
    sel.value = nsState.scope; if (!sel.value) { sel.value = "ky"; }
    var fs = add("fieldset", "", "", f); add("legend", "", "Match", fs);
    function radio(v, t) {
      var l = add("label", "kc-radio", "", fs), r = document.createElement("input");
      r.type = "radio"; r.name = "kc-ns-match"; r.value = v; r.checked = nsState.match === v; l.appendChild(r); l.appendChild(document.createTextNode(t));
      return r;
    }
    var rAll = radio("all", "All the words, anywhere on the page");
    var rPh = radio("phrase", "The name or words exactly as typed, side by side");
    var yr = add("div", "kc-yrs", "", f);
    function yfield(id, label, val) {
      var w = add("div", "", "", yr), l = add("label", "", label, w); l.setAttribute("for", id);
      var i = add("input", "", "", w); i.type = "number"; i.id = id; i.min = "1690"; i.max = "2030"; i.inputMode = "numeric"; i.value = val; return i;
    }
    var fy = yfield("kc-ns-from", "From year", nsState.from), ty = yfield("kc-ns-to", "To year", nsState.to);
    add("p", "kc-hint", "Leave From year empty to start with the oldest papers. To year starts at 1926, the newest year KHGN, Inc. transcribes; change it if you like.", f);
    /* searching one of the county's own papers: the county name is not needed */
    sel.addEventListener("change", function () {
      if (/^lccn:/.test(sel.value) && pIn.value.trim() === defPlace) { pIn.value = ""; pIn.setAttribute("data-auto", "1"); }
      else if (!/^lccn:/.test(sel.value) && !pIn.value.trim() && pIn.getAttribute("data-auto")) { pIn.value = defPlace; pIn.removeAttribute("data-auto"); }
    });
    var sb = add("button", "", "Search at the Library of Congress", f); sb.type = "submit";
    var st = add("p", "kc-hint", "", f); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    function words(t) { return String(t || "").replace(/["“”]/g, " ").replace(/[^\w\s'.-]/g, " ").trim().split(/\s+/).filter(Boolean); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var w = words(wIn.value), pl = words(pIn.value);
      nsState = { words: wIn.value, place: pIn.value, scope: sel.value, match: rPh.checked ? "phrase" : "all", from: fy.value.trim(), to: ty.value.trim() };
      if (!w.length && !pl.length) { st.textContent = "Please type a name or words first."; wIn.focus(); return; }
      var q = w.length ? (nsState.match === "phrase" && w.length > 1 ? '"' + w.join(" ") + '"' : w.join(" ")) : "";
      if (pl.length) { q = (q ? q + " " : "") + pl.join(" "); }
      var url = "https://www.loc.gov/collections/chronicling-america/?q=" + encodeURIComponent(q).replace(/%20/g, "+");
      if (/^lccn:/.test(sel.value)) { url += "&fa=number_lccn:" + sel.value.slice(5); }
      else if (sel.value === "ky") { url += "&fa=location_state:kentucky"; }
      var y1 = parseInt(nsState.from, 10), y2 = parseInt(nsState.to, 10);
      if (y1 || y2) { if (!y1) { y1 = 1690; } if (!y2) { y2 = new Date().getFullYear(); } if (y1 > y2) { var tmp = y1; y1 = y2; y2 = tmp; } url += "&dates=" + y1 + "/" + y2; }
      url += "&dl=page";
      var win = window.open(url, "_blank", "noopener");
      st.textContent = "";
      var a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener";
      a.textContent = win ? "Your results opened in a new tab. If you don't see them, open them here." : "Open your results at the Library of Congress";
      st.appendChild(a);
    });
    add("h3", "", "Tips for better results");
    list("ul", ["The Library's computer read these old pages, and it makes mistakes with faded or smudged print. If a name doesn't turn up, try another spelling, initials, or just the surname.",
      "Old papers often wrote \"Ky.\" instead of \"Kentucky,\" and \"Co.\" instead of \"County.\"",
      "Notices about Kentucky families were often printed in papers far from home. Choose \"All newspapers\" to find them.",
      "On the results page, click a page to open it. The words you searched for are highlighted. Use + to zoom in.",
      "If the Library's page shows an error or a \"busy\" message, wait a minute and press Search again. Their website is sometimes busy."]);
    add("h3", "", "Want more choices?");
    var mp = add("p"), ma = document.createElement("a");
    ma.href = "https://www.loc.gov/collections/chronicling-america/"; ma.target = "_blank"; ma.rel = "noopener";
    ma.textContent = "Open the Library's own Advanced Search"; mp.appendChild(ma);
    add("p", "kc-gnote", "There you can also search by city or county, language, front pages only, and more. Click the \"Collection Items\" tab to see it. KHGN, Inc. is not affiliated with the Library of Congress.");
  }
  /* ---- Battleship USS Kentucky (statewide hub): Detroit Publishing Company photos at the Library of Congress ---- */
  function renderUSS(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function button(href, text, label) { var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"), a = document.createElement("a"); yl.appendChild(li); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", label + " (opens loc.gov in a new tab)"); li.appendChild(a); return a; }
    add("h3", "", "Battleship USS Kentucky");
    add("p", "", "The first Navy ship named for Kentucky was the battleship USS Kentucky (Battleship No. 6). She was launched at Newport News, Virginia, on March 24, 1898. Her sponsor was Miss Christine S. Bradley, daughter of Governor William O'Connell Bradley of Kentucky, who christened the ship with a cut-glass bottle of water from Sinking Spring Farm, the Lincoln birthplace farm near Hodgenville, instead of champagne.");
    add("p", "", "The Kentucky was commissioned on May 15, 1900, with Capt. Colby M. Chester in command. She later sailed with the \"Great White Fleet\" around the world. She was placed out of commission in 1920 and sold for scrap in 1923.");
    add("h3", "", "Photos at the Library of Congress");
    add("p", "", "Edward H. Hart photographed the ship in 1900 or 1901 for the Detroit Publishing Company. The photos show her decks, bridge, and gun turrets, her crew and Marines, Capt. Chester in his cabin, and the silver service presented to the ship by the citizens of Kentucky.");
    button("https://www.loc.gov/pictures/search/?q=U.S.S.%20Kentucky&co=det", "See all the USS Kentucky photos", "See all the USS Kentucky photos in the Detroit Publishing Company collection");
    button("https://www.loc.gov/pictures/resource/det.4a14330/?co=det", "Capt. Chester in his cabin", "Photo: U.S.S. Kentucky, Capt. Chester in his cabin");
    add("h3", "", "Tips");
    list("ul", ["Click a photo to open its page and see a larger view.",
      "Each photo's page has a \"Rights Advisory\" line. Check it before you share or reuse a photo.",
      "The search matches words in each photo's title, so a few results may show other ships."]);
    add("p", "kc-gnote", "Ship history from the Navy's Dictionary of American Naval Fighting Ships (Naval History and Heritage Command). The buttons open the Library of Congress website (loc.gov) in a new tab. KHGN, Inc. only links to these photos and is not affiliated with the Library of Congress or the U.S. Navy.");
  }
  /* ---- Civil War Soldier Photos (statewide hub): the Liljenquist Family Collection at the Library of Congress ---- */
  function renderCivilWar(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; parent.appendChild(a); return a; }
    var BASE = "https://www.loc.gov/photos/?q=kentucky+liljenquist";
    add("h3", "", "Civil War Soldier Photos");
    add("p", "", "The Library of Congress holds the Liljenquist Family Collection: more than 1,000 small portrait photographs, called ambrotypes and tintypes, of Union and Confederate soldiers in the Civil War. The family began giving the collection to the Library in 2010. This button opens the photos whose records mention Kentucky.");
    var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"); yl.appendChild(li);
    link(li, BASE, "See Kentucky photos in the collection").setAttribute("aria-label", "See Kentucky photos in the Liljenquist Family Collection (opens loc.gov in a new tab)");
    var f = add("form", "kc-ns"); f.setAttribute("role", "search"); f.setAttribute("aria-label", "Search the Kentucky Civil War photos");
    var l = add("label", "", "Add a surname, regiment, or town (optional)", f); l.setAttribute("for", "kc-cw-words");
    var inp = add("input", "", "", f); inp.type = "text"; inp.id = "kc-cw-words"; inp.autocomplete = "off";
    var h = add("p", "kc-hint", "For example: Smith, or 8th Kentucky Cavalry, or Louisville. Most soldiers in the collection are not named, so a surname search often finds nothing.", f); h.id = "kc-cw-hint"; inp.setAttribute("aria-describedby", h.id);
    var sb = add("button", "", "Search the collection", f); sb.type = "submit";
    var st = add("p", "kc-hint", "", f); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var w = String(inp.value || "").replace(/[^\w\s'.-]/g, " ").trim().split(/\s+/).filter(Boolean);
      var url = BASE + (w.length ? "+" + w.map(encodeURIComponent).join("+") : "");
      var win = window.open(url, "_blank", "noopener");
      st.textContent = "";
      var a = link(st, url, win ? "Your results opened in a new tab. If you don't see them, open them here." : "Open your results at the Library of Congress");
    });
    add("h3", "", "Reading a photo's record");
    list("ul", ["Click a photo to open its page. The title describes the soldier, such as his uniform, weapons, or regiment, when it is known.",
      "Look at the subject lines near the bottom. A line like \"Military personnel--Union--Kentucky\" tells you the side and the state.",
      "Kentucky men served on both sides, so you will find Union and Confederate soldiers here. Some photos are of veterans at reunions after the war.",
      "Most of these soldiers are unidentified. The photos were separated from their families long ago."]);
    add("h3", "", "Do you recognize someone?");
    add("p", "", "If a face matches a photo in your family, the Library of Congress welcomes information that helps identify these soldiers. Use the \"Ask a Librarian\" link on the photo's page to tell them what you know and how you know it.");
    add("h3", "", "Can I use these photos?");
    add("p", "", "The Library of Congress says there are no known restrictions on publishing or sharing the images in the Liljenquist Family Collection, so they can be used without asking permission. Please credit them as: Liljenquist Family Collection of Civil War Photographs, Prints and Photographs Division, Library of Congress.");
    add("h3", "", "Finding a soldier's service record");
    var ul = add("ul");
    [["National Park Service: Soldiers and Sailors Database", "https://www.nps.gov/civilwar/search-soldiers.htm", "names, sides, and regiments of men who served"],
     ["National Archives: Civil War records", "https://www.archives.gov/research/military/civil-war", "service records and pensions"]].forEach(function (x) {
      var li2 = document.createElement("li"); ul.appendChild(li2); link(li2, x[1], x[0]); li2.appendChild(document.createTextNode(": " + x[2] + "."));
    });
    add("p", "kc-gnote", "These links open other websites in a new tab. KHGN, Inc. is not affiliated with the Library of Congress, the National Park Service, or the National Archives.");
  }
  /* ---- Records of Congress (statewide hub): Kentucky in the Library of Congress's legislative material ---- */
  var cgState = { words: "", from: "1800", to: "1926" };
  function renderCongress(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; parent.appendChild(a); return a; }
    function url(words, y1, y2) {
      var w = String(words || "").replace(/[^\w\s'.-]/g, " ").trim().split(/\s+/).filter(Boolean);
      return "https://www.loc.gov/search/?dates=" + y1 + "/" + y2 + "&fa=original-format:legislation&q=kentucky" + (w.length ? "+" + w.map(encodeURIComponent).join("+") : "");
    }
    add("h3", "", "Kentucky in the Records of Congress");
    add("p", "", "The Library of Congress holds papers printed by Congress: laws, bills, reports, and petitions. Many name ordinary Kentuckians, such as veterans and widows asking for pensions, people asking Congress to pay a claim or settle a land title, and witnesses in investigations. These are U.S. government publications, free for anyone to use.");
    var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"); yl.appendChild(li);
    link(li, url("", 1800, 1926), "See Kentucky in Congress's papers, 1800 to 1926").setAttribute("aria-label", "See Kentucky in Congress's papers, 1800 to 1926 (opens loc.gov in a new tab)");
    var f = add("form", "kc-ns"); f.setAttribute("role", "search"); f.setAttribute("aria-label", "Search Kentucky in the records of Congress");
    var l = add("label", "", "Add a surname, county, or town (optional)", f); l.setAttribute("for", "kc-cg-words");
    var inp = add("input", "", "", f); inp.type = "text"; inp.id = "kc-cg-words"; inp.autocomplete = "off"; inp.value = cgState.words;
    var h = add("p", "kc-hint", "For example: Smith, or Breathitt, or pension. Leave it empty to see everything about Kentucky.", f); h.id = "kc-cg-hint"; inp.setAttribute("aria-describedby", h.id);
    var yr = add("div", "kc-yrs", "", f);
    function yfield(id, label, val) {
      var w = add("div", "", "", yr), lb = add("label", "", label, w); lb.setAttribute("for", id);
      var i = add("input", "", "", w); i.type = "number"; i.id = id; i.min = "1789"; i.max = "2030"; i.inputMode = "numeric"; i.value = val; return i;
    }
    var fy = yfield("kc-cg-from", "From year", cgState.from), ty = yfield("kc-cg-to", "To year", cgState.to);
    var sb = add("button", "", "Search at the Library of Congress", f); sb.type = "submit";
    var st = add("p", "kc-hint", "", f); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      cgState = { words: inp.value, from: fy.value.trim(), to: ty.value.trim() };
      var y1 = parseInt(cgState.from, 10) || 1789, y2 = parseInt(cgState.to, 10) || 1926;
      if (y1 > y2) { var t = y1; y1 = y2; y2 = t; }
      var u = url(cgState.words, y1, y2), win = window.open(u, "_blank", "noopener");
      st.textContent = "";
      link(st, u, win ? "Your results opened in a new tab. If you don't see them, open them here." : "Open your results at the Library of Congress");
    });
    add("h3", "", "Tips for these records");
    list("ul", ["Many of these are long documents, some hundreds of pages. Do not page through them. On the document's page, look for the box that searches inside it, and type the name you want.",
      "The text was read by computer from old print, so a name can be misspelled or broken up. Try other spellings, or just the surname.",
      "Each item lists its date and what it is: a bill, a law, a report, or a petition. A report or petition often tells a person's whole story.",
      "If the Library's page shows an error or a \"busy\" message, wait a minute and try again."]);
    add("p", "kc-gnote", "This opens the Library of Congress website (loc.gov) in a new tab. KHGN, Inc. is not affiliated with the Library of Congress or with Congress.");
  }
  /* ---- Kentucky Maps (statewide hub): searches of the Library of Congress map collections ---- */
  var kmState = { words: "", from: "1780", to: "1926" };
  function renderKyMaps(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; parent.appendChild(a); return a; }
    function url(words, y1, y2) {
      var w = String(words || "").replace(/[^\w\s'.-]/g, " ").trim().split(/\s+/).filter(Boolean);
      return "https://www.loc.gov/maps/?q=kentucky" + (w.length ? "+" + w.map(encodeURIComponent).join("+") : "") + "&dates=" + y1 + "/" + y2;
    }
    add("h3", "", "Kentucky Maps");
    add("p", "", "The Library of Congress holds hundreds of old maps of Kentucky. They can show which county a place belonged to before newer counties were formed, which post office a family used, and how the railroads reached a town. Choose a kind of map below. Each opens the Library's maps from 1926 and earlier.");
    var groups = [
      ["Early maps of Kentucky", "", 1780, 1850, "The first maps of the state and its early counties."],
      ["Post office and post road maps", "post route", 1800, 1926, "Where the post offices and mail roads were."],
      ["Railroad maps", "https://www.loc.gov/collections/railroad-maps-1828-to-1900/?q=kentucky", 0, 0, "Rail lines, stations, and the towns they served, from the Library's Railroad Maps collection, 1828 to 1900."],
      ["County and landowner maps", "county", 1800, 1926, "Some show the names of property owners on their land."],
      ["All Kentucky maps", "", 1780, 1926, "Everything, 1926 and earlier."]
    ];
    var ul = add("ul");
    groups.forEach(function (g) {
      var li2 = document.createElement("li"); ul.appendChild(li2);
      link(li2, /^https:/.test(g[1]) ? g[1] : url(g[1], g[2], g[3]), g[0]).setAttribute("aria-label", g[0] + " (opens loc.gov in a new tab)");
      li2.appendChild(document.createTextNode(": " + g[4]));
    });
    var f = add("form", "kc-ns"); f.setAttribute("role", "search"); f.setAttribute("aria-label", "Search Kentucky maps");
    var l = add("label", "", "Search maps by a county, town, river, or other word", f); l.setAttribute("for", "kc-km-words");
    var inp = add("input", "", "", f); inp.type = "text"; inp.id = "kc-km-words"; inp.autocomplete = "off"; inp.value = kmState.words;
    var h = add("p", "kc-hint", "For example: Harlan, or Ohio River, or Louisville.", f); h.id = "kc-km-hint"; inp.setAttribute("aria-describedby", h.id);
    var yr = add("div", "kc-yrs", "", f);
    function yfield(id, label, val) {
      var w = add("div", "", "", yr), lb = add("label", "", label, w); lb.setAttribute("for", id);
      var i = add("input", "", "", w); i.type = "number"; i.id = id; i.min = "1700"; i.max = "2030"; i.inputMode = "numeric"; i.value = val; return i;
    }
    var fy = yfield("kc-km-from", "From year", kmState.from), ty = yfield("kc-km-to", "To year", kmState.to);
    var sb = add("button", "", "Search the maps", f); sb.type = "submit";
    var st = add("p", "kc-hint", "", f); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      kmState = { words: inp.value, from: fy.value.trim(), to: ty.value.trim() };
      var y1 = parseInt(kmState.from, 10) || 1780, y2 = parseInt(kmState.to, 10) || 1926;
      if (y1 > y2) { var t = y1; y1 = y2; y2 = t; }
      var u = url(kmState.words, y1, y2), win = window.open(u, "_blank", "noopener");
      st.textContent = "";
      link(st, u, win ? "Your results opened in a new tab. If you don't see them, open them here." : "Open your results at the Library of Congress");
    });
    add("h3", "", "Tips for old maps");
    var tl = add("ul");
    ["Click a map to open it, then use + to zoom in. Most are scanned in great detail, down to single roads and buildings.",
     "County lines moved as new counties were formed. If a place is in the \"wrong\" county on an old map, that tells you where to look for older records.",
     "Each map's page says who made it and what you may do with it. Most maps from 1926 and earlier can be used freely."].forEach(function (t) { var li3 = document.createElement("li"); li3.textContent = t; tl.appendChild(li3); });
    add("p", "kc-gnote", "This opens the Library of Congress website (loc.gov) in a new tab. KHGN, Inc. is not affiliated with the Library of Congress.");
  }
  /* ---- Kentucky Court Cases (statewide hub): the Kentucky Reports at Harvard's Caselaw Access Project (case.law) ----
     KY_VOLS lists the years in each volume, 1 through 314, from case.law's volume list.
     "~" marks years estimated from the volumes around it (case.law gives none). Volume 1's years come from its case list. */
  var KY_VOLS = "1785-1801,1804-1805,1805-1808,1808-1809,1810-1812,1813-1814,1815-1817,1817-1819,1819-1820,1820-1821,1822,1822-1824~,1822-1824~,1822-1824~,1822-1824~,1795-1821,1824-1825~,1824-1825~,1825-1826,1827,1827,1827-1828,1828,1829,1829,1829-1830~,1830,1830-1831,1831,1831-1832,1833,1835,1835,1836,1837,1837-1838,1838,1839,1839-1840,1840-1841,1841-1842,1842-1843,1843-1844,1844-1845,1845-1846,1846-1847,1847-1848,1848-1849,1849-1850,1850,1851,1852,1853-1854,1854-1855,1855,1856,1857,1858,1859,1860-1861,1862-1863,1863-1864,1865-1866,1866,1867,1867-1868,1868,1868-1869,1869,1869-1870,1871,1872-1873,1873-1874,1874-1876,1876-1877,1877-1878,1878-1879,1879-1880,1879-1882,1882-1883,1883-1884,1884-1885,1885-1886,1886-1887,1887,1887-1888,1888,1888-1889,1889-1890,1890,1890-1891,1891-1892,1892-1893,1893,1893-1894,1894-1895,1895,1895-1896,1896,1896-1897,1897,1897-1898,1898,1898,1898-1899,1899,1899-1900,1900,1900-1901,1901,1901,1901-1902,1902,1902-1903,1903,1903,1903-1904,1904,1904-1905,1905,1905-1906,1906,1906,1906-1907,1907,1907,1907-1908,1908,1908,1908,1908-1909,1909,1909,1909,1909,1909-1910,1909-1910,1910,1910,1910,1910-1911,1910-1911,1911,1911,1911,1911-1912,1912,1912,1912,1912,1912-1913,1913,1913,1913,1913,1913-1914,1914,1914,1914,1914,1914,1914-1915,1915,1915,1915,1915,1915-1916,1916,1916,1916,1916,1916,1916-1917,1917,1917,1917,1917,1917-1918,1918,1918,1918-1919~,1918-1919,1919,1919,1919,1919-1920,1920,1920,1920,1920-1921,1921,1921,1921-1922,1922,1922,1922,1922-1923,1922-1923,1923,1923-1924,1923-1924,1924,1924,1924,1924,1924-1925,1924-1925,1925,1925,1925,1925,1925-1926,1925-1926~,1926~,1926,1926,1926-1927,1926-1927,1926-1927,1926-1927,1927,1927-1928,1927-1928~,1927-1928,1928,1928,1928-1929,1928-1929,1929,1929,1929,1929-1930~,1930,1930,1930,1930-1931,1930-1931,1931,1931,1931,1931-1932,1931-1932,1931-1932~,1932,1932-1933,1933,1933,1933,1933,1933,1933,1933-1934~,1934,1934,1934,1934-1935,1934-1935,1935,1935,1935,1935,1935-1936~,1936,1936,1936,1936-1937,1937,1937,1937,1937,1937-1938~,1938,1938,1938,1938,1938-1939,1939,1939,1939,1939,1939-1940~,1940,1940,1940,1940-1941,1941,1941,1941,1941-1942~,1942,1942,1942-1943,1943,1943,1943,1943-1944~,1944,1944-1945,1945,1945,1945-1946~,1946,1946-1947,1947,1947,1947-1948~,1948,1948,1949,1949~,1949-1950,1950,1950,1950-1951~".split(",");
  var ccState = { from: "", to: "" };
  /* ---- Military land grants: the Kentucky Secretary of State's Land Office ---- */
  function renderMilLand(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", text + " (opens in a new tab)"); parent.appendChild(a); return a; }
    var JP = { ballard: 1, calloway: 1, carlisle: 1, fulton: 1, graves: 1, hickman: 1, marshall: 1, mccracken: 1 };
    var statewide = document.body.hasAttribute("data-statewide"), slug = hubSlug();
    add("h3", "", "Military Land Grants");
    add("p", "", "Before Kentucky was a state, Virginia paid many of its Revolutionary War soldiers in land. A soldier received a warrant: a promise of so many acres, not a particular tract. To turn it into land, he, his heirs, or someone who bought the warrant filed an entry with the surveyor, had the land surveyed, and sent the papers to Frankfort for a governor's grant, also called a patent. The Kentucky Secretary of State's Land Office has indexed these records and put scans of them online, free.");
    add("p", "", "Virginia set this land aside in a Military District: the land south of the Green River, west of the Cumberland Mountains, north of the Carolina line (today's Tennessee border), and east of the Tennessee River, with the Ohio River on the northwest.");
    var yl = add("ul", "kc-years kc-one"), li1 = document.createElement("li"), li2 = document.createElement("li"); yl.appendChild(li1); yl.appendChild(li2);
    link(li1, "https://web.sos.ky.gov/land/revwar.aspx", "Search the Revolutionary War Warrants");
    link(li2, "https://web.sos.ky.gov/land/wtrm.aspx", "Search the West of Tennessee River Military Patents");
    if (!statewide && JP[slug]) {
      add("p", "kc-gnote", countyName() + " is in the Jackson Purchase, west of the Tennessee River. In the 1820s, Kentucky issued 242 patents here to Revolutionary War veterans, their heirs, or the people who bought their claims. Search them with the West of Tennessee River button above.");
    } else if (statewide) {
      add("p", "kc-gnote", "The West of Tennessee River patents are in the Jackson Purchase: today's Ballard, Calloway, Carlisle, Fulton, Graves, Hickman, Marshall, and McCracken Counties. In the 1820s, Kentucky issued 242 of them to Revolutionary War veterans, their heirs, or the people who bought their claims.");
    }
    add("h3", "", "Step by Step");
    list("ol", [
      "Search the Revolutionary War Warrants for the soldier's name. You can also search by warrant number, or by the name of someone he sold the warrant to. Try other spellings.",
      "Open his warrant. It shows the warrant number and a scanned page from the warrants register.",
      "Look at the field called Authorized. It lists the Kentucky patents his warrant paid for, marked VA (Virginia), OK (Old Kentucky), or WTRM (West of Tennessee River). Each one links to scans of that patent file. A star (*) beside a patent means his own warrant is inside that file.",
      "Read the survey in the patent file. It names the creek or river the land lay on, and often the neighbors' tracts. That tells you where the land was and which county it is in today.",
      "If the grant went to someone else, he probably sold his warrant. Those sales are called assignments, and the grant was issued to the last person who held the warrant.",
      "To follow the land after the grant, look for deeds and wills at the county clerk's office of the county where the land lay. The Land Office does not hold those."
    ]);
    add("h3", "", "If You Don't Find Him");
    list("ul", [
      "The database covers 4,748 warrants Virginia issued to its own Revolutionary War veterans, from August 8, 1782, to October 29, 1793. Soldiers from other states are not in it.",
      "If the Authorized field is blank, no Kentucky patent was found. The warrant may never have been used, or it may have been used in Virginia's Military District in Ohio.",
      "Kentucky's military land covers only the French and Indian War, Lord Dunmore's War, and the Revolutionary War. Warrants for the War of 1812, the Mexican War, and the Civil War were federal and were used in other states, so they are not here.",
      "For his service, look for his Revolutionary War pension or bounty-land file at the National Archives, free online."
    ]);
    var nl = add("ul", "kc-years kc-one"), li3 = document.createElement("li"); nl.appendChild(li3);
    link(li3, "https://catalog.archives.gov/id/300022", "Revolutionary War pension and bounty-land files (National Archives)");
    function drop(title) { var d = add("details"), sm = document.createElement("summary"); sm.textContent = title; sm.className = "kc-allsoc"; d.appendChild(sm); return d; }
    function para(parent, text) { var e = document.createElement("p"); e.textContent = text; parent.appendChild(e); return e; }
    function items(parent, rows) { var l = document.createElement("ul"); rows.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); parent.appendChild(l); return l; }
    var d1 = drop("How many acres for what rank?");
    para(d1, "Virginia set its own land bounty, much larger than the federal one. The Land Office lists these amounts for Virginia's Revolutionary War veterans:");
    items(d1, [
      "Soldier or sailor who served a three-year enlistment, or until the war ended: 100 acres",
      "Noncommissioned officer who served a three-year enlistment: 200 acres",
      "Soldier or sailor who served through the whole war: 400 acres",
      "Noncommissioned officer who served through the whole war: 400 acres",
      "Cornet, ensign, or lieutenant (subaltern): 2,000 to 2,666 acres",
      "Surgeon's mate, surgeon, or chaplain: 2,666 to 8,000 acres",
      "Captain: 3,000 to 4,666 acres",
      "Major: 4,000 to 5,333 acres",
      "Lieutenant colonel: 4,500 to 6,666 acres",
      "Colonel: 5,000 to 8,888 acres",
      "Brigadier general: 10,000 acres or more",
      "Major general: 15,000 to 17,500 acres"
    ]);
    para(d1, "If a man died in service, his heirs received the same amount he would have.");
    para(d1, "The acreage is a clue to rank, not proof. The officers' amounts overlap, one patent can combine several warrants, and warrants were often sold or split. To qualify at all, a man had to serve at least three years in a row in a Virginia or Continental unit. Militia service did not count.");
    var rp = para(d1, "His rank and length of service are written on his Virginia land office military certificate, kept by the Library of Virginia: ");
    link(rp, "https://lva-virginia.libguides.com/bounty-claims/home", "Revolutionary War bounty land claims (Library of Virginia)");
    var acr = para(d1, "Source: the Land Office's ");
    link(acr, "https://www.sos.ky.gov/land/military/revwar/Pages/Revolutionary-War-Allotments.aspx", "Revolutionary War Allotments"); acr.appendChild(document.createTextNode(" page, restated here."));
    var d2 = drop("Virginia land or federal land?");
    para(d2, "Kentucky's military patents came from Virginia's warrants, because Kentucky was part of Virginia during the Revolution. Congress also promised land, on a much smaller scale. Its 1776 resolution gave a private or noncommissioned officer 100 acres, an ensign 150, a lieutenant 200, a captain 300, a major 400, a lieutenant colonel 450, and a colonel 500. In 1780 it added 850 acres for a brigadier general and 1,100 for a major general.");
    para(d2, "Those federal warrants were used in the U.S. Military District of Ohio, not in Kentucky. Later federal bounty land, for the War of 1812, the Mexican War, and the acts that followed, was used in public-land states such as Missouri and Illinois, never in Kentucky.");
    para(d2, "So a Kentucky military patent points to Virginia service in the Revolution, or earlier in the French and Indian War or Lord Dunmore's War. A federal bounty-land application may still be in his National Archives pension file, linked above.");
    add("h3", "", "Copies and Help");
    var p = add("p", "", "The scans online are free. Paper copies can be ordered from the Land Office with its ");
    link(p, "https://web.sos.ky.gov/land/orderform.aspx", "order form"); p.appendChild(document.createTextNode(". You don't pay in advance; an invoice comes with your copies. For questions, call the Land Office at (502) 564-3490, or read its "));
    link(p, "https://www.sos.ky.gov/land/military/revwar/Pages/Research.aspx", "research help"); p.appendChild(document.createTextNode("."));
    add("p", "kc-gnote", "Sources: Kentucky Secretary of State, Land Office (sos.ky.gov); the National Archives; and the Library of Virginia. Facts are restated in KHGN's own words. These links open those sites in a new tab. KHGN, Inc. is not affiliated with any of them. This guide is for family history only and is not legal advice about land titles.");
  }
  function renderCourts(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(items) { var l = add("ul"); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; parent.appendChild(a); return a; }
    add("h3", "", "Kentucky Court Cases");
    add("p", "", "When a Kentucky dispute was appealed to the state's highest court, the Court of Appeals, its decision was printed in the Kentucky Reports. Harvard Law School's Caselaw Access Project has scanned every volume, from the 1780s to 1951, and made them free to read. Land disputes, estates and heirs, divorces, debts, and criminal appeals all name the people involved, often with dates, places, and witnesses. These cases often don't turn up in Google or other search engines, so the volume lists here are the surest way to find them.");
    add("h3", "", "Find the volumes for your years");
    var f = add("form", "kc-ns"); f.setAttribute("aria-label", "Find Kentucky Reports volumes by year");
    var yr = add("div", "kc-yrs", "", f);
    function yfield(id, label, val) {
      var w = add("div", "", "", yr), lb = add("label", "", label, w); lb.setAttribute("for", id);
      var i = add("input", "", "", w); i.type = "number"; i.id = id; i.inputMode = "numeric"; i.value = val; return i;
    }
    var fy = yfield("kc-cc-from", "From year", ccState.from), ty = yfield("kc-cc-to", "To year", ccState.to);
    var h = add("p", "kc-hint", "For example: from 1903 to 1906. For one year, fill in just the first box.", f); h.id = "kc-cc-hint"; fy.setAttribute("aria-describedby", h.id);
    var sb = add("button", "", "Show the volumes", f); sb.type = "submit";
    var st = add("div", "", "", f); st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    function show() {
      st.textContent = "";
      var y1 = parseInt(ccState.from, 10), y2 = parseInt(ccState.to, 10);
      if (!y1 && !y2) { return false; }
      if (!y1) { y1 = y2; } if (!y2) { y2 = y1; }
      if (y1 > y2) { var t = y1; y1 = y2; y2 = t; }
      var hits = [];
      KY_VOLS.forEach(function (r, i) {
        var est = /~$/.test(r), m = r.replace("~", "").split("-"), a = parseInt(m[0], 10), b = parseInt(m[1] || m[0], 10);
        if (a <= y2 && b >= y1) { hits.push({ vol: i + 1, years: (a === b ? String(a) : a + "–" + b), est: est }); }
      });
      var span = y1 === y2 ? String(y1) : y1 + " to " + y2;
      if (!hits.length) { add("p", "kc-hint", "No volumes cover " + span + ". The Kentucky Reports run from 1785 to 1951.", st); return true; }
      add("p", "kc-hint", hits.length === 1 ? "1 volume covers " + span + ":" : hits.length + " volumes cover " + span + ":", st);
      var ul = add("ul", "kc-papers", "", st);
      hits.forEach(function (x) {
        var li = document.createElement("li"); ul.appendChild(li);
        var lbl = "Volume " + x.vol + " (" + (x.est ? "about " : "") + x.years + ")";
        link(li, "https://case.law/caselaw/?reporter=ky&volume=" + x.vol, lbl).setAttribute("aria-label", lbl + ", Kentucky Reports (opens case.law in a new tab)");
      });
      if (hits.length > 25) { add("p", "kc-hint", "That's a long list. A shorter span of years is easier to search.", st); }
      return true;
    }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      ccState = { from: fy.value.trim(), to: ty.value.trim() };
      if (!show()) { add("p", "kc-hint", "Please type a year in the From box.", st); fy.focus(); }
    });
    if (ccState.from || ccState.to) { show(); }
    add("h3", "", "Searching a volume");
    list(["Each volume page lists every case with its year. Press Ctrl+F (on a phone, choose \"Find on page\") and type a surname.",
      "Click a case name to read it, or choose \"View scanned PDF\" to see the printed page.",
      "The readable text was made by a computer from the scans, and it has slips, such as \"ho\" for \"he.\" If Find on page misses a name, try part of it, and check the scanned PDF for the exact wording.",
      "A case decided late in a year may be printed in the next volume, so check the volumes on either side too."]);
    add("h3", "", "Reading a case name");
    list(["Smith v. Jones: \"v.\" means versus. The first name is usually the person who appealed.",
      "Commonwealth v. Smith: usually a criminal case, with the state prosecuting Smith.",
      "Smith's Adm'r or Smith's Ex'r: the administrator or executor of Smith's estate, which tells you Smith had died.",
      "Heirs of Smith: the people who inherited from Smith, often named one by one inside the case."]);
    add("h3", "", "Only part of the story");
    add("p", "", "Only cases appealed to the high court were printed. Most lawsuits ended in the county's own circuit court, and those papers stay with the county's records.");
    add("p", "kc-gnote", "Source: Caselaw Access Project, Harvard University (case.law), including the list of years in each volume. These links open case.law in a new tab. KHGN, Inc. is not affiliated with Harvard. This guide is for family history only and is not legal advice. Years marked \"about\" are estimated from the volumes around them.");
  }
  /* ---- Training invitation (More menu): the Tipple Trial, first stop on the Trailhead ---- */
  var trainingHref = "/tipple-trial.html";
  function renderTraining(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    add("h3", "", "New to KHGN? Start with the Tipple Trial");
    add("p", "", "We cordially invite you to try the Tipple Trial, the first stop on KHGN's Trailhead training. It shows you how our Facebook groups work: how to post, share your family's photos and stories, and follow the group rules so your posts reach the people who can help.");
    add("p", "", "The whole trial takes about two hours, in four stages of about half an hour each. You don't have to do it all at once. Finish a stage today, and come back for the next one whenever you're ready.");
    add("p", "", "When you've finished all four stages, you're welcome to go further. If you enjoy it, you might decide to volunteer with KHGN, and the training continues as you grow with us.");
    var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"); yl.appendChild(li);
    var a = document.createElement("a"); a.href = trainingHref; a.textContent = "Start the Tipple Trial"; li.appendChild(a);
    var p = add("p", "kc-gnote"), t = document.createElement("a");
    t.href = "/game-portal.html"; t.textContent = "See all our training at the Trailhead"; p.appendChild(t);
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
    if (crier && !crierPlaced) {
      crierPlaced = true;
      var m = crier.querySelector(".tc-mast"), b = crier.querySelector(".tc-break"), n = crier.querySelector(".tc-notice");
      if (m) { m.parentNode.removeChild(m); }
      if (b) { b.parentNode.removeChild(b); }
      if (n && n.parentNode) { n.parentNode.hidden = true; }
      frontSub.textContent = "News from " + countyName() + "\u2019s old newspapers, transcribed by KHGN volunteers from items at least 100 years old.";
      bar.parentNode.insertBefore(crier, bar.nextSibling);
    }
    if (!hashDone && /^#(about|photos)$/.test(location.hash)) {
      var want = location.hash.slice(1), ws = document.getElementById(want);
      if (ws && (want !== "about" || !ws.hidden)) { hashDone = true; setTimeout(function () { openPanel(want === "about" ? "glance" : "photos", null); bar.scrollIntoView(); }, 50); }
    }
  }
  function buildFront() {
    front = document.createElement("div"); front.className = "kc-front"; front.id = "kc-front";
    var h = document.createElement("h2"); h.textContent = "The Town Crier"; front.appendChild(h);
    var hear = document.createElement("p"); hear.className = "kc-hear"; hear.textContent = "Hear ye, hear ye! Read all about it!"; front.appendChild(hear);
    frontSub = document.createElement("p"); frontSub.className = "kc-fsub";
    frontSub.textContent = "Stories from " + countyName() + "\u2019s old newspapers are on the way. Until then, use the menus below to read the old papers at the Library of Congress.";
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
    var tcCats = (has["town-crier"] && window.KHGN_SHOW_CATEGORY && window.KHGN_CATEGORIES) ? window.KHGN_CATEGORIES : [];
    if (cats.length || tcCats.length) {
      addDrop("Categories", "", function (m) {
        if (has.photos) { menuLink(m, "#photos", has.photos); }
        if (tcCats.length) {
          tcCats.forEach(function (c) {
            menuButton(m, c.name + " (" + c.count + ")", function () { closeDrop(); window.KHGN_SHOW_CATEGORY(c.name); });
          });
        } else {
          ["tc-feuds", "tc-obituaries"].forEach(function (id) { if (has[id]) { menuLink(m, "#" + id, has[id]); } });
        }
        ["getting-started", "events"].forEach(function (id) { if (has[id]) { menuLink(m, "#" + id, has[id]); } });
      }, cats);
    }

    var crier = addDrop("The Town Crier", "kc-tc", function (m) {
      if (has["town-crier"]) { menuLink(m, "#town-crier", "The Town Crier"); }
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
      else if (document.getElementById("tc-read")) {
        menuLink(m, "#tc-read", "Read a Newspaper");
      }
      if (document.getElementById("tc-find")) {
        menuLink(m, "#tc-searchbox", "Search for a Name").addEventListener("click", function () {
          setTimeout(function () { var f = document.getElementById("tc-find"); if (f) { f.focus({ preventScroll: true }); } }, 400);
        });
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
      menuButton(m, "Research Help", function () { openPanel("help", crier); });
    }, has["town-crier"] ? ["town-crier"] : []);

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
    fetch("photos.txt", { cache: "no-cache" }).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; })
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
