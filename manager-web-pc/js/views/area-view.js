/* Area Explorer view: breadcrumbs, metric picker, SVG map, ranked list/GP table, profile & briefing */
(function (app) {
  "use strict";

  app.views = app.views || {};

  function crumbs() {
    var st = app.store, S = st.getState(), D = st.D, u = app.utils;
    var c = ['<button class="crumb" data-go="england"' + (S.level === "england" && S.gp == null ? ' aria-current="true"' : "") + ">England</button>"];
    if (S.region != null) c.push('<button class="crumb" data-go="region"' + (S.level === "region" ? ' aria-current="true"' : "") + ">" + u.esc(D.regions[S.region].name) + "</button>");
    if (S.icb != null) c.push('<button class="crumb" data-go="icb"' + (S.level === "icb" && S.gp == null ? ' aria-current="true"' : "") + ">" + u.esc(D.icbs[S.icb].name) + "</button>");
    if (S.gp != null) c.push('<span class="crumb cur" aria-current="true">' + u.esc(st.GPS[S.gp].name) + "</span>");
    return '<nav class="crumbs" aria-label="Where you are">' + c.join('<span class="sep" aria-hidden="true">›</span>') + "</nav>";
  }

  function metricPicker() {
    var S = app.store.getState(), M = app.config.MEASURES, MISSING = app.config.MISSING;
    return '<div class="picker" role="group" aria-label="Measure">' + Object.keys(M).map(function (k) {
      return '<button class="pill" data-metric="' + k + '" aria-pressed="' + (S.metric === k && !S.missing) + '">' + M[k].label + "</button>";
    }).join("") + Object.keys(MISSING).map(function (k) {
      return '<button class="pill missing" data-missing="' + k + '" aria-pressed="' + (S.missing === k) + '">' + MISSING[k].label + "<small>no data yet</small></button>";
    }).join("") + "</div>";
  }

  function mapValues() {
    var st = app.store, S = st.getState(), u = app.utils, k = S.metric;
    if (S.level === "icb") {
      var vs = st.byIcb[S.icb].map(function (g) { return g.v[k]; });
      return { lo: u.quant(vs, 0.05), hi: u.quant(vs, 0.95) };
    }
    var c = st.children().map(function (item) { return item.v; });
    return { lo: Math.min.apply(null, c), hi: Math.max.apply(null, c) };
  }

  function legend() {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils;
    var vals = mapValues(), lo = vals.lo, hi = vals.hi, r = u.ramp();
    var e = st.ENG[S.metric], m = M[S.metric];
    var pos = hi > lo ? Math.min(100, Math.max(0, (e - lo) / (hi - lo) * 100)) : 50;
    return '<div class="legend"><span>' + u.fmt(lo, m.dp) + "%</span>" +
      '<span class="lg-bar" style="background:linear-gradient(90deg,' + r.join(",") + ')"><i style="left:' + pos + '%" title="England"></i></span>' +
      "<span>" + u.fmt(hi, m.dp) + "%</span>" +
      '<span class="lg-note">' + (S.level === "icb" ? "Colour scale runs across the practices shown (5th to 95th percentile). Ringed dots are outside the expected range." : "Colour scale runs from the lowest to the highest area shown.") +
      " Tick = England.</span></div>";
  }

  function areaList() {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils;
    var k = S.metric, m = M[k], ch = st.children().slice().sort(function (a, b) { return b.v - a.v; });
    var max = Math.max.apply(null, ch.map(function (c) { return c.v; }).concat([st.ENG[k]])) * 1.08;
    var ep = st.ENG[k] / max * 100;
    return '<ol class="rank">' + ch.map(function (c) {
      var nflag = c.rows.filter(function (g) { return m.flag && st.svcFlag(g, k) !== 0; }).length;
      return '<li><button class="rank-row" data-pick="' + c.kind + ":" + c.i + '">' +
        '<span class="rn">' + u.esc(c.name) + "</span>" +
        '<span class="rv"><b>' + u.fmt(c.v, m.dp) + "%</b><small>" + u.diff(c.v, st.ENG[k], m.dp) + "</small></span>" +
        '<span class="rb"><i style="width:' + (c.v / max * 100) + '%"></i><em style="left:' + ep + '%"></em></span>' +
        '<span class="rm">' + u.fmtN(c.rows.length) + " practices" + (m.flag ? ", " + nflag + " outside expected range" : "") + "</span>" +
        "</button></li>";
    }).join("") + "</ol>";
  }

  function flagBadge(g, k) {
    var st = app.store, M = app.config.MEASURES;
    var f = st.svcFlag(g, k);
    if (!M[k].flag) return "";
    if (f < 0) return '<span class="flag svc" title="Lower than the expected range">▼ Lower</span>';
    if (f > 0) return '<span class="flag svc" title="Higher than the expected range">▲ Higher</span>';
    var d = g[M[k].d];
    if (d === 0) return '<span class="flag dq" title="No eligible patients">Not calculable</span>';
    if (d < 10) return '<span class="flag dq" title="Fewer than 10 eligible patients">Small numbers</span>';
    return "";
  }

  function gpRowsSorted() {
    var st = app.store, S = st.getState(), M = app.config.MEASURES;
    var k = S.metric, m = M[k], rows = st.byIcb[S.icb].slice(), sk = S.sort.k, dir = S.sort.dir;
    var val = function (g) {
      if (sk === "name") return g.name;
      if (sk === "list") return g.list;
      if (sk === "den") return g[m.d];
      if (sk === "flag") return g.z[k] == null ? 0 : -Math.abs(g.z[k]);
      return g.v[k] == null ? -1 : g.v[k];
    };
    rows.sort(function (a, b) { var x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
    return rows;
  }

  function gpTable() {
    var S = app.store.getState(), M = app.config.MEASURES, u = app.utils;
    var k = S.metric, m = M[k], rows = gpRowsSorted();
    function th(key, label, num) {
      var on = S.sort.k === key;
      return '<th scope="col"' + (num ? ' class="num"' : "") + ' aria-sort="' + (on ? (S.sort.dir > 0 ? "ascending" : "descending") : "none") + '"><button data-sort="' + key + '">' + label + (on ? (S.sort.dir > 0 ? " ↑" : " ↓") : "") + "</button></th>";
    }
    return '<div class="tbl-wrap"><table class="gp-table"><thead><tr>' + th("name", "Practice") + th("list", "List size", 1) + th("value", m.label, 1) + th("den", "Eligible", 1) + th("flag", "Flag") + "</tr></thead><tbody>" +
      rows.map(function (g) {
        return '<tr data-gp="' + g.i + '"' + (S.gp === g.i ? ' class="sel"' : "") + '><td><button class="link" data-gp="' + g.i + '">' + u.esc(g.name) + "</button>" + (g.xy ? "" : ' <span class="flag dq" title="No verified location, not on map">No map</span>') + "</td>" +
          '<td class="num">' + u.fmtN(g.list) + '</td><td class="num">' + (g.v[k] == null ? "n/a" : u.fmt(g.v[k], m.dp) + "%") + '</td><td class="num">' + u.fmtN(g[m.d]) + "</td><td>" + flagBadge(g, k) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function tiles(vals, compare) {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils;
    return '<div class="tiles">' + Object.keys(M).map(function (k) {
      var on = k === S.metric;
      return '<div class="tile' + (on ? " on" : "") + '"><span class="t-l">' + M[k].label + '</span><span class="t-v">' + (vals[k] == null ? "n/a" : u.fmt(vals[k], M[k].dp) + "%") + "</span>" +
        (compare ? '<span class="t-c">England ' + u.fmt(st.ENG[k], M[k].dp) + "%<br>" + u.diff(vals[k], st.ENG[k], M[k].dp) + "</span>" : '<span class="t-c">' + M[k].year + "</span>") + "</div>";
    }).join("") + "</div>";
  }

  function briefingText() {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils;
    var rows = st.scopeRows(), nm = st.scopeName(), c = st.counts(rows), v = {};
    Object.keys(M).forEach(function (k) { v[k] = st.rate(rows, k); });
    var eng = S.level === "england";
    return nm + ", QOF 2021/22. Registered COPD prevalence " + u.fmt(v.prev, 2) + "%" + (eng ? "" : " (England " + u.fmt(st.ENG.prev, 2) + "%)") + ". " +
      "Pulmonary rehabilitation referral recorded for " + u.fmt(v.c8, 1) + "% of eligible patients" + (eng ? "" : " (England " + u.fmt(st.ENG.c8, 1) + "%)") + "; annual review " + u.fmt(v.c10, 1) + "%" + (eng ? "" : " (England " + u.fmt(st.ENG.c10, 1) + "%)") + ". " +
      "Exception (PCA) rate " + u.fmt(v.pca, 1) + "%" + (eng ? "" : " (England " + u.fmt(st.ENG.pca, 1) + "%)") + ". " +
      c.low8 + " of " + u.fmtN(c.n) + " practices have referral coverage below the expected range for their size, and " + c.highpca + " have an exception rate above it. " +
      "Before acting: referral coverage could not be calculated for " + c.c8na + " practices and is based on fewer than 10 patients for " + c.c8small + ". " +
      "Higher prevalence reflects population need and case-finding, not service quality.";
  }

  function gpProfile(g) {
    var st = app.store, D = st.D, M = app.config.MEASURES, u = app.utils;
    var dq = st.dataFlags(g);
    var rowsFor = function (k) {
      var m = M[k], f = m.flag ? st.svcFlag(g, k) : 0;
      return '<tr><th scope="row">' + m.label + '</th><td class="num"><b>' + u.pct(g.v[k], k) + '</b></td><td class="num">' + u.fmtN(g[m.n]) + " / " + u.fmtN(g[m.d]) + '</td><td class="num">' + u.fmt(st.ENG[k], m.dp) + "%</td><td>" +
        (f < 0 ? '<span class="flag svc">▼ Lower than expected</span>' : f > 0 ? '<span class="flag svc">▲ Higher than expected</span>' : m.flag && g.z[k] != null ? "Within expected range" : m.flag ? '<span class="flag dq">Too few to judge</span>' : "No flag (reflects need)") + "</td></tr>";
    };
    var prev20 = g.list20 ? g.regn20 / g.list20 * 100 : null;
    return '<section class="profile"><div class="prof-main panel"><div class="panel-h"><h2>' + u.esc(g.name) + ' <span class="code">' + g.code + "</span></h2>" +
      '<p class="hint">' + u.esc(g.pcn) + " · " + u.esc(D.icbs[g.icb].name) + " · " + u.esc(D.regions[g.reg].name) + (g.pc ? " · " + u.esc(g.pc) : "") + "</p></div>" +
      '<div class="tbl-wrap"><table class="gp-detail"><thead><tr><th scope="col">Measure</th><th class="num" scope="col">Practice</th><th class="num" scope="col">Patients</th><th class="num" scope="col">England</th><th scope="col">Compared with England</th></tr></thead><tbody>' +
      ["prev", "c8", "c10", "pca"].map(rowsFor).join("") + "</tbody></table></div>" +
      '<p class="fine">List size ' + u.fmtN(g.list) + ", COPD register " + u.fmtN(g.regn) + ". Prevalence " + (prev20 == null ? "n/a" : u.fmt(prev20, 2) + "%") + " in 2020/21 → " + u.fmt(g.v.prev, 2) + "% in 2021/22.</p>" +
      '<div class="btn-row"><button class="btn" data-go="icb">Back to ' + u.esc(D.icbs[g.icb].name) + '</button><button class="btn" id="dl-csv">Download this practice (CSV)</button></div></div>' +
      '<div class="prof-side"><div class="panel notes"><h3>Check before acting</h3><ul>' +
      (dq.length ? dq.map(function (t) { return "<li>" + u.esc(t) + "</li>"; }).join("") : "<li>No data-quality notes for this practice.</li>") +
      "<li>Exception rate " + u.pct(g.v.pca, "pca") + ". " + (st.svcFlag(g, "pca") > 0 ? "Higher than expected: review how exceptions are recorded before reading coverage." : "Within the expected range.") + "</li>" +
      '</ul><p class="fine">The flag compares the practice with England while allowing for its size and the usual variation between practices (95% expected range). It does not account for deprivation or age mix, which are not in this data.</p></div></div></section>';
  }

  function profile() {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils;
    if (S.gp != null) return gpProfile(st.GPS[S.gp]);
    var rows = st.scopeRows(), c = st.counts(rows), v = {};
    Object.keys(M).forEach(function (k) { v[k] = st.rate(rows, k); });
    var m = M[S.metric];
    return '<section class="profile"><div class="prof-main panel"><div class="panel-h"><h2>' + u.esc(st.scopeName()) + " at a glance</h2>" +
      '<p class="hint">' + u.fmtN(c.n) + " practices. All four measures use QOF 2021/22.</p></div>" + tiles(v, S.level !== "england") +
      '<div class="brief"><h3>Summary for a briefing</h3><p id="brief-text">' + u.esc(briefingText()) + "</p>" +
      '<div class="btn-row"><button class="btn" id="copy-brief">Copy summary</button><button class="btn" id="dl-csv">Download this list (CSV)</button></div></div></div>' +
      '<div class="prof-side"><div class="panel def"><h3>About this measure</h3><p class="def-name">' + u.esc(m.long) + "</p>" +
        "<dl><div><dt>What it shows</dt><dd>" + m.what + "</dd></div><div><dt>Numerator</dt><dd>" + m.num + "</dd></div><div><dt>Denominator</dt><dd>" + m.den + "</dd></div>" +
        "<div><dt>Year and level</dt><dd>" + m.year + ", summed from GP practices up to ICB and region</dd></div><div><dt>Read with care</dt><dd>" + m.read + "</dd></div><div><dt>Source</dt><dd>" + m.src + "</dd></div></dl>" +
        '<button class="link more" data-tab="defs">All definitions and data notes</button></div>' +
      '<div class="panel notes"><h3>Data notes for this selection</h3><ul>' +
        "<li><b>" + u.fmtN(c.n - c.mapped) + "</b> practices have no verified location and are not on the map</li>" +
        "<li><b>" + c.c8na + "</b> with rehab referral not calculable (no eligible patients)</li>" +
        "<li><b>" + c.c8small + "</b> with rehab referral based on fewer than 10 patients</li>" +
        "<li><b>" + c.c10na + "</b> with annual review not calculable</li></ul>" +
        '<h3>Outside the expected range</h3><ul><li>Rehab referral: <b>' + c.low8 + "</b> lower, <b>" + c.high8 + "</b> higher</li><li>Annual review: <b>" + c.low10 + "</b> lower, <b>" + c.high10 + "</b> higher</li><li>Exceptions: <b>" + c.highpca + "</b> higher</li></ul>" +
        '<p class="fine">Expected range allows for practice size and the usual variation between practices. A flag means “look closer”, not “poor care”.</p></div></div></section>';
  }

  function renderArea() {
    var st = app.store, S = st.getState(), D = st.D, M = app.config.MEASURES, MISSING = app.config.MISSING, u = app.utils;
    var m = M[S.metric], lvl = S.level;
    var listTitle = lvl === "england" ? "NHS regions" : lvl === "region" ? "ICBs in " + D.regions[S.region].name : "GP practices in " + D.icbs[S.icb].name;
    var hint = lvl === "icb" ? "Click a practice on the map or in the table." : "Click an area on the map or in the list to go one level down.";
    return '<div class="area-top">' + crumbs() + metricPicker() + "</div>" +
      (S.missing ? '<div class="missing-note"><b>' + MISSING[S.missing].label + ":</b> " + MISSING[S.missing].text + " The space is kept so the gap stays visible. The map below still shows " + m.label.toLowerCase() + ".</div>" : "") +
      '<div class="area-grid">' +
        '<section class="panel map-panel"><div class="panel-h"><h2>' + u.esc(m.long) + ", " + m.year + '</h2><p class="hint">' + hint + "</p></div>" +
          '<div class="map-wrap"><svg id="map" role="img" aria-label="Map of ' + u.esc(st.scopeName()) + '"></svg>' +
          (lvl !== "england" ? '<button class="btn small up" data-go="' + (lvl === "icb" ? "region" : "england") + '">Up one level</button>' : "") +
          "</div>" + legend() + "</section>" +
        '<section class="panel list-panel"><div class="panel-h"><h2>' + u.esc(listTitle) + "</h2>" +
          '<p class="hint">' + (lvl === "icb" ? "Click a column heading to sort. England is " + u.fmt(st.ENG[S.metric], m.dp) + "%." : "Bars show " + m.label + ". The dashed line is England (" + u.fmt(st.ENG[S.metric], m.dp) + "%).") + "</p></div>" +
          (lvl === "icb" ? gpTable() : areaList()) + "</section>" +
      "</div>" + profile();
  }

  function highlightPick(key, on) {
    app.utils.$$('[data-pick="' + key + '"]').forEach(function (e) { e.classList.toggle("hl", on); });
  }

  function drawMap(handlers) {
    var st = app.store, S = st.getState(), D = st.D, M = app.config.MEASURES, u = app.utils;
    var svg = u.$("#map");
    if (!svg) return;
    var k = S.metric, mv = mapValues(), parts = [], vb;

    if (S.level === "england") {
      vb = u.viewBoxFor(u.bbOf(D.regions.map(function (r) { return r.bb; })), svg);
      D.regions.forEach(function (r, i) {
        parts.push('<path class="area" data-pick="region:' + i + '" d="' + r.path + '" fill="' + u.colorFor(st.AREA.region[i][k], mv.lo, mv.hi) + '"/>');
      });
      D.icbs.forEach(function (r) { parts.push('<path class="inner" d="' + r.path + '"/>'); });
      D.regions.forEach(function (r) { parts.push('<path class="outline" d="' + r.path + '"/>'); });
    } else if (S.level === "region") {
      var mine = D.icbs.filter(function (c) { return c.region === S.region; });
      vb = u.viewBoxFor(u.bbOf(mine.map(function (r) { return r.bb; })), svg);
      D.regions.forEach(function (r, i) { if (i !== S.region) parts.push('<path class="ctx" d="' + r.path + '"/>'); });
      D.icbs.forEach(function (r, i) {
        if (r.region !== S.region) return;
        parts.push('<path class="area" data-pick="icb:' + i + '" d="' + r.path + '" fill="' + u.colorFor(st.AREA.icb[i][k], mv.lo, mv.hi) + '"/>');
      });
    } else {
      var me = D.icbs[S.icb];
      vb = u.viewBoxFor(me.bb, svg);
      D.icbs.forEach(function (r, i) { if (i !== S.icb) parts.push('<path class="ctx" d="' + r.path + '"/>'); });
      parts.push('<path class="home" d="' + me.path + '"/>');
      var px = vb[2] / (svg.clientWidth || 600), rr = 5 * px;
      st.byIcb[S.icb].forEach(function (g) {
        if (!g.xy) return;
        var f = M[k].flag ? st.svcFlag(g, k) : 0, v = g.v[k];
        parts.push('<circle class="gp' + (f ? " flagged" : "") + (v == null ? " na" : "") + (S.gp === g.i ? " sel" : "") + '" data-gp="' + g.i + '" cx="' + g.xy[0] + '" cy="' + g.xy[1] + '" r="' + (S.gp === g.i ? rr * 1.7 : rr) + '" fill="' + (v == null ? "none" : u.colorFor(v, mv.lo, mv.hi)) + '"/>');
      });
    }

    svg.setAttribute("viewBox", vb.join(" "));
    svg.innerHTML = parts.join("");

    u.$$("[data-pick]", svg).forEach(function (p) {
      var a = p.getAttribute("data-pick").split(":"), i = +a[1];
      p.addEventListener("mousemove", function (ev) {
        var v = a[0] === "region" ? st.AREA.region[i][k] : st.AREA.icb[i][k];
        var nm = a[0] === "region" ? D.regions[i].name : D.icbs[i].name;
        u.tip("<b>" + u.esc(nm) + "</b><br>" + M[k].label + ": " + u.fmt(v, M[k].dp) + "%<br><small>" + u.diff(v, st.ENG[k], M[k].dp) + "</small>", ev);
        highlightPick(a.join(":"), true);
      });
      p.addEventListener("mouseleave", function () { u.tip(null); highlightPick(a.join(":"), false); });
      p.addEventListener("click", function () { u.tip(null); handlers.onPickArea(a[0], i); });
    });

    u.$$("circle.gp", svg).forEach(function (c) {
      var g = st.GPS[+c.getAttribute("data-gp")];
      c.addEventListener("mousemove", function (ev) {
        u.tip("<b>" + u.esc(g.name) + "</b> " + g.code + "<br>" + M[k].label + ": " + u.pct(g.v[k], k) + " (" + u.fmtN(g[M[k].n]) + " of " + u.fmtN(g[M[k].d]) + ")<br><small>List size " + u.fmtN(g.list) + "</small>", ev);
      });
      c.addEventListener("mouseleave", function () { u.tip(null); });
      c.addEventListener("click", function () { u.tip(null); handlers.onSelectGp(g.i); });
    });
  }

  app.views.renderArea = renderArea;
  app.views.drawMap = drawMap;
  app.views.highlightPick = highlightPick;
  app.views.briefingText = briefingText;
})(window.ManagerApp = window.ManagerApp || {});
