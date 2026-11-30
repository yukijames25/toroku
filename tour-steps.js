/* 使い方ガイドの手順（toroku） */
window.addEventListener("load", function () {
  Tour.init({ key: "toroku", steps: [
    { title: "toroku へようこそ", text: "インボイスの登録番号（T＋13 桁）の打ち間違い・桁不足・全角・T 抜けを確かめます。データは送信しません。" },
    { sel: "#single", title: "1 件だけ確かめる", text: "請求書の番号をそのまま入れると、すぐに判定が出ます。" },
    { sel: "#bulk", title: "まとめて確かめる", text: "取引先の一覧（取引先名・登録番号・法人番号）を Excel から貼ると、全部を一度に確かめます。" },
    { sel: "#bulkOut", title: "結果", text: "OK／要確認／誤り と理由が出ます。登録されているかは、各行のリンクから国税庁の公表サイトで確かめてください。", onEnter: function () { var o = document.getElementById("bulkOut"); if (o && o.hidden) document.getElementById("sample").click(); } }
  ]});
});
