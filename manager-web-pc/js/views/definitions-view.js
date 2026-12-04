/* Definitions and data notes view renderer */
(function (app) {
  "use strict";

  app.views = app.views || {};

  app.views.renderDefinitions = function () {
    var st = app.store, D = st.D, M = app.config.MEASURES, ADM = app.config.ADMISSIONS, u = app.utils;
    var c = st.counts(st.GPS);
    var rows = Object.keys(M).map(function (k) {
      var m = M[k];
      return '<tr><th scope="row">' + m.long + "</th><td>" + m.num + "</td><td>" + m.den + "</td><td>" + m.year + "</td><td>GP, summed to ICB and region</td><td>" + m.read + "</td></tr>";
    }).join("") + Object.keys(ADM).map(function (k) {
      var a = ADM[k];
      return '<tr><th scope="row">' + a.long + '</th><td colspan="2">Published area rate (' + a.unit + "). " + a.note + "</td><td>" + a.year + "</td><td>Historical CCG (106 areas)</td><td>Area figure, repeated on every practice row in the source; counted once per area here.</td></tr>";
    }).join("");

    return '<h1 class="h1">Definitions and data notes</h1><p class="sub">What each number means, where it comes from, and what it cannot tell you.</p>' +
      '<section class="panel"><h2>Measures</h2><div class="tbl-wrap"><table class="defs"><thead><tr><th>Measure</th><th>Numerator</th><th>Denominator</th><th>Year</th><th>Level</th><th>Read with care</th></tr></thead><tbody>' + rows + "</tbody></table></div></section>" +
      '<div class="defs-grid"><section class="panel"><h2>Data coverage</h2><ul>' +
        "<li><b>" + u.fmtN(c.n) + "</b> GP practices in England after cleaning the source file.</li>" +
        "<li><b>" + u.fmtN(c.mapped) + "</b> have a verified location and appear on maps. The rest still count in every total.</li>" +
        "<li>Rehab referral cannot be calculated for <b>" + c.c8na + "</b> practices (no eligible patients). That is not the same as 0%.</li>" +
        "<li><b>" + c.c8small + "</b> practices have fewer than 10 patients eligible for rehab referral. Their rates swing widely by chance.</li>" +
        "<li>Admissions and asthma figures cover 101 of 106 areas (100 for under-19 admissions). Six areas changed code in 2022 and are drawn with their nearest 2021 boundary.</li>" +
        "<li>Geography: 7 NHS regions and 42 ICBs (July 2022). England only.</li></ul></section>" +
      '<section class="panel"><h2>Flags</h2><p><span class="flag svc">▼ Lower</span> <span class="flag svc">▲ Higher</span> The practice is outside the expected range compared with England.</p>' +
        "<p>Expected range = England rate ± 1.96 × √(p(1−p)/n + τ²). <i>n</i> is the practice’s eligible patients; τ allows for the usual variation between practices (rehab " + D.meta.tau.c8 + ", review " + D.meta.tau.c10 + ", exceptions " + D.meta.tau.pca + "). Only practices with 10 or more eligible patients are flagged.</p>" +
        '<p><span class="flag dq">Small numbers</span> <span class="flag dq">Not calculable</span> <span class="flag dq">No map</span> Data-quality notes. Check these before reading a result.</p>' +
        "<p>Colours on maps show size of a value only. There is no red-amber-green rating, because no agreed benchmark or threshold has been set.</p></section>" +
      '<section class="panel"><h2>Not yet available</h2><ul><li><b>Vaccination</b> and <b>smoking status</b> were asked for in the interview but are not in the data supply.</li><li>No deprivation, age or ethnicity data, so differences cannot be adjusted for population.</li><li>No agreed risk thresholds for red-amber-green ratings.</li></ul></section>' +
      '<section class="panel"><h2>Sources</h2><ul><li>Course extract Full_Data(1).xlsx: QOF 2020/21 and 2021/22 GP data with historical CCG indicators (OHID).</li><li>ONS boundaries: NHS regions and ICBs July 2022, CCGs April 2021, and the 2022 sub-ICB to ICB lookup.</li></ul></section></div>';
  };
})(window.ManagerApp = window.ManagerApp || {});
