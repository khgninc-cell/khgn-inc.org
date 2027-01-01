/* ==================================================================
   KHGN, Inc. - Research guides for the county hubs
   ------------------------------------------------------------------
   khgn-county-obits.js loads this file the first time someone opens one
   of these guides from The Town Crier menu:
     Photos at the Library of Congress, Search the Newspapers,
     Battleship USS Kentucky, Civil War Soldier Photos, Records of Congress,
     Kentucky Maps, Kentucky Court Cases, Military Land Grants,
     and the KHGN Training invitation.
   New guides go here, so the main hub file rarely needs to change.
   ================================================================== */
(function () {
  "use strict";
  var ctx = null, guides = null, papers = null, trainingHref = "/tipple-trial.html";
  function sync(c) { if (c) { ctx = c; } guides = ctx.guides(); papers = ctx.papers(); trainingHref = ctx.trainingHref(); }
  function countyName() { return ctx.countyName(); }
  function hubSlug() { return ctx.hubSlug(); }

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
      return "https://www.loc.gov/search/?fa=original-format:map&q=kentucky" + (w.length ? "+" + w.map(encodeURIComponent).join("+") : "") + "&dates=" + y1 + "/" + y2;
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
    var rm = add("p"); rm.appendChild(document.createTextNode("Looking for county road maps from the 1930s on, with churches, schools and cemeteries? "));
    var rma = document.createElement("a"); rma.href = "#roadmaps"; rma.textContent = "Open the Old County Road Maps guide"; rma.addEventListener("click", function (e) { var b = [].slice.call(document.querySelectorAll("button")).filter(function (x) { return x.textContent.trim() === "Old County Road Maps"; })[0]; if (b) { e.preventDefault(); b.click(); } }); rm.appendChild(rma);
    rm.appendChild(document.createTextNode(" (Kentucky Transportation Cabinet)."));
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

  /* ---- Freedmen's Bureau Records (Smithsonian NMAAHC search portal) ---- */
  function renderFreedmen(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", text + " (opens the Smithsonian's site in a new tab)"); parent.appendChild(a); return a; }
    var statewide = document.body.hasAttribute("data-statewide"), cn = statewide ? "" : countyName().replace(/\s+County$/i, "");
    add("h3", "", "Freedmen's Bureau Records");
    add("p", "", "After the Civil War, the federal government set up the Bureau of Refugees, Freedmen, and Abandoned Lands, known as the Freedmen's Bureau. From 1865 to 1872, its offices kept records of people who had just come out of slavery: labor contracts, marriages, schools, rations, medical care, and complaints. For many African American families, these are the first records that name their ancestors after slavery. The Bureau had field offices in Kentucky.");
    add("p", "", "The Smithsonian's National Museum of African American History and Culture has put more than 1.7 million pages of these records into one free search. Volunteers indexed the names, dates, and places, and volunteers are still typing up the full text.");
    var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"); yl.appendChild(li);
    link(li, "https://nmaahc.si.edu/explore/freedmens-bureau", "Search the Freedmen's Bureau Records");
    add("h3", "", "Step by Step");
    list("ol", [
      "Open the search. Type the person's first and last name.",
      "In the Location box, type " + (cn ? "\"" + cn + " County\" or the name of a nearby town" : "a Kentucky county or town") + ". Spell out \"Kentucky\" in full, not \"KY.\"",
      "After you search, use the filters beside the results to narrow by State, County, or City.",
      "Open a record to see the scanned page. Read the whole page: one page often lists a family, or a whole group of workers on one farm.",
      "Write down the record's details, including its microfilm publication and page, so you or others can find it again."
    ]);
    add("h3", "", "Search Tips");
    list("ul", [
      "Try other spellings and nicknames, such as \"Wm\" for William. Clerks wrote names the way they heard them.",
      "Many people are listed by first name only, or with the surname of a former owner. Try a first name with the county.",
      "Put a phrase in quotes, such as a plantation or a town name.",
      "Type dates as month/day/year. Most records are from 1865 to 1872.",
      "The full text is still being typed by volunteers, so some pages can only be found by name, place, and date for now."
    ]);
    add("p", "kc-gnote", "Source: Freedmen's Bureau Search Portal, National Museum of African American History and Culture, Smithsonian Institution. Original records: National Archives (NARA), Record Group 105; Kentucky field offices, microfilm publication M1904. This link opens the Smithsonian's site in a new tab. KHGN, Inc. is not affiliated with the Smithsonian or the National Archives. These records are more than 150 years old.");
  }

  /* ---- National Archives (NARA): free records online ---- */
  function renderNARA(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", text + " (opens the National Archives site in a new tab)"); parent.appendChild(a); return a; }
    function btn(href, text) { var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"); yl.appendChild(li); return link(li, href, text); }
    var statewide = document.body.hasAttribute("data-statewide"), cn = statewide ? "" : countyName().replace(/\s+County$/i, "") + " County";
    add("h3", "", "The National Archives");
    add("p", "", "The National Archives and Records Administration (NARA) keeps the records of the federal government: census pages, military and pension files, land records, court cases, and more. Only part of it is online, but what is online is free. This guide points to the parts that help most with Kentucky families.");
    add("h3", "", "The 1950 Census");
    add("p", "", "The 1950 Census was released in 2022, after the 72 years the law requires. NARA put every page online, free, and you can search it by name.");
    btn("https://1950census.archives.gov/", "Search the 1950 Census");
    list("ol", [
      "Type the first and last name of the head of the household.",
      "Choose Kentucky, then " + (cn ? cn : "the county") + ". Narrowing by county gives far fewer, better matches.",
      "The names were read by a computer, so try other spellings. If you can't find a name, browse the county's pages instead.",
      "Open the page and read the whole household. Write down the sheet and line number."
    ]);
    add("h3", "", "Camp Nelson Deaths and Burials, 1864–1865");
    add("p", "", "Camp Nelson, in Jessamine County, was a large Union Army camp. Many United States Colored Troops enlisted and trained there, and refugee families lived there. NARA has put 259 of these records online, arranged alphabetically. A soldier's record gives his name, rank, unit, cause and date of death, and where he was buried. Records from the camp's Colored Refugee Home and Freedman's Hospital give the person's name, height, and date of death.");
    add("p", "kc-hint", "On the page, scroll to \"Inside this Series\" and press \"click here\" to see all 259 names and search within them.");
    btn("https://catalog.archives.gov/id/279423", "Camp Nelson Death and Burial Records");
    add("h3", "", "Search the National Archives Catalog");
    add("p", "", "The Catalog is NARA's search for everything it holds. Tens of millions of pages are scanned and can be read online.");
    btn("https://catalog.archives.gov/", "Search the National Archives Catalog");
    list("ul", [
      "Type a name or a place with the word Kentucky, such as a county name and \"Kentucky.\"",
      "After you search, use the filter for records that are available online, so you see only what you can read today.",
      "Put a phrase in quotes. Use OR between spellings, such as Smith OR Smyth.",
      "Many results are descriptions only. That tells you the record exists, even if it isn't scanned yet."
    ]);
    add("h3", "", "Freedmen's Bureau Records");
    add("p", "", "The originals of Kentucky's Freedmen's Bureau records are at the National Archives: Record Group 105, microfilm publication M1904, 133 rolls. To search them by name, use KHGN's Freedmen's Bureau Records guide.");
    var fp = add("p"), fa = document.createElement("a"); fa.href = "#freedmen"; fa.textContent = "Open the Freedmen's Bureau Records guide"; fp.appendChild(fa);
    add("h3", "", "What Isn't Online");
    add("p", "", "Most of NARA's holdings, including most military service and pension files, are not online yet. Some sites that sell memberships have copies of NARA records. KHGN does not link to paid sites. Check the free Catalog first, and ask in your county's Facebook group for help.");
    add("p", "kc-gnote", "Source: National Archives and Records Administration (archives.gov). These links open NARA's site in a new tab. KHGN, Inc. is not affiliated with the National Archives or any government agency.");
  }

  /* ---- Old County Road Maps (Kentucky Transportation Cabinet), data in /road-maps.txt ---- */
  function renderRoadMaps(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items, parent) { var l = add(tag, "", "", parent); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function link(parent, href, text, site) { var a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", text + " (opens " + site + " in a new tab)"); parent.appendChild(a); return a; }
    var statewide = document.body.hasAttribute("data-statewide"), cname = statewide ? "" : countyName().replace(/\s+County$/i, "");
    var BASE = "https://transportation.ky.gov/Planning/Maps/";
    add("h3", "", "Old County Road Maps");
    add("p", "", "In the late 1930s, the State-wide Highway Planning Survey mapped every county in Kentucky. The Kentucky Department of Highways made the maps in cooperation with the federal roads agency, part of the New Deal's public works program during the Great Depression. The maps were updated in later years, so most counties have maps from the 1930s or 1940s, the 1950s, and recent decades.");
    add("p", "", "These maps show more than roads. They mark churches, schools, and cemeteries along roads that have since been moved, closed, or forgotten. That makes them a strong aid for finding an old family cemetery.");
    var holder = add("div");
    if (statewide) {
      add("p", "kc-gnote", "Each county hub lists that county's own maps by year. Choose a county from the County Hubs to see them. Below are the Kentucky road maps of 1929 and 1939.", holder);
      var sl = add("ul", "kc-years", "", holder);
      [["1929KYF", "1929 front"], ["1929KYB", "1929 back"], ["1939KYF", "1939 front"], ["1939KYB", "1939 back"]].forEach(function (m) { var li = document.createElement("li"); sl.appendChild(li); link(li, BASE + m[0] + ".pdf", m[1], "the Transportation Cabinet's site"); });
    } else {
      add("p", "kc-hint", "Loading the " + cname + " County maps\u2026", holder);
      fetch("/road-maps.txt").then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
        holder.textContent = "";
        var rows = [];
        t.split(/\r?\n/).forEach(function (line) {
          if (!line.trim() || line.charAt(0) === "#") { return; }
          var p = line.split("|"); if (p.length < 3 || p[0].trim().toLowerCase() !== cname.toLowerCase()) { return; }
          rows.push({ year: p[1].trim(), file: p[2].trim(), side: (p[3] || "").trim() });
        });
        if (!rows.length) { add("p", "kc-hint", "We couldn't find maps for " + cname + " County. Try the Cabinet's Historical Maps page below.", holder); return; }
        rows.sort(function (a, b) { return a.year - b.year || (a.file < b.file ? -1 : 1); });
        add("p", "", cname + " County maps by year, oldest first. Each opens the map at the Transportation Cabinet's site. They are large files, so give them a moment to open.", holder);
        var ul = add("ul", "kc-years", "", holder);
        rows.forEach(function (r) {
          var lbl = r.year, part = r.file.match(/\((\d)of\d\)/), rev = r.file.match(/Rev\.([\d\-]+)/);
          if (part) { lbl += ", part " + part[1]; }
          if (r.side === "Front" || r.side === "Back") { lbl += " (" + r.side.toLowerCase() + ")"; }
          if (rev) { lbl += " (revised " + rev[1].replace("-", "\u2013") + ")"; }
          var li = document.createElement("li"); ul.appendChild(li);
          var a = link(li, BASE + encodeURIComponent(r.file) + ".pdf", lbl, "the Transportation Cabinet's site");
          a.setAttribute("aria-label", cname + " County map, " + lbl + " (opens the Transportation Cabinet's site in a new tab)");
        });
        if (Number(rows[0].year) > 1949) { add("p", "kc-gnote", "The Cabinet's list has no 1930s or 1940s map for " + cname + " County. The Kentucky State Archives, below, may have one.", holder); }
      }).catch(function () { holder.textContent = ""; add("p", "kc-hint", "The map list didn't load. Please try again in a moment.", holder); });
    }
    add("h3", "", "Finding a Lost Cemetery");
    list("ol", [
      "Open the oldest map. Find the cemetery mark, and note the road, creek, church, or school beside it.",
      "Open a later map of the same county. See whether that road was moved, renamed, or is gone.",
      "Match the creeks and ridges to a modern map. Creeks rarely move, even when roads do.",
      "Before you visit, ask the landowner's permission. Many old family cemeteries are on private land.",
      "Share what you find in your county's Facebook group, so others searching for that family can see it."
    ]);
    add("h3", "", "Reading the Maps");
    list("ul", [
      "Look in the map's legend (the key in the corner) to see the mark used for cemeteries, churches, and schools.",
      "Zoom in. These maps hold a lot of detail in small print.",
      "Some maps come in two parts or have a front and back. Open both."
    ]);
    add("h3", "", "More Places to Look");
    var ml = add("ul", "kc-years kc-one"), l1 = document.createElement("li"), l2 = document.createElement("li"); ml.appendChild(l1); ml.appendChild(l2);
    link(l1, "https://transportation.ky.gov/Planning/Pages/Historical-Maps.aspx", "The Cabinet's Historical Maps page", "the Transportation Cabinet's site");
    link(l2, "https://kdla.access.preservica.com/uncategorized/SO_da96b247-a470-4737-b6e6-d261fa3e137d/", "General Highway Maps, 1937\u20131951, at the Kentucky State Archives", "the Kentucky Department for Libraries and Archives site");
    add("p", "kc-gnote", "Maps: Kentucky Transportation Cabinet, Division of Planning. KHGN links to these maps with the Cabinet's permission and does not copy or post them. KHGN, Inc. is not affiliated with the Transportation Cabinet or any government agency.");
  }

  /* ---- American Battle Monuments Commission (overseas burials and the missing) ---- */
  function renderABMC(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function btn(href, text, site) { var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"), a = document.createElement("a"); yl.appendChild(li); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", text + " (opens " + site + " in a new tab)"); li.appendChild(a); return a; }
    add("h3", "", "Soldiers Buried Overseas: World War I and II");
    add("p", "", "Many Kentucky families never brought their soldier home. If a grandfather or great-uncle died in World War I or World War II but has no grave here, he may rest in an American military cemetery overseas, or his name may be carved on a Wall of the Missing.");
    add("p", "", "The American Battle Monuments Commission (ABMC) is the federal agency that cares for these cemeteries and memorials. Its free search covers more than 30,000 burials from World War I and more than 92,000 from World War II, along with those missing in action, lost, or buried at sea.");
    var HONOR = {"adair":"1","allen":"1","anderson":"1","ballard":"1","barren":"1","bath":"2","bell":"2","boone":"2","bourbon":"2","boyd":"3","boyle":"3","bracken":"3","breathitt":"4","breckinridge":"4","bullitt":"4","butler":"4","caldwell":"5","calloway":"5","campbell":"5-6","carlisle":"6","carroll":"6","carter":"6","casey":"6","christian":"7","clark":"7","clay":"7","clinton":"7","crittenden":"8","cumberland":"8","daviess":"8","edmonson":"9","elliott":"9","estill":"9","fayette":"9-10","fleming":"10","floyd":"10-11","franklin":"11","fulton":"11","gallatin":"11","garrard":"11-12","grant":"12","graves":"12","grayson":"12","green":"12","greenup":"13","hancock":"13","hardin":"13","harlan":"13-14","harrison":"14","hart":"14-15","henderson":"15","henry":"15","hickman":"15","hopkins":"15-16","jackson":"16","jefferson":"16-20","jessamine":"20","johnson":"20-21","kenton":"21-22","knott":"22","knox":"22-23","larue":"23","laurel":"23","lawrence":"23","lee":"23-24","leslie":"24","letcher":"24","lewis":"24-25","lincoln":"25","livingston":"25","logan":"25","lyon":"25","madison":"26","magoffin":"27","marion":"27","marshall":"27","martin":"27","mason":"27-28","mccracken":"25-26","mccreary":"26","mclean":"26","meade":"28","menifee":"28","mercer":"28","metcalfe":"28","monroe":"28","montgomery":"29","morgan":"29","muhlenberg":"29","nelson":"29","nicholas":"30","ohio":"30","oldham":"30","owen":"30","owsley":"30","pendleton":"30","perry":"30-31","pike":"31-32","powell":"32","pulaski":"32-33","robertson":"33","rockcastle":"33","rowan":"33","russell":"33","scott":"33","shelby":"34","simpson":"34","spencer":"34","taylor":"34","todd":"34","trigg":"34","trimble":"34","union":"34-35","warren":"35","washington":"35","wayne":"35","webster":"36","whitley":"36","wolfe":"36","woodford":"36"};
    var hcn = document.body.hasAttribute("data-statewide") ? "" : countyName().replace(/\s+County$/i, ""), hp = HONOR[hcn.toLowerCase()];
    add("h3", "", hp ? hcn + " County's World War II Honor List" : "Kentucky's World War II Honor List, by County");
    if (hp) {
      var hr = hp.split("-"), pg = hr.length < 2 ? "page " + hp : "pages " + hr[0] + (Number(hr[1]) - Number(hr[0]) > 1 ? " through " : " and ") + hr[1];
      add("p", "", "In 1946, the War Department printed a list of every Army and Army Air Forces soldier from Kentucky who died or was missing in World War II, arranged by county. " + hcn + " County's soldiers are on " + pg + ". Each entry gives the soldier's name, serial number, rank, and how he died.");
    } else {
      add("p", "", "In 1946, the War Department printed a list of every Army and Army Air Forces soldier from Kentucky who died or was missing in World War II, arranged by county, then by name. Each entry gives the soldier's name, serial number, rank, and how he died. Each county hub tells you which page to open.");
    }
    if (hp) {
      var hrr = hp.split("-"), pl = add("ul", "kc-years");
      for (var n = Number(hrr[0]); n <= Number(hrr[hrr.length - 1]); n++) {
        var pli = document.createElement("li"), pa = document.createElement("a"); pl.appendChild(pli);
        pa.href = "https://nara-media-001.s3.amazonaws.com/arcmedia/media/images/28/30/28-" + (2924 + n) + "a.gif"; pa.target = "_blank"; pa.rel = "noopener"; pa.textContent = "Page " + n;
        pa.setAttribute("aria-label", hcn + " County Honor List, page " + n + " (opens the National Archives page image in a new tab)"); pli.appendChild(pa);
      }
      add("p", "kc-hint", "Each page holds several counties. Look for the county name in capital letters, then the names below it, listed A to Z. Zoom in to read the small print.");
    }
    btn("https://www.archives.gov/research/military/ww2/army-casualties/kentucky.html", hp ? "All Kentucky counties: the full Honor List" : "Open Kentucky's Honor List at the National Archives", "the National Archives site");
    add("p", "kc-hint", "Connect the dots: find the name and serial number here, then search that serial number at ABMC, below, to see where he rests. Sailors and Marines are on a separate Kentucky list, arranged by name, not by county.");
    var nv = add("p"), na = document.createElement("a"); na.href = "https://www.archives.gov/research/military/ww2/navy-casualties/kentucky.html"; na.target = "_blank"; na.rel = "noopener"; na.textContent = "Navy, Marine Corps, and Coast Guard casualties from Kentucky"; nv.appendChild(na);
    add("h3", "", "Start Here: Kentucky's List at ABMC");
    add("p", "", "ABMC lists everyone who entered the service from Kentucky. It is a long list, so it works best when you scroll it for a surname.");
    btn("https://abmc.gov/db-place-entry/kentucky", "Kentucky Service Members at ABMC", "the ABMC site");
    add("h3", "", "Search by Name");
    btn("https://weremember.abmc.gov/s", "Search ABMC Burials and Memorials", "the ABMC site");
    list("ol", [
      "Type the last name, and the first name if you know it.",
      "Choose Kentucky as the place of entry. This is the state where he entered the service, which is usually, but not always, his home state.",
      "Choose the war to narrow the list.",
      "Open his record. It shows his rank, unit, branch, date of death, awards, and where he is buried or where his name is listed on a memorial. Many records also have a short note about how he died.",
      "Write down the cemetery and his grave location, or the memorial where his name is listed. Each record also offers a free Memorial Certificate you can print for the family."
    ]);
    add("h3", "", "Search Tips");
    list("ul", [
      "Try initials and nicknames. Records often use the name as the Army wrote it, such as \"Wm. H.\"",
      "If you know his service number, search by that. It finds the right man even when the name is common.",
      "No luck? He may have entered the service from another state. Change the place of entry to \"Any.\""
    ]);
    add("h3", "", "If He Was Brought Home");
    add("p", "", "This search does not include soldiers who died overseas and were brought back to the United States for burial. For them, and for veterans buried in national cemeteries or with a government headstone, use the VA's Nationwide Gravesite Locator. It also lists veterans with government headstones in family and church cemeteries, including some Confederate soldiers, and spouses buried with veterans in national cemeteries. Search by last name, and add a first name or dates to narrow the list.");
    btn("https://gravelocator.cem.va.gov/", "VA Nationwide Gravesite Locator", "the Department of Veterans Affairs site");
    add("p", "", "The Honolulu Memorial also honors service members missing from the Korean and Vietnam Wars.");
    add("p", "kc-gnote", "Source: American Battle Monuments Commission; National Archives (World War II Honor List of Dead and Missing, Kentucky, 1946, National Archives Identifier 305292); and U.S. Department of Veterans Affairs. These links open their sites in a new tab. KHGN, Inc. is not affiliated with any government agency.");
  }

  /* ---- USGS Historical Topographic Maps (topoView) ---- */
  function renderTopo(box) {
    function add(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } (parent || box).appendChild(e); return e; }
    function list(tag, items) { var l = add(tag); items.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; l.appendChild(li); }); return l; }
    function btn(href, text) { var yl = add("ul", "kc-years kc-one"), li = document.createElement("li"), a = document.createElement("a"); yl.appendChild(li); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text; a.setAttribute("aria-label", text + " (opens the U.S. Geological Survey site in a new tab)"); li.appendChild(a); return a; }
    var statewide = document.body.hasAttribute("data-statewide"), cn = statewide ? "" : countyName().replace(/\s+County$/i, "");
    add("h3", "", "Old Survey Maps, 1884 to 2006");
    add("p", "", "Since the 1880s, the U.S. Geological Survey (USGS) has mapped the land: hills and hollows, creeks, ridges, roads, and the names people gave them. More than 178,000 of these maps, printed from 1884 to 2006, have been scanned and can be viewed and downloaded free through a USGS tool called topoView.");
    add("p", "", "Most Kentucky counties have detailed maps from the 1950s and later. Some areas also have older maps, from the early 1900s, that show roads, creeks, towns, and place names with less detail. Some maps mark churches, schools, and cemeteries, but many small family cemeteries were left off.");
    btn("https://ngmdb.usgs.gov/topoview/viewer/", "Open topoView");
    add("h3", "", "Step by Step");
    list("ol", [
      "In the search box at the top, type a place and the word Kentucky: a town, a community, a creek, or " + (cn ? "\"" + cn + " County, Kentucky.\"" : "a county, such as \"Knox County, Kentucky.\""),
      "The map moves to that place. Click on the spot you want.",
      "A list of the maps that cover that spot appears, with the year each was printed. Each map is named for a town in it.",
      "Start with the oldest year. Open it to view it, or download it to keep.",
      "Open a newer year of the same map to see what changed."
    ]);
    add("h3", "", "Finding a Lost Cemetery");
    list("ul", [
      "Look at the names. A road, creek, branch, or hollow named for a cemetery, church, mill, or family often marks where one stood, such as a \"Cemetery Road\" or a \"Church Branch.\"",
      "The fine print is hard to read in the viewer. You can try downloading the map (the JPEG or PDF choice) and opening it on your computer to enlarge it further. Results vary from map to map.",
      "Note the creek and the ridge. Creeks and hills don't move, so they are the best way to find the same spot on a modern map.",
      "Compare it with the county road maps from the 1930s and later. A cemetery on an old survey map may sit on a road that no longer exists.",
      "Before you visit, ask the landowner's permission. Many old family cemeteries are on private land."
    ]);
    var rp = add("p"), ra = document.createElement("a"); ra.href = "#roadmaps"; ra.textContent = "Open the Old County Road Maps guide"; rp.appendChild(ra);
    add("p", "kc-gnote", "Source: U.S. Geological Survey, Historical Topographic Map Collection, viewed through topoView. This link opens the USGS site in a new tab. KHGN, Inc. is not affiliated with the USGS or any government agency.");
  }

  var RENDER = {
    locphotos: renderLocPhotos, newssearch: renderNewsSearch, uss: renderUSS, civilwar: renderCivilWar,
    congress: renderCongress, kymaps: renderKyMaps, courts: renderCourts, milland: renderMilLand, freedmen: renderFreedmen, nara: renderNARA, roadmaps: renderRoadMaps, abmc: renderABMC, topo: renderTopo, training: renderTraining
  };
  window.KHGN_RESEARCH = {
    kinds: Object.keys(RENDER),
    init: function (c) { sync(c); var p = c.preset(); if (p) { window.KHGN_NS_PRESET(p); } },
    render: function (kind, box, c) { sync(c); RENDER[kind](box); }
  };
})();
