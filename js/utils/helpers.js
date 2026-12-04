/* Formatting, colour interpolation, geometry, tooltip, toast, and export utilities */
(function (app) {
  "use strict";

  var tipEl = null;
  var toastTimer = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fmt(v, dp) { return v == null ? "n/a" : v.toFixed(dp); }
  function fmtN(v) { return v == null ? "n/a" : v.toLocaleString("en-GB"); }
  function pct(v, k) { return v == null ? "Not calculable" : fmt(v, app.config.MEASURES[k].dp) + "%"; }
  function diff(v, e, dp) {
    if (v == null) return "";
    var d = v - e;
    var s = (d >= 0 ? "+" : "−") + Math.abs(d).toFixed(dp);
    return s + " pts vs England";
  }

  function cssv(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function ramp() { return [1, 2, 3, 4, 5].map(function (i) { return cssv("--seq-" + i); }); }
  function hexToRgb(h) {
    h = h.replace("#", "");
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }
  function mix(a, b, t) {
    var A = hexToRgb(a), B = hexToRgb(b);
    return "rgb(" + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(",") + ")";
  }
  function colorFor(v, lo, hi) {
    var r = ramp();
    if (v == null) return cssv("--na");
    var t = hi > lo ? Math.min(1, Math.max(0, (v - lo) / (hi - lo))) : 0.5;
    var x = t * 4, i = Math.min(3, Math.floor(x));
    return mix(r[i], r[i + 1], x - i);
  }
  function quant(arr, q) {
    var a = arr.filter(function (v) { return v != null; }).sort(function (x, y) { return x - y; });
    if (!a.length) return null;
    return a[Math.min(a.length - 1, Math.floor(q * (a.length - 1)))];
  }
  function median(arr) { return quant(arr, 0.5); }
  function regionColors() { return [1, 2, 3, 4, 5, 6, 7].map(function (i) { return cssv("--cat-" + i); }); }
  function useShapes() { var m = document.documentElement.getAttribute("data-colors"); return m && m !== "standard"; }

  function bbOf(list) {
    var b = [1e9, 1e9, -1e9, -1e9];
    list.forEach(function (x) {
      b = [Math.min(b[0], x[0]), Math.min(b[1], x[1]), Math.max(b[2], x[2]), Math.max(b[3], x[3])];
    });
    return b;
  }

  function viewBoxFor(b, svg) {
    var W = svg.clientWidth || 600, H = svg.clientHeight || 560, pad = 0.06;
    var w = b[2] - b[0], h = b[3] - b[1];
    w *= 1 + pad * 2;
    h *= 1 + pad * 2;
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, ar = W / H;
    if (w / h > ar) h = w / ar; else w = h * ar;
    return [cx - w / 2, cy - h / 2, w, h];
  }

  function tip(html, ev) {
    if (!tipEl) tipEl = $("#tip");
    if (!html) { tipEl.hidden = true; return; }
    tipEl.innerHTML = html;
    tipEl.hidden = false;
    var x = ev.clientX + 14, y = ev.clientY + 14, w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
    if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
    tipEl.style.left = x + "px";
    tipEl.style.top = y + "px";
  }

  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3000);
  }

  function downloadCsv(head, lines, filename) {
    var csv = [head].concat(lines).map(function (r) {
      return r.map(function (x) {
        x = String(x == null ? "" : x);
        return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
      }).join(",");
    }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = filename.replace(/[^\w\-.]+/g, "_");
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("Downloaded " + a.download);
  }

  function copyText(text, successMsg) {
    var done = function () { toast(successMsg || "Copied"); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); }
      catch (e) { toast("Select the text and copy it"); }
      ta.remove();
    }
  }

  app.utils = {
    $: $, $$: $$, esc: esc, fmt: fmt, fmtN: fmtN, pct: pct, diff: diff,
    cssv: cssv, ramp: ramp, colorFor: colorFor, quant: quant, median: median,
    regionColors: regionColors, useShapes: useShapes, bbOf: bbOf, viewBoxFor: viewBoxFor,
    tip: tip, toast: toast, downloadCsv: downloadCsv, copyText: copyText
  };
})(window.ManagerApp = window.ManagerApp || {});
