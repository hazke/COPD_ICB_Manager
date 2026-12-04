/* Model + Observer (Pub/Sub) Store for Manager View */
(function (app) {
  "use strict";

  var D = app.DATASET;
  var M = app.config.MEASURES;
  var Z = app.config.Z_LIMIT;
  var PREF_KEY = "respiratory-manager-prefs";
  var listeners = [];

  var GPS = D.gps.map(function (r, i) {
    return {
      i: i, code: r[0], name: r[1], reg: r[2], icb: r[3], sub: r[4], pcn: D.pcns[r[5]],
      list: r[6], regn: r[7], c8n: r[8], c8d: r[9], c10n: r[10], c10d: r[11],
      pcan: r[12], pcad: r[13], list20: r[14], regn20: r[15], xy: r[16], pc: r[17]
    };
  });

  function sum(rows, k) {
    var s = 0;
    for (var i = 0; i < rows.length; i++) s += rows[i][k];
    return s;
  }

  function rate(rows, m) {
    var d = sum(rows, M[m].d);
    return d ? sum(rows, M[m].n) / d * 100 : null;
  }

  var ENG = {};
  Object.keys(M).forEach(function (k) { ENG[k] = rate(GPS, k); });

  var byReg = D.regions.map(function (_, i) { return GPS.filter(function (g) { return g.reg === i; }); });
  var byIcb = D.icbs.map(function (_, i) { return GPS.filter(function (g) { return g.icb === i; }); });
  var AREA = {
    region: byReg.map(function (rows) {
      var o = {};
      Object.keys(M).forEach(function (k) { o[k] = rate(rows, k); });
      return o;
    }),
    icb: byIcb.map(function (rows) {
      var o = {};
      Object.keys(M).forEach(function (k) { o[k] = rate(rows, k); });
      return o;
    })
  };

  GPS.forEach(function (g) {
    g.v = {};
    g.z = {};
    g.flags = [];
    Object.keys(M).forEach(function (k) {
      var n = g[M[k].n], d = g[M[k].d];
      g.v[k] = d ? n / d * 100 : null;
      if (M[k].flag && d >= 10) {
        var p = ENG[k] / 100, t = D.meta.tau[k];
        g.z[k] = (n / d - p) / Math.sqrt(p * (1 - p) / d + t * t);
      }
    });
  });

  function svcFlag(g, k) {
    var z = g.z[k];
    if (z == null) return 0;
    if (z < -Z && !M[k].highOnly) return -1;
    if (z > Z) return 1;
    return 0;
  }

  function dataFlags(g) {
    var f = [];
    if (!g.xy) f.push("No verified location");
    ["c8", "c10"].forEach(function (k) {
      var d = g[M[k].d];
      if (d === 0) f.push(M[k].label + " not calculable (no eligible patients)");
      else if (d < 10) f.push(M[k].label + ": small numbers (" + d + " eligible)");
    });
    return f;
  }

  function counts(rows) {
    var c = { n: rows.length, mapped: 0, c8na: 0, c8small: 0, c10na: 0, low8: 0, high8: 0, low10: 0, high10: 0, highpca: 0 };
    rows.forEach(function (g) {
      if (g.xy) c.mapped++;
      if (g.c8d === 0) c.c8na++;
      else if (g.c8d < 10) c.c8small++;
      if (g.c10d === 0) c.c10na++;
      var a = svcFlag(g, "c8"), b = svcFlag(g, "c10"), p = svcFlag(g, "pca");
      if (a < 0) c.low8++;
      if (a > 0) c.high8++;
      if (b < 0) c.low10++;
      if (b > 0) c.high10++;
      if (p > 0) c.highpca++;
    });
    return c;
  }

  var state = {
    tab: "area",
    level: "england",
    region: null,
    icb: null,
    gp: null,
    metric: "prev",
    missing: null,
    sort: { k: "value", dir: -1 },
    y: "c8",
    chart: "scatter",
    iso: null,
    adm: "copd_adm",
    admSel: null,
    admZoom: true,
    hover: null
  };

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function savePrefs(p) {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); }
    catch (e) { /* unavailable */ }
  }
  function applyPrefs(p) {
    document.documentElement.setAttribute("data-colors", p.colors || "standard");
    document.documentElement.setAttribute("data-text", p.text || "standard");
  }
  var prefs = loadPrefs();
  applyPrefs(prefs);

  function notify() {
    listeners.forEach(function (fn) { fn(); });
  }

  function scopeRows() {
    return state.level === "icb" ? byIcb[state.icb] : state.level === "region" ? byReg[state.region] : GPS;
  }

  function scopeName() {
    return state.level === "icb" ? D.icbs[state.icb].name : state.level === "region" ? D.regions[state.region].name : "England";
  }

  function children() {
    var k = state.metric;
    if (state.level === "england") {
      return D.regions.map(function (r, i) { return { kind: "region", i: i, name: r.name, v: AREA.region[i][k], rows: byReg[i] }; });
    }
    if (state.level === "region") {
      return D.icbs.map(function (r, i) { return { kind: "icb", i: i, name: r.name, v: AREA.icb[i][k], rows: byIcb[i], reg: r.region }; })
        .filter(function (c) { return c.reg === state.region; });
    }
    return null;
  }

  function inScope(g) {
    if (state.iso != null) return g.reg === state.iso;
    if (state.level === "icb") return g.icb === state.icb;
    if (state.level === "region") return g.reg === state.region;
    return true;
  }

  app.store = {
    D: D, GPS: GPS, ENG: ENG, AREA: AREA, byReg: byReg, byIcb: byIcb,
    rate: rate, svcFlag: svcFlag, dataFlags: dataFlags, counts: counts,
    scopeRows: scopeRows, scopeName: scopeName, children: children, inScope: inScope,

    subscribe: function (fn) { listeners.push(fn); },
    getState: function () { return state; },
    getPrefs: function () { return prefs; },

    setTab: function (tab) { state.tab = tab; notify(); },
    setMetric: function (k) { state.metric = k; state.missing = null; notify(); },
    toggleMissing: function (k) { state.missing = state.missing === k ? null : k; notify(); },
    pickArea: function (kind, i) {
      if (kind === "region") {
        state.level = "region"; state.region = i; state.icb = null; state.gp = null;
      } else {
        state.level = "icb"; state.icb = i; state.region = D.icbs[i].region; state.gp = null;
        state.sort = { k: M[state.metric].flag ? "flag" : "value", dir: M[state.metric].flag ? 1 : -1 };
      }
      notify();
    },
    goLevel: function (to) {
      if (to === "england") { state.level = "england"; state.region = null; state.icb = null; state.gp = null; }
      if (to === "region") { state.level = "region"; state.icb = null; state.gp = null; }
      if (to === "icb") { state.level = "icb"; state.gp = null; }
      notify();
    },
    selectGp: function (i) {
      var g = GPS[i];
      state.gp = i; state.icb = g.icb; state.region = g.reg; state.level = "icb";
      if (state.tab !== "area") state.tab = "area";
      notify();
    },
    toggleSort: function (k) {
      state.sort = { k: k, dir: state.sort.k === k ? -state.sort.dir : (k === "name" || k === "flag" ? 1 : -1) };
      notify();
    },
    setExploreY: function (y) { state.y = y; notify(); },
    setExploreChart: function (chart) { state.chart = chart; notify(); },
    toggleIso: function (i) { state.iso = state.iso === i ? null : i; notify(); },
    setHover: function (i) { state.hover = i; },
    setAdm: function (k) { state.adm = k; notify(); },
    setAdmSel: function (i) { state.admSel = i; notify(); },
    setAdmZoom: function (checked) { state.admZoom = checked; notify(); },
    updatePref: function (key, value) {
      prefs[key] = value;
      savePrefs(prefs);
      applyPrefs(prefs);
      notify();
    }
  };
})(window.ManagerApp = window.ManagerApp || {});
