/* ==================================================================
   KHGN, Inc. — Section tabs for every county page
   ------------------------------------------------------------------
   County Hub / The Town Crier / Community / Search Records /
   Volunteer & Training (a dropdown describing the free training).
   Loaded by the county hubs (khgn-county-obits.js), the Town Crier
   pages (khgn-town-crier.js) and the Community pages. One copy only.
   ================================================================== */
(function () {
  function slugOf() { var m = location.pathname.match(/\/counties\/([a-z0-9-]+)\//i); return m ? m[1].toLowerCase() : ""; }
  function init() {
    var b = document.body;
    if (!b.hasAttribute("data-county-ticker") || document.querySelector(".khgn-sections")) { return; }
    var slug = slugOf(); if (!slug) { return; }
    var p = location.pathname.toLowerCase();
    var here = /town-crier\.html$/.test(p) ? "crier" : /community\.html$/.test(p) ? "community" : "hub";
    var css = document.createElement("style");
    css.textContent =
      ".khgn-sections{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 20px;padding:0;list-style:none}" +
      ".khgn-sections a{display:inline-flex;align-items:center;min-height:54px;padding:12px 22px;border-radius:10px;font:700 19px 'Public Sans',Arial,sans-serif;text-decoration:none;background:#1C140F;color:#EDE0C8;border:2px solid #B08D57}" +
      ".khgn-sections a:hover{background:#3A2C20;color:#F6D57A}" +
      ".khgn-sections a[aria-current=page]{background:#D4AF6A;color:#1C140F;border-color:#D4AF6A}" +
      ".khgn-sections a[data-sec]{border-width:3px}" +
      ".khgn-sections a[data-sec=hub]{border-color:#D4AF6A}" +
      ".khgn-sections a[data-sec=crier]{border-color:#B5523F}" +
      ".khgn-sections a[data-sec=community]{border-color:#4F86B8}" +
      ".khgn-sections a[data-sec=search]{border-color:#7FA383}" +
      ".khgn-sections a[data-sec=hub][aria-current=page]{background:#D4AF6A;color:#1C140F}" +
      ".khgn-sections a[data-sec=crier][aria-current=page]{background:#7A2A1E;color:#fff;border-color:#B5523F}" +
      ".khgn-sections a[data-sec=community][aria-current=page]{background:#2F5F8A;color:#fff;border-color:#4F86B8}" +
      ".khgn-sections a[data-sec=search][aria-current=page]{background:#5E7D62;color:#fff;border-color:#7FA383}" +
      ".khgn-sections a:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".khgn-sections button{display:inline-flex;align-items:center;gap:8px;min-height:54px;padding:12px 22px;border-radius:10px;font:700 19px 'Public Sans',Arial,sans-serif;background:#1C140F;color:#EDE0C8;border:2px solid #B08D57;cursor:pointer}" +
      ".khgn-sections button:hover,.khgn-sections button[aria-expanded=true]{background:#3A2C20;color:#F6D57A}" +
      ".khgn-sections button:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".khgn-train{margin:-8px 0 22px;padding:20px 22px;border:3px solid #D4AF6A;border-radius:12px;background:#1C140F;color:#EDE0C8;font:18px/1.6 'Public Sans',Arial,sans-serif;max-width:760px}" +
      ".khgn-train h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:26px;margin:0 0 6px}" +
      ".khgn-train p{margin:0 0 12px;color:#EDE0C8}" +
      ".khgn-train a{display:inline-block;margin:4px 10px 4px 0;padding:12px 18px;border-radius:10px;font-weight:800;text-decoration:none;background:#D4AF6A;color:#1C140F}" +
      ".khgn-train a.ghost{background:transparent;color:#F6D57A;border:2px solid #D4AF6A}" +
      ".khgn-train a:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".khgn-jump{display:none;align-items:center;justify-content:center;width:100%;min-height:56px;margin:0 0 14px;padding:12px 18px;border-radius:10px;background:#D4AF6A;color:#1C140F;font:800 20px 'Public Sans',Arial,sans-serif;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.3)}" +
      "#town-crier article{scroll-margin-top:84px}" +
      ".khgn-jump:hover{background:#E0BE7E}.khgn-jump:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      "@media (max-width:640px){.khgn-jump{display:flex}" +
      ".khgn-sections.is-crier{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
      ".khgn-sections.is-crier li{display:flex}" +
      ".khgn-sections.is-crier a,.khgn-sections.is-crier button{width:100%;min-height:48px;padding:8px 10px;font-size:16px;justify-content:center;text-align:center;line-height:1.25}}";
    document.head.appendChild(css);
    var nav = document.createElement("nav"); nav.setAttribute("aria-label", "KHGN sections");
    var ul = document.createElement("ul"); ul.className = "khgn-sections"; nav.appendChild(ul);
    var base = "/counties/" + slug + "/";
    [["County Hub", base, here === "hub", "hub"],
     ["The Town Crier", base + "town-crier.html", here === "crier", "crier"],
     ["Community", base + "community.html", here === "community", "community"],
     ["Search Records", "/search.html?county=" + encodeURIComponent(slug), false, "search"]].forEach(function (t) {
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = t[1]; a.textContent = t[0]; a.setAttribute("data-sec", t[3]);
      if (t[2]) { a.setAttribute("aria-current", "page"); }
      li.appendChild(a); ul.appendChild(li);
    });
    /* Categories: on the Town Crier pages, the same category list as the hub's menu */
    var cp = null, cb = null;
    if (here === "crier") {
      var cli = document.createElement("li"); cb = document.createElement("button");
      cb.type = "button"; cb.textContent = "Categories \u25BE";
      cb.setAttribute("aria-expanded", "false"); cb.setAttribute("aria-controls", "khgn-cats");
      cli.appendChild(cb); ul.appendChild(cli);
      cp = document.createElement("div"); cp.id = "khgn-cats"; cp.className = "khgn-train"; cp.hidden = true;
      nav.appendChild(cp);
      cp.addEventListener("click", function (e) {
        var a = e.target.closest ? e.target.closest("a[data-cat]") : null; if (!a) { return; }
        e.preventDefault(); setC(false);
        var c = a.getAttribute("data-cat");
        if (window.KHGN_SHOW_CATEGORY) { window.KHGN_SHOW_CATEGORY(c); } else { location.hash = "cat=" + encodeURIComponent(c); }
        var t = document.getElementById("town-crier"); if (t) { t.scrollIntoView({ behavior: "smooth" }); }
      });
    }
    function fillCats() {
      var list = window.KHGN_CATEGORIES || [];
      if (!list.length) { cp.innerHTML = "<h2>Categories</h2><p>The stories are still loading. Please try again in a moment.</p>"; return; }
      var h = "<h2>Categories</h2><p>Show only the stories of one kind.</p>";
      list.forEach(function (c) { h += '<a class="ghost" href="#cat=' + encodeURIComponent(c.name) + '" data-cat="' + c.name.replace(/"/g, "&quot;") + '">' + c.name + " (" + c.count + ")</a>"; });
      h += '<p style="margin-top:12px"><a href="#" data-cat="">Show all stories</a></p>';
      if (list.some(function (c) { return c.name === "Community Letters"; })) {
        var sq = "/search.html?county=" + encodeURIComponent(slug) + "&type=Community%20Letters&keyword=";
        h += '<p style="margin-top:12px">Mentioned in the community letters:</p>' +
          '<a class="ghost" href="' + sq + 'born">Births (\u201cborn\u201d)</a>' +
          '<a class="ghost" href="' + sq + 'died">Deaths (\u201cdied\u201d)</a>' +
          '<a class="ghost" href="' + sq + 'married">Marriages (\u201cmarried\u201d)</a>' +
          '<a class="ghost" href="' + sq + 'visit">Visitors (\u201cvisit\u201d)</a>';
      }
      cp.innerHTML = h;
    }
    function setC(o) { if (!cp) { return; } if (o) { fillCats(); setOpen(false); setG(false); } cp.hidden = !o; cb.setAttribute("aria-expanded", o ? "true" : "false"); }
    /* Research Guides: on the Town Crier pages, one click to each hub guide */
    var gp = null, gb = null;
    if (here === "crier") {
      var gli = document.createElement("li"); gb = document.createElement("button");
      gb.type = "button"; gb.textContent = "Research Guides \u25BE";
      gb.setAttribute("aria-expanded", "false"); gb.setAttribute("aria-controls", "khgn-guides");
      gli.appendChild(gb); ul.appendChild(gli);
      gp = document.createElement("div"); gp.id = "khgn-guides"; gp.className = "khgn-train"; gp.hidden = true;
      var sw = slug === "kentucky", nm = sw ? "Kentucky" : (b.getAttribute("data-county-ticker") || "");
      var G = [["papers", nm + " Newspapers at the Library of Congress"], ["newssearch", "Search the Newspapers"], ["locphotos", "Photos at the Library of Congress"], ["milland", "Military Land Grants"], ["freedmen", "Freedmen's Bureau Records"], ["nara", "The National Archives"], ["roadmaps", "Old County Road Maps"], ["topo", "Old Survey Maps"], ["abmc", "Soldiers Buried Overseas"]];
      var S = [["courts", "Kentucky Court Cases"], ["kymaps", "Kentucky Maps"], ["congress", "Records of Congress"], ["civilwar", "Civil War Soldier Photos"], ["uss", "Battleship USS Kentucky"]];
      var html = '<h2>Research Guides</h2><p>Free guides that open on the ' + (sw ? "Statewide" : nm) + ' Hub.</p>';
      G.forEach(function (g) { html += '<a class="ghost" href="' + base + '#' + g[0] + '">' + g[1] + '</a>'; });
      html += '<p style="margin-top:12px">Statewide guides:</p>';
      S.forEach(function (g) { html += '<a class="ghost" href="/counties/kentucky/#' + g[0] + '">' + g[1] + '</a>'; });
      html += '<p style="margin-top:12px"><a href="' + base + '#help">Research Help</a></p>';
      gp.innerHTML = html;
      nav.appendChild(gp);
    }
    /* Volunteer & Training: a dropdown that says what the training is at first glance */
    var tli = document.createElement("li"), tb = document.createElement("button");
    tb.type = "button"; tb.textContent = "Volunteer & Training \u25BE";
    tb.setAttribute("aria-expanded", "false"); tb.setAttribute("aria-controls", "khgn-train");
    tli.appendChild(tb); ul.appendChild(tli);
    var tp = document.createElement("div"); tp.id = "khgn-train"; tp.className = "khgn-train"; tp.hidden = true;
    tp.innerHTML = '<h2>Volunteer, Learn and Grow</h2>' +
      '<p>Start with the <strong>Tipple Trial</strong>, KHGN\u2019s free training. It teaches privacy, copyright, and record release dates through real-life scenarios. Anyone can take it, with no sign-up.</p>' +
      '<p>Then learn <strong>The Perfect Post</strong> and <strong>Writing for The Town Crier</strong>, and enroll as a volunteer when you are ready to choose your path.</p>' +
      '<a href="/tipple-trial.html">Start the Tipple Trial</a><a class="ghost" href="/get-involved.html">See all the ways to volunteer</a>';
    nav.appendChild(tp);
    function setOpen(o) { tp.hidden = !o; tb.setAttribute("aria-expanded", o ? "true" : "false"); if (o && gp) { setG(false); } if (o) { setC(false); } }
    function setG(o) { if (!gp) { return; } gp.hidden = !o; gb.setAttribute("aria-expanded", o ? "true" : "false"); if (o) { setOpen(false); setC(false); } }
    tb.addEventListener("click", function () { setOpen(tp.hidden); });
    if (gb) { gb.addEventListener("click", function () { setG(gp.hidden); }); }
    if (cb) { cb.addEventListener("click", function () { setC(cp.hidden); }); }
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") { return; }
      if (!tp.hidden) { setOpen(false); tb.focus(); }
      if (gp && !gp.hidden) { setG(false); gb.focus(); }
      if (cp && !cp.hidden) { setC(false); cb.focus(); }
    });
    document.addEventListener("click", function (e) { if (!nav.contains(e.target)) { setOpen(false); setG(false); setC(false); } });
    var after = here === "crier" ? document.querySelector(".tc-masthead") : null;
    after = after || document.querySelector("p.legal") || document.querySelector("h1");
    if (after) { after.parentNode.insertBefore(nav, after.nextSibling); }
    if (here === "crier") {
      ul.classList.add("is-crier");
      /* phones: a "Read the stories" button right under the masthead, and the Facebook buttons moved below the stories */
      var jump = document.createElement("a"); jump.className = "khgn-jump"; jump.href = "#town-crier"; jump.textContent = "Read the stories \u2193"; jump.hidden = true;
      nav.parentNode.insertBefore(jump, nav);
      jump.addEventListener("click", function (e) {
        var first = null, arts = document.querySelectorAll("#town-crier article");
        for (var i = 0; i < arts.length; i++) { if (arts[i].offsetParent) { first = arts[i]; break; } }
        if (first) { e.preventDefault(); first.scrollIntoView({ behavior: "smooth", block: "start" }); try { first.setAttribute("tabindex", "-1"); first.focus({ preventScroll: true }); } catch (x) {} }
      });
      var tries = 0, t = setInterval(function () {
        var tc = document.getElementById("town-crier"), n = tc ? tc.querySelectorAll("article").length : 0;
        if (n || ++tries > 50) {
          clearInterval(t);
          if (n) { jump.textContent = "Read the stories (" + n + ") \u2193"; jump.hidden = false; jump.removeAttribute("hidden"); }
          var fb = document.querySelector("body > .tabs");
          if (fb && tc && tc.parentNode === fb.parentNode) { tc.parentNode.insertBefore(fb, tc.nextSibling); }
        }
      }, 200);
    }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
