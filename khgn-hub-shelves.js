/* KHGN county hub "shelves": the hub's menus shown as open, described cards,
   plus "How this hub works", links to the rest of KHGN.
   Reads the hub's own menus (built by khgn-county-obits.js), so it always matches them. */
(function () {
  "use strict";
  if (!/\/counties\/[a-z0-9-]+\/(index\.html)?$/i.test(location.pathname)) { return; }

  var DESC = {
    "County Facts and History": "The county seat, when the county was formed, and a short history with sources.",
    "About KHGN, Inc.": "Who we are and what we do.",
    "Read The Town Crier": "Old newspaper stories from this county, typed word for word by KHGN volunteers.",
    "Search for a Name": "Look for a family name in this county's Town Crier stories.",
    "Read a Newspaper": "Read a whole old newspaper issue, page by page, at the Library of Congress.",
    "Search the Newspapers": "Search the old Kentucky newspapers saved at the Library of Congress.",
    "Photos at the Library of Congress": "Old photographs of this county and its people.",
    "Military Land Grants": "Land granted to soldiers for their service, and how to find the records.",
    "Freedmen's Bureau Records": "Records of formerly enslaved people and families after the Civil War.",
    "The National Archives": "Census, military and other federal records, and how to search them.",
    "Old County Road Maps": "State highway maps of this county, drawn in the 1930s through the 1950s.",
    "Old Survey Maps": "Old U.S. Geological Survey maps showing towns, roads and creeks.",
    "Soldiers Buried Overseas": "Kentuckians buried or remembered in American military cemeteries abroad.",
    "Research Help": "Where to start, and what to do when you get stuck.",
    "Training: Start the Tipple Trial": "KHGN's free first training for volunteers."
  };
  var SKIP_GUIDES = { "Read The Town Crier": 1, "Search for a Name": 1 };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text != null) { e.textContent = text; } return e; }
  function menuBtn(label) {
    var bs = document.querySelectorAll(".kc-jump button.kc-b");
    for (var i = 0; i < bs.length; i++) { if (bs[i].textContent.indexOf(label) === 0) { return bs[i]; } }
    return null;
  }
  function readMenu(label) {
    var b = menuBtn(label); if (!b) { return []; }
    var sx = window.scrollX, sy = window.scrollY, act = document.activeElement;
    b.click();
    var m = document.getElementById(b.getAttribute("aria-controls")), out = [];
    if (m) {
      m.querySelectorAll("a,button,.kc-note").forEach(function (x) {
        if (x.classList.contains("kc-note")) { out.push({ note: x.textContent.trim() }); return; }
        out.push({ label: x.textContent.trim(), href: x.tagName === "A" ? x.getAttribute("href") : null, tab: x.getAttribute("target") === "_blank" });
      });
    }
    b.click();
    if (act && act.focus) { try { act.focus({ preventScroll: true }); } catch (e) {} } else if (document.activeElement) { document.activeElement.blur(); }
    window.scrollTo(sx, sy);
    return out;
  }
  function runItem(menuLabel, itemLabel) {
    var b = menuBtn(menuLabel); if (!b) { return; }
    b.click();
    var m = document.getElementById(b.getAttribute("aria-controls"));
    var hit = null;
    if (m) { m.querySelectorAll("a,button").forEach(function (x) { if (!hit && x.textContent.trim() === itemLabel) { hit = x; } }); }
    if (hit) { hit.click(); } else { b.click(); }
    var bar = document.querySelector(".kc-jump"); if (bar && bar.scrollIntoView) { bar.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
  function outside(href) { try { return new URL(href, location.href).host !== location.host; } catch (e) { return false; } }
  function linkItem(it) {
    var a = el("a", "hs-link"); a.href = it.href; a.textContent = it.label;
    if (it.tab || outside(it.href)) {
      a.target = "_blank"; a.rel = "noopener";
      var s = el("span", "hs-ext", " \u2197"); s.setAttribute("aria-hidden", "true"); a.appendChild(s);
      var sr = el("span", "hs-sr", " (opens in a new tab)"); a.appendChild(sr);
    }
    return a;
  }
  function row(it, menuLabel) {
    var li = el("li", "hs-item");
    if (it.href) { li.appendChild(linkItem(it)); }
    else { var b = el("button", "hs-open", it.label); b.type = "button"; b.addEventListener("click", function () { runItem(menuLabel, it.label); }); li.appendChild(b); }
    if (DESC[it.label]) { li.appendChild(el("span", "hs-desc", DESC[it.label])); }
    return li;
  }
  function shelf(title, intro, items, menuLabel) {
    var s = el("section", "hs-shelf"); s.appendChild(el("h3", null, title));
    if (intro) { s.appendChild(el("p", "hs-intro", intro)); }
    var ul = el("ul", "hs-list");
    items.forEach(function (it) { if (it.note) { ul.appendChild(el("li", "hs-note", it.note)); } else { ul.appendChild(row(it, menuLabel)); } });
    s.appendChild(ul); return s;
  }

  function css() {
    if (document.getElementById("hs-css")) { return; }
    var st = document.createElement("style"); st.id = "hs-css";
    st.textContent = [
      "#khgn-shelves{margin:18px 0 8px}",
      "#khgn-shelves h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:28px;margin:26px 0 10px}",
      ".hs-how{border:2px solid #D4AF6A;border-radius:12px;background:#1C140F;padding:16px 20px;margin:0 0 18px;color:#EDE0C8;font-size:18px;line-height:1.6}",
      ".hs-how p{margin:0 0 8px}.hs-how b{color:#F6D57A}",
      ".hs-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:0 0 8px}",
      ".hs-card{display:block;border:2px solid #B08D57;border-radius:12px;background:#2B211A;padding:14px 16px;color:#EDE0C8;text-decoration:none}",
      ".hs-card:hover,.hs-card:focus-visible{background:#3A2C20;outline:3px solid #F6D57A;outline-offset:2px}",
      ".hs-card b{display:block;font-family:'Rye',Georgia,serif;font-weight:400;font-size:22px;color:#D4AF6A;margin-bottom:6px}",
      ".hs-card span{display:block;font-size:17px;line-height:1.5}",
      ".hs-card ul{margin:8px 0 0;padding-left:20px;font-size:16px;color:#E0D0AC}",
      ".hs-card.tc{border-color:#B5523F}.hs-card.cm{border-color:#4F86B8}.hs-card.tt{border-color:#7FA383}",
      ".hs-shelves{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}",
      ".hs-shelf{border:1px solid #4A392A;border-radius:12px;background:#2B211A;padding:14px 18px;color:#EDE0C8}",
      ".hs-shelf h3{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:23px;margin:0 0 6px}",
      ".hs-intro{margin:0 0 10px;font-size:17px;line-height:1.55;color:#E0D0AC}",
      ".hs-list{list-style:none;margin:0;padding:0}",
      ".hs-item{padding:9px 0;border-top:1px solid #3A2C20}.hs-item:first-child{border-top:0}",
      ".hs-link,.hs-open{display:inline-block;min-height:30px;font:700 18px 'Public Sans',Arial,sans-serif;color:#E8C886;background:none;border:0;padding:0;text-align:left;cursor:pointer;text-decoration:underline;text-underline-offset:3px}",
      ".hs-link:hover,.hs-open:hover{color:#F6D57A}.hs-link:focus-visible,.hs-open:focus-visible{outline:3px solid #F6D57A;outline-offset:2px}",
      ".hs-desc{display:block;font-size:16px;line-height:1.5;color:#E0D0AC;margin-top:2px}",
      ".hs-note{padding:10px 0 2px;font-weight:700;color:#D4AF6A;border-top:1px solid #3A2C20}",
      ".hs-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
      ".hs-donate[hidden]{display:none}"
    ].join("");
    document.head.appendChild(st);
  }

  function build() {
    if (document.getElementById("khgn-shelves")) { return; }
    var bar = document.querySelector(".kc-jump"); if (!bar) { return; }
    css();
    var county = document.body.getAttribute("data-county-ticker") || "This county";
    var wrap = el("div"); wrap.id = "khgn-shelves";

    /* 1. How this hub works */
    var how = el("div", "hs-how");
    var p1 = el("p"); var b1 = el("b", null, "How this hub works. "); p1.appendChild(b1);
    p1.appendChild(document.createTextNode("KHGN, Inc. believes history and genealogy should always be free. This hub points you to free, open records, guides and maps for " + county + ". We do not keep the records ourselves; we link to them."));
    var p2 = el("p", null, "KHGN is independent of, and not affiliated with, the organizations and websites we link to.");
    var p3 = el("p"); var b3 = el("b", null, "Links to outside websites open in a new tab"); p3.appendChild(b3);
    p3.appendChild(document.createTextNode(" and are marked \u2197. When you are finished there, close that tab to come back here."));
    how.appendChild(p1); how.appendChild(p2); how.appendChild(p3);
    wrap.appendChild(how);

    /* 2. Around KHGN */
    wrap.appendChild(el("h2", null, "Around KHGN"));
    var cards = el("div", "hs-cards");
    function card(cls, href, title, text) {
      var a = el("a", "hs-card " + cls); a.href = href; a.appendChild(el("b", null, title)); a.appendChild(el("span", null, text)); cards.appendChild(a); return a;
    }
    /* the newest stories, in the same order as the ticker (window.KHGN_STORIES, from khgn-county-obits.js) */
    var newest = (window.KHGN_STORIES || []).map(function (x) { return x.title; });
    if (!newest.length) {
      var arts = document.querySelectorAll("#town-crier article h3, #town-crier article .tc-h");
      for (var i = 0; i < arts.length && newest.length < 3; i++) { var t = arts[i].textContent.trim(); if (t) { newest.push(t); } }
    }
    if (newest.length) {
      var tc = card("tc", "town-crier.html", "The Town Crier", "Old newspaper stories from " + county + ", typed word for word.");
      var ul = el("ul"); newest.slice(0, 3).forEach(function (t) { ul.appendChild(el("li", null, t)); });
      tc.appendChild(el("span", null, "Newest stories:")); tc.appendChild(ul);
    } else {
      card("tc", "/volunteer-form.html", "The Town Crier", "No stories yet for " + county + ". Volunteers are wanted to transcribe its old newspapers. Ask about volunteering.");
    }
    card("", "/socialmedia.html", "County Hub Navigator", "Jump to any of Kentucky's 120 county hubs.");
    card("cm", "community.html", "Community on Facebook", "Join the KHGN group for " + county + " and its neighbors.");
    card("tt", "/tipple-trial.html", "Start the Tipple Trial", "Free volunteer training, the first step on every Trail Route.");
    var don = card("", "/donation-portal.html", "Support KHGN", "Help keep history and genealogy free."); don.classList.add("hs-donate"); don.hidden = true;
    wrap.appendChild(cards);

    /* 3. The hub's menus, opened up */
    wrap.appendChild(el("h2", null, "On this hub"));
    var grid = el("div", "hs-shelves");
    var guides = readMenu("Research Guides").filter(function (it) { return !SKIP_GUIDES[it.label]; });
    if (guides.length) { grid.appendChild(shelf("Research Guides", "Step-by-step guides to free records. Each one opens in the box above.", guides, "Research Guides")); }
    var glance = readMenu("At a Glance");
    if (glance.length) { grid.appendChild(shelf("At a Glance", "The basics about " + county + " and about KHGN.", glance, "At a Glance")); }
    var cats = readMenu("Categories");
    if (cats.length) { grid.appendChild(shelf("Town Crier Categories", "Read only the stories of one kind.", cats, "Categories")); }
    var fb = readMenu("Facebook"), fbBox = null;
    if (fb.length) { fbBox = shelf("Facebook Groups", "KHGN's groups for " + county + " and the counties around it.", fb, "Facebook"); grid.appendChild(fbBox); }
    var nb = readMenu("Border Counties");
    if (nb.length) { grid.appendChild(shelf("Border Counties", "The hubs for the counties that touch " + county + ".", nb, "Border Counties")); }
    wrap.appendChild(grid);


    var front = document.getElementById("kc-front");
    var after = bar.closest(".kc-front") ? bar.closest(".kc-front") : (front || bar);
    after.parentNode.insertBefore(wrap, after.nextSibling);
    /* the bordering groups load into the open menu a moment later: open it quietly, wait, then read */
    (function () {
      var fbtn = menuBtn("Facebook"); if (!fbtn || !fbBox) { return; }
      var sx = window.scrollX, sy = window.scrollY, act = document.activeElement;
      fbtn.click();
      var m = document.getElementById(fbtn.getAttribute("aria-controls"));
      if (m) { m.style.visibility = "hidden"; }
      window.scrollTo(sx, sy);
      setTimeout(function () {
        var again = [];
        if (m) { m.querySelectorAll("a,button,.kc-note").forEach(function (x) {
          if (x.classList.contains("kc-note")) { again.push({ note: x.textContent.trim() }); return; }
          again.push({ label: x.textContent.trim(), href: x.tagName === "A" ? x.getAttribute("href") : null, tab: x.getAttribute("target") === "_blank" });
        }); }
        if (!m.hidden) { var sx2 = window.scrollX, sy2 = window.scrollY; fbtn.click(); window.scrollTo(sx2, sy2); }
        if (act && act.focus) { try { act.focus({ preventScroll: true }); } catch (e) {} } else if (document.activeElement) { document.activeElement.blur(); }
        m.style.visibility = "";
        var seen = {}; again = again.filter(function (it) { var k = (it.note || "") + "|" + (it.label || "") + "|" + (it.href || ""); if (seen[k]) { return false; } seen[k] = 1; return true; });
        if (again.length > fb.length) { var nb2 = shelf("Facebook Groups", "KHGN's groups for " + county + " and the counties around it.", again, "Facebook"); fbBox.parentNode.replaceChild(nb2, fbBox); fbBox = nb2; }
      }, 2500);
    })();
  }

  var tries = 0, t = setInterval(function () {
    var ok = document.querySelector(".kc-jump button.kc-b") && readMenuCount() >= 1;
    if (ok || ++tries > 60) { clearInterval(t); if (ok) { setTimeout(build, 600); } }
  }, 200);
  function readMenuCount() { return document.querySelectorAll(".kc-jump button.kc-b").length; }
})();
