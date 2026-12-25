/* ==================================================================
   KHGN, Inc. — Section tabs for every county page
   ------------------------------------------------------------------
   County Hub / The Town Crier / Community / Search Records / Training.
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
      ".khgn-sections a:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}";
    document.head.appendChild(css);
    var nav = document.createElement("nav"); nav.setAttribute("aria-label", "KHGN sections");
    var ul = document.createElement("ul"); ul.className = "khgn-sections"; nav.appendChild(ul);
    var base = "/counties/" + slug + "/";
    [["County Hub", base, here === "hub"],
     ["The Town Crier", base + "town-crier.html", here === "crier"],
     ["Community", base + "community.html", here === "community"],
     ["Search Records", "/search.html?county=" + encodeURIComponent(slug), false],
     ["Training", "/tipple-trial.html", false]].forEach(function (t) {
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = t[1]; a.textContent = t[0];
      if (t[2]) { a.setAttribute("aria-current", "page"); }
      li.appendChild(a); ul.appendChild(li);
    });
    var after = here === "crier" ? document.querySelector(".tc-masthead") : null;
    after = after || document.querySelector("p.legal") || document.querySelector("h1");
    if (after) { after.parentNode.insertBefore(nav, after.nextSibling); }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
