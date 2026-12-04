/* MVC Controller for Manager View */
(function (app) {
  "use strict";

  function exportCsv() {
    var st = app.store, S = st.getState(), D = st.D, u = app.utils;
    var head, lines, name;
    if (S.gp != null || S.level === "icb") {
      var rows = S.gp != null ? [st.GPS[S.gp]] : st.byIcb[S.icb];
      head = ["practice_code", "practice_name", "pcn", "icb", "region", "list_size", "copd_register", "copd_prevalence_pct", "copd008_num", "copd008_den_incl_pca", "copd008_pct", "copd008_flag", "copd010_num", "copd010_den_incl_pca", "copd010_pct", "copd010_flag", "pca_count", "pca_den", "pca_rate_pct", "pca_flag", "data_notes"];
      lines = rows.map(function (g) {
        var fl = function (k) {
          var f = st.svcFlag(g, k);
          return f < 0 ? "lower than expected" : f > 0 ? "higher than expected" : g.z[k] == null ? "too few to judge" : "within range";
        };
        return [g.code, g.name, g.pcn, D.icbs[g.icb].name, D.regions[g.reg].name, g.list, g.regn, u.fmt(g.v.prev, 3), g.c8n, g.c8d, u.fmt(g.v.c8, 2), fl("c8"), g.c10n, g.c10d, u.fmt(g.v.c10, 2), fl("c10"), g.pcan, g.pcad, u.fmt(g.v.pca, 2), fl("pca"), st.dataFlags(g).join("; ")];
      });
      name = (S.gp != null ? st.GPS[S.gp].code : D.icbs[S.icb].name) + "_COPD_2021-22.csv";
    } else {
      head = ["area", "level", "practices", "copd_prevalence_pct", "copd008_pct", "copd010_pct", "pca_rate_pct", "england_prevalence_pct", "england_copd008_pct", "england_copd010_pct", "england_pca_pct"];
      lines = st.children().map(function (c) {
        return [c.name, c.kind, c.rows.length]
          .concat(["prev", "c8", "c10", "pca"].map(function (k) { return u.fmt(st.rate(c.rows, k), 3); }))
          .concat(["prev", "c8", "c10", "pca"].map(function (k) { return u.fmt(st.ENG[k], 3); }));
      });
      name = st.scopeName() + "_" + (S.level === "england" ? "regions" : "ICBs") + "_COPD_2021-22.csv";
    }
    u.downloadCsv(head, lines, name);
  }

  function selectGpAndScroll(i) {
    app.store.selectGp(i);
    var p = app.utils.$(".profile");
    if (p) {
      p.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
    }
  }

  function bindViewEvents() {
    var st = app.store, S = st.getState(), u = app.utils;

    u.$$("#main [data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { st.setTab(b.getAttribute("data-tab")); scrollTo(0, 0); });
    });
    u.$$("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () { st.goLevel(b.getAttribute("data-go")); });
    });
    u.$$("[data-metric]").forEach(function (b) {
      b.addEventListener("click", function () { st.setMetric(b.getAttribute("data-metric")); });
    });
    u.$$("[data-missing]").forEach(function (b) {
      b.addEventListener("click", function () { st.toggleMissing(b.getAttribute("data-missing")); });
    });
    u.$$(".rank-row[data-pick]").forEach(function (b) {
      var a = b.getAttribute("data-pick").split(":");
      b.addEventListener("click", function () { st.pickArea(a[0], +a[1]); });
      b.addEventListener("mouseenter", function () { app.views.highlightPick(a.join(":"), true); });
      b.addEventListener("mouseleave", function () { app.views.highlightPick(a.join(":"), false); });
    });
    u.$$("[data-sort]").forEach(function (b) {
      b.addEventListener("click", function () { st.toggleSort(b.getAttribute("data-sort")); });
    });
    u.$$("button[data-gp]").forEach(function (b) {
      b.addEventListener("click", function () { selectGpAndScroll(+b.getAttribute("data-gp")); });
    });
    u.$$("tr[data-gp]").forEach(function (tr) {
      var i = +tr.getAttribute("data-gp");
      tr.addEventListener("mouseenter", function () { var c = u.$('circle[data-gp="' + i + '"]'); if (c) c.classList.add("hl"); });
      tr.addEventListener("mouseleave", function () { var c = u.$('circle[data-gp="' + i + '"]'); if (c) c.classList.remove("hl"); });
    });

    var cb = u.$("#copy-brief");
    if (cb) cb.addEventListener("click", function () { u.copyText(app.views.briefingText(), "Summary copied"); });
    var dl = u.$("#dl-csv");
    if (dl) dl.addEventListener("click", exportCsv);

    u.$$("[data-y]").forEach(function (b) {
      b.addEventListener("click", function () { st.setExploreY(b.getAttribute("data-y")); });
    });
    u.$$("[data-chart]").forEach(function (b) {
      b.addEventListener("click", function () { st.setExploreChart(b.getAttribute("data-chart")); });
    });
    u.$$("[data-iso]").forEach(function (b) {
      b.addEventListener("click", function () { st.toggleIso(+b.getAttribute("data-iso")); });
    });

    var cv = u.$("#sc");
    if (cv) {
      cv.addEventListener("mousemove", function (ev) {
        var h = app.views.scatterHit(ev);
        cv.style.cursor = h == null ? "default" : "pointer";
        if (h !== S.hover) {
          st.setHover(h);
          app.views.drawScatter();
          u.$(".explain .gp-card").outerHTML = app.views.gpCard();
        }
      });
      cv.addEventListener("mouseleave", function () {
        if (S.hover != null) {
          st.setHover(null);
          app.views.drawScatter();
          u.$(".explain .gp-card").outerHTML = app.views.gpCard();
        }
      });
      cv.addEventListener("click", function (ev) {
        var h = app.views.scatterHit(ev);
        if (h != null) {
          st.setHover(null);
          selectGpAndScroll(h);
        }
      });
    }

    u.$$("[data-adm]").forEach(function (b) {
      b.addEventListener("click", function () { st.setAdm(b.getAttribute("data-adm")); });
    });
    u.$$(".rank-row[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { st.setAdmSel(+b.getAttribute("data-sub")); });
    });
    var az = u.$("#adm-zoom");
    if (az) az.addEventListener("change", function () { st.setAdmZoom(az.checked); });
    u.$$("[data-pick-icb]").forEach(function (b) {
      b.addEventListener("click", function () {
        st.getState().tab = "area";
        st.pickArea("icb", +b.getAttribute("data-pick-icb"));
        scrollTo(0, 0);
      });
    });
  }

  function render() {
    var st = app.store, S = st.getState(), u = app.utils;
    var main = u.$("#main");
    main.innerHTML = S.tab === "explore"
      ? app.views.renderExplore()
      : S.tab === "adm"
        ? app.views.renderAdmissions()
        : S.tab === "defs"
          ? app.views.renderDefinitions()
          : app.views.renderArea();

    u.$$("[data-tab]").forEach(function (b) {
      if (b.closest("nav.tabs")) {
        b.setAttribute("aria-current", b.getAttribute("data-tab") === S.tab ? "page" : "false");
      }
    });

    bindViewEvents();
    if (S.tab === "area") {
      app.views.drawMap({
        onPickArea: function (kind, i) { st.pickArea(kind, i); },
        onSelectGp: selectGpAndScroll
      });
    }
    if (S.tab === "explore") app.views.drawScatter();
    if (S.tab === "adm") app.views.drawAdmissionsMap(function (i) { st.setAdmSel(i); });
  }

  function init() {
    var st = app.store, u = app.utils;
    st.subscribe(render);

    u.$$("nav.tabs [data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { st.setTab(b.getAttribute("data-tab")); });
    });

    var dlg = u.$("#dlg-settings");
    u.$("#btn-settings").addEventListener("click", function () {
      var P = st.getPrefs();
      u.$$('input[name="colors"]', dlg).forEach(function (i) { i.checked = i.value === (P.colors || "standard"); });
      u.$$('input[name="text"]', dlg).forEach(function (i) { i.checked = i.value === (P.text || "standard"); });
      dlg.showModal();
    });
    u.$$("input", dlg).forEach(function (i) {
      i.addEventListener("change", function () { st.updatePref(i.name, i.value); });
    });
    u.$$("[data-close]", dlg).forEach(function (b) {
      b.addEventListener("click", function () { dlg.close(); });
    });

    var resizeTimer;
    addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(render, 150);
    });

    render();
  }

  app.controller = { init: init };
})(window.ManagerApp = window.ManagerApp || {});
