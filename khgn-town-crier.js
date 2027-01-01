/* ==================================================================
   KHGN, Inc. — The Town Crier, standalone pages
   ------------------------------------------------------------------
   Used by counties/<county>/town-crier.html. It reads the same files
   as the county hub (news.txt, obituaries.txt, other-news.txt,
   issues.txt in that county's folder) and builds the same Town Crier,
   with the same issue addresses (#issue=...), so links work the same
   way on both pages. Copied from khgn-county-obits.js; keep the two in
   step until the Town Crier is moved off the hubs.
   ================================================================== */
(function () {
  "use strict";
  var SEARCH_MIN = 3;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function slug(t) { return "tc-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function khgnHasFile(name) {
    /* /story-files.json lists which files each county folder has, so pages skip files that are not there (fewer "Not Found" errors). If the list cannot be read, every file is tried as before. */
    var m = location.pathname.match(/\/counties\/([a-z0-9-]+)\//i);
    if (!m || /\//.test(name)) { return Promise.resolve(true); }
    if (!window.__khgnFiles) { window.__khgnFiles = fetch("/story-files.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
    var slug = m[1].toLowerCase();
    return window.__khgnFiles.then(function (f) { return !(f && f.counties && f.counties[slug]) || f.counties[slug].indexOf(name) >= 0; });
  }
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
      var mc = location.hash.match(/^#cat=(.+)$/i);
      if (mc) { var cn = decodeURIComponent(mc[1]); setTimeout(function () { showCategory(cn, true); }, 50); return true; }
      return false;
    }
    if (!fromHash(true) && location.hash) {
      /* #town-crier, #tc-..., or a story's own id (the county ticker links to the newest stories) */
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target && (/^#(town-crier|tc-)/.test(location.hash) || target.tagName === "ARTICLE")) { setTimeout(function () { target.scrollIntoView(); }, 60); }
    }
    window.addEventListener("hashchange", function () { fromHash(true); });

    /* a standing ask for volunteers, on every county edition */
    if (!document.body.hasAttribute("data-statewide") && !document.getElementById("tc-vol")) {
      var cn = document.body.getAttribute("data-county-ticker") || "this county";
      var vol = el("p", "tc-vol"); vol.id = "tc-vol";
      vol.appendChild(document.createTextNode("Help find and share more of " + cn + "\u2019s old news. "));
      var va = el("a", "", "Ask about volunteering"); va.href = "/volunteer-form.html"; vol.appendChild(va);
      vol.appendChild(document.createTextNode("."));
      var vs = el("style"); vs.textContent = "#tc-vol{margin:22px 0 18px;padding:12px 16px;border:2px dashed #B08D57;border-radius:10px;font-size:18px;line-height:1.5;color:#EDE0C8}#tc-vol a{font-weight:700;color:#F6D57A}";
      document.head.appendChild(vs); wrap.appendChild(vol);
    }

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
      if (arts.length || obits.length || extra.length) { build(arts, obits, extra); } else { var em = document.getElementById("tc-empty"); if (em) { em.hidden = false; } }
    });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();


/* Section tabs (County Hub / The Town Crier / Community / Search Records / Training) */
(function () { if (document.querySelector('script[src="/khgn-sections.js"]')) { return; } var s = document.createElement("script"); s.src = "/khgn-sections.js"; s.defer = true; document.head.appendChild(s); })();

/* District group buttons: read from /districts.txt, so they stay current.
   Each line: Group name | Facebook link | County, County, County */
(function () {
  function init() {
    var b = document.body, tabs = document.querySelector("body > .tabs") || document.querySelector(".tabs");
    if (!tabs || b.hasAttribute("data-statewide") || tabs.querySelector(".tab-district")) { return; }
    var county = (b.getAttribute("data-county-ticker") || "").replace(/\s+county$/i, "").trim().toLowerCase();
    if (!county) { return; }
    fetch("/districts.txt").then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
      var after = tabs.querySelector('a[href*="kentuckhistoryandgenealogynetwork"]');
      t.split(/\r?\n/).forEach(function (line) {
        line = line.trim(); if (!line || line.charAt(0) === "#") { return; }
        var p = line.split("|").map(function (x) { return x.trim(); });
        if (p.length < 3 || !/^https:\/\/www\.facebook\.com\//.test(p[1])) { return; }
        var cs = p[2].split(",").map(function (x) { return x.trim().toLowerCase(); });
        if (cs.indexOf(county) === -1) { return; }
        var a = document.createElement("a"); a.className = "tab tab-fb tab-district"; a.href = p[1]; a.target = "_blank"; a.rel = "noopener";
        a.textContent = p[0].replace(/ County Kentucky History and Genealogy Network, Inc\.$/, "") + " District Group on Facebook";
        if (after) { tabs.insertBefore(a, after); } else { tabs.appendChild(a); }
      });
    }).catch(function () {});
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
