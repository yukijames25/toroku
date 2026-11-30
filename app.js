// 画面の配線だけ。判定はすべて core/toroku.js。データは保存も送信もしない。
(function () {
  "use strict";
  var T = window.Toroku;
  var $ = function (id) { return document.getElementById(id); };
  var last = null, filter = "all";

  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function badge(x) { return el("span", x.label, "badge b-" + x.status); }
  function link(x) {
    if (!x.url) return el("span", "—");
    var a = el("a", "公表サイトで確認");
    a.href = x.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function reasonList(x) {
    var ul = el("ul", null, "reasons");
    x.reasons.forEach(function (s) { ul.appendChild(el("li", s)); });
    return ul;
  }
  function strict() { return $("strict").checked; }

  // ---- 1 件 ----
  function single() {
    var out = $("oneOut"); out.textContent = "";
    if (!$("single").value.trim()) { out.classList.remove("show"); return; }
    var x = T.check({ name: $("singleName").value, regNo: $("single").value, corpNo: $("singleCorp").value }, { strictFormat: strict() });
    var head = el("div"); head.appendChild(badge(x)); head.appendChild(document.createTextNode(" "));
    head.appendChild(el("span", x.normalized || "（13 桁の番号として読めません）", "num"));
    out.appendChild(head);
    out.appendChild(reasonList(x));
    var p = el("p", null, "hint"); p.appendChild(link(x));
    if (x.url) p.appendChild(document.createTextNode("　← 登録・取消・失効の有無と名称はここで確認"));
    out.appendChild(p);
    out.classList.add("show");
  }
  ["single", "singleName", "singleCorp"].forEach(function (id) { $(id).addEventListener("input", single); });

  // ---- まとめて ----
  function run() {
    var p = T.parseTable($("bulk").value);
    $("exportMsg").hidden = true;
    if (!p.rows.length) { $("bulkOut").hidden = true; last = null; return; }
    last = T.checkAll(p.rows, { strictFormat: strict() });
    var s = last.summary, sum = $("summary"); sum.textContent = "";
    sum.appendChild(el("span", s.total + " 行" + (p.header ? "（見出し行を除く）" : "")));
    [["error", "誤り"], ["warn", "要確認"], ["ok", "OK"]].forEach(function (k) {
      sum.appendChild(el("span", k[1] + " " + s[k[0]], "badge b-" + k[0]));
    });
    draw();
    $("bulkOut").hidden = false;
  }
  function draw() {
    var tb = $("tbody"); tb.textContent = "";
    last.results.forEach(function (x) {
      if (filter !== "all" && x.status !== filter) return;
      var tr = el("tr", null, "s-" + x.status);
      tr.appendChild(el("td", String(x.line)));
      var b = el("td"); b.appendChild(badge(x)); tr.appendChild(b);
      tr.appendChild(el("td", x.name));
      tr.appendChild(el("td", x.input, "mono"));
      tr.appendChild(el("td", x.normalized || "—", "mono"));
      var r = el("td"); r.appendChild(reasonList(x)); tr.appendChild(r);
      var l = el("td", null, "nw"); l.appendChild(link(x)); tr.appendChild(l);
      tb.appendChild(tr);
    });
  }
  document.querySelectorAll("[data-f]").forEach(function (b) {
    b.addEventListener("click", function () {
      filter = b.getAttribute("data-f");
      document.querySelectorAll("[data-f]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      if (last) draw();
    });
  });
  $("run").addEventListener("click", run);
  $("strict").addEventListener("change", function () { single(); if (last) run(); });
  $("clear").addEventListener("click", function () { $("bulk").value = ""; run(); });
  $("sample").addEventListener("click", function () {
    // 番号は公表されている法人のもの（国税庁・公益社団法人日本放射線技術学会）と、それを崩したもの。
    // 「サンプル商事」などの名前は架空。
    $("bulk").value = [
      "取引先名\t登録番号\t法人番号",
      "国税庁\tT7000012050002\t7000012050002",
      "公益社団法人日本放射線技術学会\tT1130005012349\t",
      "株式会社サンプル商事\tT7000012050003\t",
      "国税庁\t７０００-０１２０-５０００２\t",
      "合同会社みほん\tT130005012349\t",
      "みほん株式会社\tT1130005012349\t7000012050002",
      "有限会社テスト\tT7OOO012050002\t"
    ].join("\n");
    run();
  });

  // ---- 書き出し（Blob を端末に保存するだけ。通信しない） ----
  $("export").addEventListener("click", function () {
    if (!last) return;
    var csv = T.toCSV(last.results), blob, msg = $("exportMsg");
    msg.hidden = true;
    if ($("enc").value === "sjis") {
      try {
        var e = T.encodeShiftJIS(csv);
        blob = new Blob([e.bytes], { type: "text/csv;charset=shift_jis" });
        if (e.lost) { msg.textContent = "Shift_JIS にない文字 " + e.lost + " 個を「?」にしました。元の文字が必要なら UTF-8 で書き出してください。"; msg.hidden = false; }
      } catch (err) {
        msg.textContent = err.message + "。UTF-8（BOM 付き）で書き出しました。"; msg.hidden = false;
      }
    }
    if (!blob) blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    var d = new Date(), pad = function (n) { return ("0" + n).slice(-2); };
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "toroku_" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
})();
