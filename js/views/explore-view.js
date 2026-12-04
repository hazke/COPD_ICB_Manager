/* GP Explorer view: HTML5 Canvas scatter/funnel plot, region legend, and outlier shortlist */
(function (app) {
  "use strict";

  app.views = app.views || {};
  var scatterCache = null;

  function shapeSvg(i, c) {
    if (!app.utils.useShapes()) i = 0;
    var s = [
      '<circle cx="7" cy="7" r="5.5"/>',
      '<rect x="1.5" y="1.5" width="11" height="11"/>',
      '<path d="M7 1L13 12.5H1z"/>',
      '<path d="M7 .5L13.5 7 7 13.5.5 7z"/>',
      '<path d="M4.5 1h5v3.5H13v5H9.5V13h-5V9.5H1v-5h3.5z"/>',
      '<path d="M1 1.5h12L7 13z"/>',
      '<path d="M7 .8l1.8 4 4.4.4-3.3 2.9 1 4.3L7 10.2 3.1 12.4l1-4.3L.8 5.2l4.4-.4z"/>'
    ][i];
    return '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" fill="' + c + '">' + s + "</svg>";
  }

  function gpCard() {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils;
    if (S.hover == null) return '<div class="gp-card empty">Point at a dot to see the practice. Click it to open its full profile.</div>';
    var g = st.GPS[S.hover];
    return '<div class="gp-card"><b>' + u.esc(g.name) + "</b> " + g.code + "<br>" + u.esc(st.D.icbs[g.icb].name) + "<br>Prevalence " + u.pct(g.v.prev, "prev") + "<br>" + M[S.y].label + " " + u.pct(g.v[S.y], S.y) + " (" + u.fmtN(g[M[S.y].n]) + " of " + u.fmtN(g[M[S.y].d]) + ")</div>";
  }

  function explain(k) {
    var st = app.store, S = st.getState(), M = app.config.MEASURES, u = app.utils, m = M[k];
    if (S.chart === "funnel") {
      return "<h2>How to read this</h2><p><b>Across:</b> eligible patients at the practice (log scale).</p><p><b>Up:</b> " + u.esc(m.long) + ".</p>" +
        "<p><b>Funnel lines:</b> the expected range around England (" + u.fmt(st.ENG[k], 1) + "%). Small practices swing more by chance, so their range is wider.</p>" +
        "<p><b>Dots outside the funnel</b> differ by more than size and the usual variation explain. These are the ones worth a closer look.</p>" +
        '<p class="fine">95% limits, adjusted for the variation seen between all practices. Practices with fewer than 10 eligible patients are not drawn.</p>' + gpCard();
    }
    return "<h2>How to read this</h2><p><b>Question:</b> which practices have higher COPD prevalence but lower " + m.label.toLowerCase() + "?</p>" +
      "<p><b>Across:</b> registered COPD prevalence, register ÷ list size.</p><p><b>Up:</b> " + u.esc(m.long) + ", numerator ÷ eligible patients including PCA.</p>" +
      "<p><b>Colour and shape:</b> NHS region. Click a region to highlight it.</p><p><b>Dot size:</b> number of patients on the COPD register.</p>" +
      "<p><b>Dashed lines:</b> England values. The lower-right corner holds more COPD and fewer " + (k === "c8" ? "referrals" : "reviews") + ".</p>" +
      '<p class="fine">The two axes use different denominators. A low value can come from eligibility, case mix or recording, so check exceptions and data notes before drawing conclusions.</p>' + gpCard();
  }

  function outliers(k) {
    var st = app.store, S = st.getState(), D = st.D, M = app.config.MEASURES, u = app.utils, m = M[k];
    var rows = st.GPS.filter(function (g) { return st.inScope(g) && st.svcFlag(g, k) < 0; }).sort(function (a, b) { return a.z[k] - b.z[k]; });
    var nm = S.iso != null ? D.regions[S.iso].name : st.scopeName();
    var html = rows.length
      ? '<div class="tbl-wrap short"><table class="gp-table"><thead><tr><th>Practice</th><th>ICB</th><th class="num">Prevalence</th><th class="num">' + m.label + '</th><th class="num">Patients</th><th class="num">Exception rate</th><th>Check</th></tr></thead><tbody>' +
        rows.slice(0, 200).map(function (g) {
          var dq = st.dataFlags(g), pf = st.svcFlag(g, "pca") > 0;
          return '<tr><td><button class="link" data-gp="' + g.i + '">' + u.esc(g.name) + "</button></td><td>" + u.esc(D.icbs[g.icb].name) + '</td><td class="num">' + u.pct(g.v.prev, "prev") + '</td><td class="num">' + u.pct(g.v[k], k) + '</td><td class="num">' + u.fmtN(g[m.n]) + " / " + u.fmtN(g[m.d]) + '</td><td class="num">' + u.pct(g.v.pca, "pca") + "</td><td>" +
            (pf ? '<span class="flag dq">High exceptions</span> ' : "") + (dq.length ? '<span class="flag dq">' + u.esc(dq[0]) + "</span>" : "") + "</td></tr>";
        }).join("") + "</tbody></table></div>"
      : '<p class="empty">No practices in ' + u.esc(nm) + " are below the expected range for this measure.</p>";
    return {
      title: rows.length + " practices in " + u.esc(nm) + " with " + m.label.toLowerCase() + " lower than expected",
      hint: "Sorted by how far below the expected range they are. A shortlist for a conversation, not a judgement.",
      html: html
    };
  }

  function renderExplore() {
    var st = app.store, S = st.getState(), D = st.D, M = app.config.MEASURES, u = app.utils;
    var k = S.y, scope = S.level === "england" ? null : st.scopeName(), cols = u.regionColors();
    var leg = D.regions.map(function (r, i) {
      return '<button class="lg-item" data-iso="' + i + '" aria-pressed="' + (S.iso === i) + '">' + shapeSvg(i, cols[i]) + "<span>" + u.esc(r.name) + "</span></button>";
    }).join("");
    var list = outliers(k);
    return '<div class="ex-head"><div><h1 class="h1">Which practices have more COPD and fewer referrals?</h1>' +
      '<p class="sub">One dot is one GP practice, England 2021/22. ' + (scope ? "Highlighting <b>" + u.esc(scope) + '</b> from the area explorer. <button class="link" data-go="england">Show all England</button>' : "Pick a region below to highlight it.") + "</p></div>" +
      '<div class="ctl"><div class="seg" role="group" aria-label="Measure on the vertical axis">' +
        ["c8", "c10"].map(function (x) { return '<button data-y="' + x + '" aria-pressed="' + (S.y === x) + '">' + M[x].label + "</button>"; }).join("") + "</div>" +
        '<div class="seg" role="group" aria-label="Chart type">' +
        '<button data-chart="scatter" aria-pressed="' + (S.chart === "scatter") + '">Against prevalence</button><button data-chart="funnel" aria-pressed="' + (S.chart === "funnel") + '">Against practice size</button></div></div></div>' +
      '<div class="ex-grid"><section class="panel"><div class="canvas-wrap"><canvas id="sc" aria-label="Scatter chart of GP practices"></canvas></div>' +
        '<div class="reg-legend" role="group" aria-label="Regions">' + leg + "</div></section>" +
        '<aside class="panel explain">' + explain(k) + "</aside></div>" +
      '<section class="panel out"><div class="panel-h"><h2>' + list.title + '</h2><p class="hint">' + list.hint + "</p></div>" + list.html + "</section>";
  }

  function dot(c, x, y, r, shape) {
    c.beginPath();
    if (!shape) c.arc(x, y, r, 0, Math.PI * 2);
    else if (shape === 1) c.rect(x - r, y - r, 2 * r, 2 * r);
    else if (shape === 2) { c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 1.1, y + r * 0.9); c.lineTo(x - r * 1.1, y + r * 0.9); c.closePath(); }
    else if (shape === 3) { c.moveTo(x, y - r * 1.3); c.lineTo(x + r * 1.3, y); c.lineTo(x, y + r * 1.3); c.lineTo(x - r * 1.3, y); c.closePath(); }
    else if (shape === 4) { var a = r * 0.45; c.rect(x - a, y - r * 1.2, 2 * a, 2.4 * r); c.rect(x - r * 1.2, y - a, 2.4 * r, 2 * a); }
    else if (shape === 5) { c.moveTo(x - r * 1.1, y - r * 0.9); c.lineTo(x + r * 1.1, y - r * 0.9); c.lineTo(x, y + r * 1.2); c.closePath(); }
    else {
      for (var i = 0; i < 10; i++) {
        var ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.55 : r * 1.3;
        c.lineTo(x + rr * Math.cos(ang), y + rr * Math.sin(ang));
      }
      c.closePath();
    }
    c.fill();
    c.stroke();
  }

  function drawScatter() {
    var st = app.store, S = st.getState(), D = st.D, M = app.config.MEASURES, Z = app.config.Z_LIMIT, u = app.utils;
    var cv = u.$("#sc");
    if (!cv) return;
    var wrap = cv.parentNode, W = wrap.clientWidth, H = Math.max(420, Math.min(560, Math.round(W * 0.62))), dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    var c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    var k = S.y, m = M[k], L = 56, R = 16, T = 14, B = 46, funnel = S.chart === "funnel";
    var pts = st.GPS.filter(function (g) { return g.v[k] != null && (!funnel || g[m.d] >= 10); });
    var xmax = funnel ? Math.max.apply(null, pts.map(function (g) { return g[m.d]; })) : 8;
    var xmin = funnel ? 10 : 0;
    function X(v) { return funnel ? L + (Math.log(v) - Math.log(xmin)) / (Math.log(xmax) - Math.log(xmin)) * (W - L - R) : L + Math.min(v, xmax) / xmax * (W - L - R); }
    function Y(v) { return T + (1 - v / 100) * (H - T - B); }

    var ink = u.cssv("--ink-2"), line = u.cssv("--line"), text = u.cssv("--ink");
    c.font = "12px " + getComputedStyle(document.body).fontFamily;
    c.fillStyle = ink; c.strokeStyle = line; c.lineWidth = 1;
    [0, 25, 50, 75, 100].forEach(function (t) {
      c.beginPath(); c.moveTo(L, Y(t)); c.lineTo(W - R, Y(t)); c.stroke();
      c.textAlign = "right"; c.fillText(t + "%", L - 8, Y(t) + 4);
    });
    var xt = funnel ? [10, 30, 100, 300, 1000].filter(function (v) { return v <= xmax; }) : [0, 1, 2, 3, 4, 5, 6, 7, 8];
    c.textAlign = "center";
    xt.forEach(function (t) { c.fillText(funnel ? u.fmtN(t) : t + "%", X(t), H - B + 18); });
    c.fillText(funnel ? "Eligible patients at the practice (log scale)" : "Registered COPD prevalence", L + (W - L - R) / 2, H - 8);
    c.save(); c.translate(14, T + (H - T - B) / 2); c.rotate(-Math.PI / 2); c.fillText(m.long, 0, 0); c.restore();

    c.setLineDash([5, 4]); c.strokeStyle = ink;
    c.beginPath(); c.moveTo(L, Y(st.ENG[k])); c.lineTo(W - R, Y(st.ENG[k])); c.stroke();
    if (!funnel) { c.beginPath(); c.moveTo(X(st.ENG.prev), T); c.lineTo(X(st.ENG.prev), H - B); c.stroke(); }
    c.setLineDash([]);

    if (funnel) {
      var p = st.ENG[k] / 100, tau = D.meta.tau[k];
      [-1, 1].forEach(function (s) {
        c.beginPath();
        for (var i = 0; i <= 80; i++) {
          var n = Math.exp(Math.log(xmin) + i / 80 * (Math.log(xmax) - Math.log(xmin)));
          var v = Math.max(0, Math.min(1, p + s * Z * Math.sqrt(p * (1 - p) / n + tau * tau))) * 100;
          if (i) c.lineTo(X(n), Y(v)); else c.moveTo(X(n), Y(v));
        }
        c.strokeStyle = text; c.lineWidth = 1.5; c.stroke();
      });
    }

    var cols = u.regionColors(), shapes = u.useShapes(), muted = u.cssv("--muted-dot");
    var anyScope = S.iso != null || S.level !== "england";
    var drawn = [];
    [false, true].forEach(function (pass) {
      pts.forEach(function (g) {
        var ins = st.inScope(g);
        if (ins !== pass) return;
        var x = funnel ? X(g[m.d]) : X(g.v.prev), y = Y(g.v[k]);
        var r = funnel ? 3 : Math.max(1.6, Math.min(9, Math.sqrt(g.regn) / 4.2));
        c.globalAlpha = anyScope && !ins ? 0.35 : 0.72;
        var col = anyScope && !ins ? muted : cols[g.reg];
        if (S.level === "icb" && ins && S.iso == null) col = u.cssv("--accent");
        c.fillStyle = col; c.strokeStyle = u.cssv("--paper"); c.lineWidth = 0.6;
        dot(c, x, y, r, shapes && !(anyScope && !ins) ? g.reg : 0);
        if (ins) drawn.push([x, y, g.i, r]);
      });
    });
    c.globalAlpha = 1;
    if (!funnel) {
      c.fillStyle = ink; c.textAlign = "right"; c.font = "600 12px " + getComputedStyle(document.body).fontFamily;
      c.fillText("More COPD, fewer " + (k === "c8" ? "referrals" : "reviews"), W - R - 4, H - B - 8);
    }
    if (S.hover != null) {
      var hg = st.GPS[S.hover];
      if (hg.v[k] != null) {
        c.strokeStyle = text; c.lineWidth = 2.5;
        c.beginPath(); c.arc(funnel ? X(hg[m.d]) : X(hg.v.prev), Y(hg.v[k]), 9, 0, Math.PI * 2); c.stroke();
      }
    }
    scatterCache = { pts: drawn };
  }

  function scatterHit(ev) {
    if (!scatterCache) return null;
    var b = ev.target.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, best = null, bd = 100;
    for (var i = scatterCache.pts.length - 1; i >= 0; i--) {
      var p = scatterCache.pts[i], d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
      if (d < bd && d < Math.max(64, p[3] * p[3])) { bd = d; best = p[2]; }
    }
    return best;
  }

  app.views.renderExplore = renderExplore;
  app.views.drawScatter = drawScatter;
  app.views.scatterHit = scatterHit;
  app.views.gpCard = gpCard;
})(window.ManagerApp = window.ManagerApp || {});
