/* 使い方ガイドの台本（toroku）。初めて開いた人には自動で再生する（約 36 秒）。 */
window.addEventListener("load", function () {
  var $ = function (id) { return document.getElementById(id); };
  // 結果の表は横に長い。スマホでも見せたい列が画面に入るよう、表を横に送る。
  function scrollTableTo(sel) {
    var w = document.querySelector("#bulkOut .tablewrap"), c = document.querySelector(sel);
    if (w && c) w.scrollLeft = Math.max(0, c.offsetLeft + c.offsetWidth - w.clientWidth + 8);
  }
  // 見本の結果がまだ無ければ出しておく（「戻る」や手動で進めたときのため）
  function ensureBulk() { if ($("bulkOut").hidden) $("sample").click(); }
  // デモで入れた番号を残さない
  function clearSingle() {
    var s = $("single");
    if (s.value) { s.value = ""; s.dispatchEvent(new Event("input", { bubbles: true })); }
  }
  Tour.init({ key: "toroku-v2", steps: [
    { sel: ".lead", ms: 4800,
      title: "インボイスの登録番号を確かめます",
      text: "「T＋13 桁」の打ち間違い・全角・T 抜けを見つけます。データはどこにも送りません。" },
    { sel: "#single", type: "７０００-０１２０-５０００２", real: true, ms: 5000,
      title: "請求書の番号を、そのまま入れます",
      text: "全角やハイフン入り、T 抜けのままで大丈夫です。" },
    { sel: "#oneOut", ms: 6200,
      title: "入れたそばから判定が出ます",
      text: "正しい形「T7000012050002」に整え、T 抜け・全角・ハイフンを直したことを教えてくれます。" },
    { sel: "#sample", act: "click", real: true, ms: 4200,
      title: "取引先一覧をまとめて確かめる",
      text: "Excel の表は、すぐ上の欄に貼ります。今回は「見本を入れる」で試します。" },
    { sel: "#summary", ms: 5600,
      onEnter: ensureBulk,
      title: "何件おかしいか、ひと目で分かります",
      text: "赤は「誤り」、黄色は「要確認」、緑は「OK」。下の表に、行ごとの理由が出ます。" },
    { sel: "#tbody tr td.nw a", ms: 6000,
      onEnter: function () { ensureBulk(); scrollTableTo("#tbody tr td.nw"); },
      title: "登録されているかは、国税庁で確認",
      text: "分かるのは番号の形まで。各行の「公表サイトで確認」から、登録や取消の有無を確かめてください。" },
    { sel: "#export", ms: 5200,
      onEnter: function () { ensureBulk(); clearSingle(); },
      title: "結果は CSV で書き出せます",
      text: "Excel でそのまま開けます。次は、あなたの一覧を貼ってみてください。" }
  ]});
});
