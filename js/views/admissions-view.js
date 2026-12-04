/* Admissions and Asthma view: historic CCG / sub-ICB choropleth map and ranked list */
(function (app) {
  "use strict";

  app.views = app.views || {};

  function admLegend(vals, med) {
    var S = app.store.getState(), ADM = app.config.ADMISSIONS, u = app.utils;
    var clean = vals.filter(function (v) { return v != null; });
    var lo = Math.min.apply(null, clean), hi = Math.max.apply(null, clean), a = ADM[S.adm];
    var pos = (med - lo) / (hi - lo) * 100;
    return '<div class="legend"><span>' + u.fmt(lo, a.dp) + "</span>" +
      '<span class="lg-bar" style="background:linear-gradient(90deg,' + u.ramp().join(",") + ')"><i style="left:' + pos + '%"></i></span><span>' + u.fmt(hi, a.dp) + '</span>' +
      '<span class="lg-note">' + a.unit + ". Tick = median. Hatched = no data. Each measure has its own scale, so compare shades only within one map.</span></div>";
  }

  function admDetail() {
    var st = app.store, S = st.getState(), D = st.D, ADM = app.config.ADMISSIONS, u = app.utils;
    if (S.admSel == null) return '<section class="panel adm-detail"><p class="hint">Select an area to see all four measures together.</p></section>';
    var s = D.subs[S.admSel];
    return '<section class="panel adm-detail"><div class="panel-h"><h2>' + u.esc(s.name) + '</h2><p class="hint">' + u.esc(D.icbs[s.icb].name) + " ICB</p></div>" +
      '<div class="tiles">' + Object.keys(ADM).map(function (k) {
        var med = u.median(D.subs.map(function (x) { return x[k]; }));
        return '<div class="tile' + (k === S.adm ? " on" : "") + '"><span class="t-l">' + ADM[k].label + '</span><span class="t-v">' + (s[k] == null ? "No data" : u.fmt(s[k], ADM[k].dp)) + '</span><span class="t-c">' + ADM[k].unit + ", " + ADM[k].year + "<br>Median " + u.fmt(med, ADM[k].dp) + "</span></div>";
      }).join("") + "</div>" +
      (s.changed ? '<p class="fine">This area’s code changed in 2022. The shape drawn is the closest 2021 CCG and may not match the 2022 sub-ICB boundary exactly.</p>' : "") +
      (s.ast_prev != null && s.ast_prev_prev != null ? '<p class="fine">Asthma prevalence ' + u.fmt(s.ast_prev_prev, 2) + "% (2020/21) → " + u.fmt(s.ast_prev, 2) + "% (2021/22).</p>" : "") +
      '<div class="btn-row"><button class="btn" data-pick-icb="' + s.icb + '">Open ' + u.esc(D.icbs[s.icb].name) + " in the area explorer</button></div></section>";
  }

  function renderAdmissions() {
    var st = app.store, S = st.getState(), D = st.D, ADM = app.config.ADMISSIONS, u = app.utils;
    var a = ADM[S.adm], vals = D.subs.map(function (s) { return s[S.adm]; }), med = u.median(vals);
    var have = vals.filter(function (v) { return v != null; }).length;
    var zoomable = S.region != null;
    var list = D.subs.map(function (s, i) { return { i: i, s: s, v: s[S.adm] }; })
      .filter(function (o) { return !zoomable || !S.admZoom || D.icbs[o.s.icb].region === S.region; })
      .sort(function (x, y) { return (y.v == null ? -1 : y.v) - (x.v == null ? -1 : x.v); });
    var max = Math.max.apply(null, list.map(function (o) { return o.v || 0; }).concat([med])) * 1.08;

    return '<div class="ex-head"><div><h1 class="h1">Hospital admissions and asthma by local area</h1>' +
      '<p class="sub">Older local areas (historical CCGs, 2021 boundaries). These figures are published per area, not per practice, so they cannot be split down to GPs.' + (S.icb != null ? " Areas in <b>" + u.esc(D.icbs[S.icb].name) + "</b> are outlined." : "") + "</p></div>" +
      '<div class="ctl"><div class="seg wrap" role="group" aria-label="Measure">' + Object.keys(ADM).map(function (k) { return '<button data-adm="' + k + '" aria-pressed="' + (S.adm === k) + '">' + ADM[k].label + "</button>"; }).join("") + "</div>" +
      (zoomable ? '<label class="chk"><input type="checkbox" id="adm-zoom"' + (S.admZoom ? " checked" : "") + "> Only " + u.esc(D.regions[S.region].name) + "</label>" : "") + "</div></div>" +
      '<div class="area-grid"><section class="panel map-panel"><div class="panel-h"><h2>' + u.esc(a.long) + ", " + a.year + '</h2><p class="hint">' + have + " of 106 areas have a value. " + u.esc(a.note) + "</p></div>" +
      '<div class="map-wrap"><svg id="admmap" role="img" aria-label="Map of ' + u.esc(a.long) + '"></svg></div>' + admLegend(vals, med) + "</section>" +
      '<section class="panel list-panel"><div class="panel-h"><h2>Areas ranked</h2><p class="hint">Dashed line = median of all areas (' + u.fmt(med, a.dp) + " " + a.unit + "). There is no England figure in this extract.</p></div>" +
      '<ol class="rank">' + list.map(function (o) {
        return '<li><button class="rank-row' + (S.icb != null && o.s.icb === S.icb ? " mine" : "") + '" data-sub="' + o.i + '"' + (S.admSel === o.i ? ' aria-current="true"' : "") + '><span class="rn">' + u.esc(o.s.name) + (o.s.changed ? ' <span class="flag dq" title="Boundary changed in 2022">Boundary changed</span>' : "") + "</span>" +
          '<span class="rv"><b>' + (o.v == null ? "No data" : u.fmt(o.v, a.dp)) + "</b><small>" + (o.v == null ? "" : a.unit) + "</small></span>" +
          '<span class="rb">' + (o.v == null ? "" : '<i style="width:' + (o.v / max * 100) + '%"></i>') + '<em style="left:' + (med / max * 100) + '%"></em></span>' +
          '<span class="rm">' + u.esc(D.icbs[o.s.icb].name) + "</span></button></li>";
      }).join("") + "</ol></section></div>" + admDetail();
  }

  function drawAdmissionsMap(onSelectSub) {
    var st = app.store, S = st.getState(), D = st.D, ADM = app.config.ADMISSIONS, u = app.utils;
    var svg = u.$("#admmap");
    if (!svg) return;
    var vals = D.subs.map(function (s) { return s[S.adm]; }), have = vals.filter(function (v) { return v != null; });
    var lo = Math.min.apply(null, have), hi = Math.max.apply(null, have), parts = [];
    var zoomable = S.region != null && S.admZoom;
    var inZ = function (s) { return D.icbs[s.icb].region === S.region; };
    var vbSubs = zoomable ? D.subs.filter(inZ) : D.subs;
    var vb = u.viewBoxFor(u.bbOf(vbSubs.map(function (s) { return s.bb; })), svg);
    parts.push('<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="' + u.cssv("--paper") + '"/><line x1="0" y1="0" x2="0" y2="6" stroke="' + u.cssv("--ink-2") + '" stroke-width="1.4"/></pattern></defs>');
    D.subs.forEach(function (s, i) {
      var faded = zoomable && !inZ(s);
      parts.push('<path class="area' + (faded ? " faded" : "") + (S.admSel === i ? " sel" : "") + (S.icb != null && s.icb === S.icb ? " mine" : "") + '" data-sub="' + i + '" d="' + s.path + '" fill="' + (s[S.adm] == null ? "url(#hatch)" : u.colorFor(s[S.adm], lo, hi)) + '"/>');
    });
    svg.setAttribute("viewBox", vb.join(" "));
    svg.innerHTML = parts.join("");

    u.$$("path[data-sub]", svg).forEach(function (p) {
      var i = +p.getAttribute("data-sub"), s = D.subs[i], a = ADM[S.adm];
      p.addEventListener("mousemove", function (ev) {
        u.tip("<b>" + u.esc(s.name) + "</b><br>" + a.label + ": " + (s[S.adm] == null ? "No data" : u.fmt(s[S.adm], a.dp) + " " + a.unit) + (s.changed ? "<br><small>Boundary changed in 2022</small>" : ""), ev);
      });
      p.addEventListener("mouseleave", function () { u.tip(null); });
      p.addEventListener("click", function () { u.tip(null); onSelectSub(i); });
    });
  }

  app.views.renderAdmissions = renderAdmissions;
  app.views.drawAdmissionsMap = drawAdmissionsMap;
})(window.ManagerApp = window.ManagerApp || {});
