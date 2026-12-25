/* ==================================================================
   KHGN, Inc. — "Start with your county" chooser
   ------------------------------------------------------------------
   Shown on the home page and the County Hubs page, in any element
   with id="khgn-chooser". Pick a county, then one of three paths:
   County Hub, The Town Crier, or Community.
   ================================================================== */
(function () {
  var COUNTIES = [["adair", "Adair County"], ["allen", "Allen County"], ["anderson", "Anderson County"], ["ballard", "Ballard County"], ["barren", "Barren County"], ["bath", "Bath County"], ["bell", "Bell County"], ["boone", "Boone County"], ["bourbon", "Bourbon County"], ["boyd", "Boyd County"], ["boyle", "Boyle County"], ["bracken", "Bracken County"], ["breathitt", "Breathitt County"], ["breckinridge", "Breckinridge County"], ["bullitt", "Bullitt County"], ["butler", "Butler County"], ["caldwell", "Caldwell County"], ["calloway", "Calloway County"], ["campbell", "Campbell County"], ["carlisle", "Carlisle County"], ["carroll", "Carroll County"], ["carter", "Carter County"], ["casey", "Casey County"], ["christian", "Christian County"], ["clark", "Clark County"], ["clay", "Clay County"], ["clinton", "Clinton County"], ["crittenden", "Crittenden County"], ["cumberland", "Cumberland County"], ["daviess", "Daviess County"], ["edmonson", "Edmonson County"], ["elliott", "Elliott County"], ["estill", "Estill County"], ["fayette", "Fayette County"], ["fleming", "Fleming County"], ["floyd", "Floyd County"], ["franklin", "Franklin County"], ["fulton", "Fulton County"], ["gallatin", "Gallatin County"], ["garrard", "Garrard County"], ["grant", "Grant County"], ["graves", "Graves County"], ["grayson", "Grayson County"], ["green", "Green County"], ["greenup", "Greenup County"], ["hancock", "Hancock County"], ["hardin", "Hardin County"], ["harlan", "Harlan County"], ["harrison", "Harrison County"], ["hart", "Hart County"], ["henderson", "Henderson County"], ["henry", "Henry County"], ["hickman", "Hickman County"], ["hopkins", "Hopkins County"], ["jackson", "Jackson County"], ["jefferson", "Jefferson County"], ["jessamine", "Jessamine County"], ["johnson", "Johnson County"], ["kenton", "Kenton County"], ["knott", "Knott County"], ["knox", "Knox County"], ["larue", "LaRue County"], ["laurel", "Laurel County"], ["lawrence", "Lawrence County"], ["lee", "Lee County"], ["leslie", "Leslie County"], ["letcher", "Letcher County"], ["lewis", "Lewis County"], ["lincoln", "Lincoln County"], ["livingston", "Livingston County"], ["logan", "Logan County"], ["lyon", "Lyon County"], ["madison", "Madison County"], ["magoffin", "Magoffin County"], ["marion", "Marion County"], ["marshall", "Marshall County"], ["martin", "Martin County"], ["mason", "Mason County"], ["mccracken", "McCracken County"], ["mccreary", "McCreary County"], ["mclean", "McLean County"], ["meade", "Meade County"], ["menifee", "Menifee County"], ["mercer", "Mercer County"], ["metcalfe", "Metcalfe County"], ["monroe", "Monroe County"], ["montgomery", "Montgomery County"], ["morgan", "Morgan County"], ["muhlenberg", "Muhlenberg County"], ["nelson", "Nelson County"], ["nicholas", "Nicholas County"], ["ohio", "Ohio County"], ["oldham", "Oldham County"], ["owen", "Owen County"], ["owsley", "Owsley County"], ["pendleton", "Pendleton County"], ["perry", "Perry County"], ["pike", "Pike County"], ["powell", "Powell County"], ["pulaski", "Pulaski County"], ["robertson", "Robertson County"], ["rockcastle", "Rockcastle County"], ["rowan", "Rowan County"], ["russell", "Russell County"], ["scott", "Scott County"], ["shelby", "Shelby County"], ["simpson", "Simpson County"], ["spencer", "Spencer County"], ["taylor", "Taylor County"], ["todd", "Todd County"], ["trigg", "Trigg County"], ["trimble", "Trimble County"], ["union", "Union County"], ["warren", "Warren County"], ["washington", "Washington County"], ["wayne", "Wayne County"], ["webster", "Webster County"], ["whitley", "Whitley County"], ["wolfe", "Wolfe County"], ["woodford", "Woodford County"]];
  function init() {
    var box = document.getElementById("khgn-chooser"); if (!box || box.firstChild) { return; }
    var css = document.createElement("style");
    css.textContent =
      "#khgn-chooser{margin:26px 0;padding:24px;border:3px solid #D4AF6A;border-radius:14px;background:#1C140F;color:#EDE0C8;font-family:'Public Sans',Arial,sans-serif}" +
      "#khgn-chooser h2{font-family:'Rye',Georgia,serif;font-weight:400;color:#D4AF6A;font-size:32px;margin:0 0 6px}" +
      "#khgn-chooser label{display:block;font-size:20px;font-weight:700;margin:10px 0 8px}" +
      "#kch-county{font:700 22px 'Public Sans',Arial,sans-serif;padding:12px 16px;min-height:58px;width:100%;max-width:480px;border-radius:10px;border:2px solid #B08D57;background:#EDE0C8;color:#1C140F;box-sizing:border-box}" +
      "#kch-county:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".kch-list{list-style:none;margin:8px 0 0;padding:0;max-width:480px;display:grid;gap:8px}" +
      ".kch-list li{padding:14px 18px;border-radius:10px;background:#2E241B;border:2px solid #4A392A;font:700 21px 'Public Sans',Arial,sans-serif;color:#F6D57A;cursor:pointer}" +
      ".kch-list li:hover,.kch-list li[aria-selected=true]{border-color:#F6D57A;background:#3A2C20}" +
      ".kch-status{font-size:18px;margin:10px 0 0;min-height:1em}" +
      ".kch-step2{font-size:20px;font-weight:700;margin:20px 0 0}" +
      ".kch-paths{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:18px}" +
      ".kch-path{display:block;padding:18px 20px;border-radius:12px;background:#2E241B;border:2px solid #4A392A;text-decoration:none;color:#EDE0C8}" +
      ".kch-path:hover{border-color:#D4AF6A;background:#3A2C20}" +
      ".kch-path:focus-visible{outline:4px solid #F6D57A;outline-offset:3px}" +
      ".kch-t{display:block;font:800 23px 'Public Sans',Arial,sans-serif;color:#F6D57A}" +
      ".kch-d{display:block;font-size:18px;margin:6px 0 8px;line-height:1.45}" +
      ".kch-g{display:block;font-weight:700;font-size:17px;color:#D4AF6A}";
    document.head.appendChild(css);
    var mode = box.getAttribute("data-mode") || "";
    var h = document.createElement("h2"); h.textContent = mode === "crier" ? "Find your county\u2019s edition" : "Start with your county"; box.appendChild(h);
    var lab = document.createElement("label"); lab.htmlFor = "kch-county"; lab.textContent = "1. Type your county\u2019s name"; box.appendChild(lab);
    var inp = document.createElement("input"); inp.type = "text"; inp.id = "kch-county"; inp.autocomplete = "off"; inp.spellcheck = false;
    inp.placeholder = "For example: Knox"; inp.setAttribute("role", "combobox"); inp.setAttribute("aria-autocomplete", "list");
    inp.setAttribute("aria-expanded", "false"); inp.setAttribute("aria-controls", "kch-list");
    box.appendChild(inp);
    var list = document.createElement("ul"); list.id = "kch-list"; list.className = "kch-list"; list.setAttribute("role", "listbox"); list.setAttribute("aria-label", "Matching counties"); list.hidden = true; box.appendChild(list);
    var status = document.createElement("p"); status.className = "kch-status"; status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); box.appendChild(status);
    if (!mode && !/socialmedia\.html$/i.test(location.pathname)) {
      var browse = document.createElement("p"); browse.style.cssText = "margin:12px 0 0;font-size:18px";
      var ba = document.createElement("a"); ba.href = "/socialmedia.html#statewide"; ba.textContent = "Or browse all 120 counties";
      ba.style.cssText = "color:#D4AF6A;font-weight:700"; browse.appendChild(ba); box.appendChild(browse);
    }
    var step2 = document.createElement("div"); step2.hidden = true; box.appendChild(step2);
    var lab2 = document.createElement("p"); lab2.className = "kch-step2"; step2.appendChild(lab2);
    var grid = document.createElement("div"); grid.className = "kch-paths"; step2.appendChild(grid);
    var paths = [
      ["County Hub", "Find records", "Research guides, maps, land grants, and the old newspapers at the Library of Congress.", ""],
      ["The Town Crier", "Read the stories", "Stories transcribed by KHGN volunteers from the county's old newspapers.", "town-crier.html"],
      ["Community", "Join the conversation", "The Homestead (county group), the General Store (district group), and the Courthouse (KHGN's statewide groups) on Facebook.", "community.html"]
    ];
    if (mode === "crier") { paths = [["The Town Crier", "Read the edition", "Stories transcribed by KHGN volunteers from the county's old newspapers, with a link to every original page.", "town-crier.html"]]; }
    var links = paths.map(function (p) {
      var a = document.createElement("a"); a.className = "kch-path";
      var t = document.createElement("span"); t.className = "kch-t"; t.textContent = p[0];
      var d = document.createElement("span"); d.className = "kch-d"; d.textContent = p[2];
      var g = document.createElement("span"); g.className = "kch-g";
      a.appendChild(t); a.appendChild(d); a.appendChild(g); grid.appendChild(a);
      return { a: a, g: g, file: p[3], verb: p[1] };
    });
    var ALL = [["kentucky", "Kentucky (statewide)"]].concat(COUNTIES), KEY = "khgn_county", matches = [], active = -1;
    function norm(t) { return t.toLowerCase().replace(/\s*\(statewide\)|\s+county\b.*$/g, "").replace(/[^a-z]/g, ""); }
    function choose(c, focusFirst) {
      inp.value = c[1]; closeList();
      lab2.textContent = mode === "crier" ? "2. Open the " + c[1].replace(" (statewide)", " Statewide") + " Edition" : "2. Choose where to go in " + c[1].replace(" (statewide)", "");
      links.forEach(function (l) { l.a.href = "/counties/" + c[0] + "/" + l.file; l.g.textContent = l.verb + " \u2192"; });
      step2.hidden = false; status.textContent = "";
      try { localStorage.setItem(KEY, c[0]); } catch (e) {}
      if (focusFirst) { links[0].a.focus(); }
    }
    function closeList() { list.hidden = true; list.innerHTML = ""; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); active = -1; }
    function mark() {
      Array.prototype.forEach.call(list.children, function (li, i) { li.setAttribute("aria-selected", i === active ? "true" : "false"); });
      if (active > -1) { inp.setAttribute("aria-activedescendant", "kch-opt-" + active); } else { inp.removeAttribute("aria-activedescendant"); }
    }
    function show() {
      var q = norm(inp.value); step2.hidden = true;
      if (!q) { closeList(); status.textContent = ""; return; }
      matches = ALL.filter(function (c) { return norm(c[1]).indexOf(q) === 0; });
      list.innerHTML = ""; active = -1;
      matches.slice(0, 8).forEach(function (c, i) {
        var li = document.createElement("li"); li.id = "kch-opt-" + i; li.setAttribute("role", "option"); li.textContent = c[1];
        li.addEventListener("mousedown", function (e) { e.preventDefault(); choose(c, true); });
        list.appendChild(li);
      });
      list.hidden = !matches.length; inp.setAttribute("aria-expanded", matches.length ? "true" : "false");
      status.textContent = matches.length ? (matches.length === 1 ? "1 county matches. Press Enter to choose it." : matches.length + " counties match.") : "No county matches that name. Check the spelling, or browse the list of counties.";
    }
    inp.addEventListener("input", show);
    inp.addEventListener("keydown", function (e) {
      var n = list.children.length;
      if (e.key === "ArrowDown" && n) { e.preventDefault(); active = (active + 1) % n; mark(); }
      else if (e.key === "ArrowUp" && n) { e.preventDefault(); active = (active - 1 + n) % n; mark(); }
      else if (e.key === "Enter") { var c = matches[active > -1 ? active : 0]; if (c && n) { e.preventDefault(); choose(c, true); } }
      else if (e.key === "Escape") { closeList(); }
    });
    inp.addEventListener("blur", function () { setTimeout(closeList, 150); });
    try { var saved = localStorage.getItem(KEY); var sc = ALL.filter(function (c) { return c[0] === saved; })[0]; if (sc) { choose(sc, false); } } catch (e) {}
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
