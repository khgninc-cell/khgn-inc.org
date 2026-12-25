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
      ".khgn-sections a:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".khgn-sections button{display:inline-flex;align-items:center;gap:8px;min-height:54px;padding:12px 22px;border-radius:10px;font:700 19px 'Public Sans',Arial,sans-serif;background:#1C140F;color:#EDE0C8;border:2px solid #B08D57;cursor:pointer}" +
      ".khgn-sections button:hover,.khgn-sections button[aria-expanded=true]{background:#3A2C20;color:#F6D57A}" +
      ".khgn-sections button:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".khgn-train{margin:-8px 0 22px;padding:20px 22px;border:3px solid #D4AF6A;border-radius:12px;background:#1C140F;color:#EDE0C8;font:18px/1.6 'Public Sans',Arial,sans-serif;max-width:760px}" +
      ".khgn-train h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:26px;margin:0 0 6px}" +
      ".khgn-train p{margin:0 0 12px;color:#EDE0C8}" +
      ".khgn-train a{display:inline-block;margin:4px 10px 4px 0;padding:12px 18px;border-radius:10px;font-weight:800;text-decoration:none;background:#D4AF6A;color:#1C140F}" +
      ".khgn-train a.ghost{background:transparent;color:#F6D57A;border:2px solid #D4AF6A}" +
      ".khgn-train a:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}";
    document.head.appendChild(css);
    var nav = document.createElement("nav"); nav.setAttribute("aria-label", "KHGN sections");
    var ul = document.createElement("ul"); ul.className = "khgn-sections"; nav.appendChild(ul);
    var base = "/counties/" + slug + "/";
    [["County Hub", base, here === "hub"],
     ["The Town Crier", base + "town-crier.html", here === "crier"],
     ["Community", base + "community.html", here === "community"],
     ["Search Records", "/search.html?county=" + encodeURIComponent(slug), false]].forEach(function (t) {
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = t[1]; a.textContent = t[0];
      if (t[2]) { a.setAttribute("aria-current", "page"); }
      li.appendChild(a); ul.appendChild(li);
    });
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
    function setOpen(o) { tp.hidden = !o; tb.setAttribute("aria-expanded", o ? "true" : "false"); }
    tb.addEventListener("click", function () { setOpen(tp.hidden); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !tp.hidden) { setOpen(false); tb.focus(); } });
    document.addEventListener("click", function (e) { if (!tp.hidden && !nav.contains(e.target)) { setOpen(false); } });
    var after = here === "crier" ? document.querySelector(".tc-masthead") : null;
    after = after || document.querySelector("p.legal") || document.querySelector("h1");
    if (after) { after.parentNode.insertBefore(nav, after.nextSibling); }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
