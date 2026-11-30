// node tests/run.js — 依存なし。
// 実在の番号は公表されている法人のものだけを使う（個人事業者の番号は使わない）。
//   7000012050002 国税庁（法人番号公表サイトで確認）
//   1130005012349 公益社団法人日本放射線技術学会（インボイス公表サイトで登録を確認）
//   8700110005901 国税庁 checkdigit.pdf の計算例（会社法人等番号 700110005901 を「仮定した」例）
"use strict";
var fs = require("fs"), path = require("path");
var T = require("../core/toroku.js");
var pass = 0, fail = 0;
function t(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "\n     got  " + JSON.stringify(got) + "\n     want " + JSON.stringify(want)));
}
function has(r, word) { return r.reasons.some(function (x) { return x.indexOf(word) >= 0; }); }
var NTA = "7000012050002", JSRT = "1130005012349";

// --- 検査用数字の式 ---
t("01 国税庁 PDF の例: 700110005901 → 8", T.checkDigit("700110005901"), 8);
t("02 国税庁の法人番号 7000012050002 の検査用数字は 7", T.checkDigit("000012050002"), 7);
t("03 1130005012349 の検査用数字は 1", T.checkDigit("130005012349"), 1);
t("04 余り 0 のときは 9（9−0）", T.checkDigit("000000000000"), 9);

// --- 1 件の判定 ---
var r = T.check({ name: "国税庁", regNo: "T" + NTA });
t("05 正しい番号 → OK・確認リンク", [r.status, r.normalized, r.url], ["ok", "T" + NTA, T.KOHYO_URL + NTA]);
r = T.check({ name: "公益社団法人日本放射線技術学会", regNo: "T" + JSRT, corpNo: JSRT });
t("06 法人番号と一致 → OK", [r.status, has(r, "法人番号と一致")], ["ok", true]);
r = T.check({ regNo: "Ｔ７００００１２０５０００２" });
t("07 全角 → 要確認（直した形は正しい）", [r.status, r.normalized, has(r, "全角")], ["warn", "T" + NTA, true]);
r = T.check({ regNo: "Ｔ７００００１２０５０００２" }, { strictFormat: false });
t("08 全角・表記の揺れを許す設定 → OK", r.status, "ok");
r = T.check({ name: "国税庁", regNo: NTA });
t("09 T 抜け → 要確認", [r.status, r.normalized, has(r, "T がありません")], ["warn", "T" + NTA, true]);
r = T.check({ regNo: "T7-0000-1205-0002" });
t("10 ハイフン入り → 要確認・整えると正しい", [r.status, r.normalized, has(r, "ハイフン")], ["warn", "T" + NTA, true]);
r = T.check({ regNo: " T 7000 0120 50002 " });
t("11 空白入り → 要確認・整えると正しい", [r.status, r.normalized], ["warn", "T" + NTA]);
r = T.check({ regNo: "t" + NTA });
t("12 小文字 t", [r.status, r.normalized, has(r, "小文字")], ["warn", "T" + NTA, true]);
r = T.check({ regNo: "登録番号：T" + NTA });
t("13 見出し「登録番号：」付き → 外して判定", [r.normalized, has(r, "見出し")], ["T" + NTA, true]);
r = T.check({ name: "株式会社サンプル", regNo: "T8000012050002" });
t("14 検査用数字の誤り＋名前が法人 → 誤り", [r.status, has(r, "計算すると 7")], ["error", true]);
r = T.check({ name: "サンプル商店", regNo: "T8000012050002" });
t("15 検査用数字の誤り＋法人か分からない → 要確認（個人の式は未確認）", [r.status, has(r, "確認できていません")], ["warn", true]);
r = T.check({ name: "サンプル商店", regNo: "T8000012050002", corpNo: NTA });
t("16 検査用数字の誤り＋マスタに法人番号あり → 誤り", r.status, "error");
r = T.check({ regNo: "T000012050002" });
t("17 12 桁（先頭が抜けた）→ 誤り・抜けた数字 7 を示す", [r.status, r.normalized, has(r, "12 桁"), has(r, "検査用数字 7")], ["error", "", true, true]);
r = T.check({ regNo: "T70000120500021" });
t("18 14 桁 → 誤り", [r.status, has(r, "14 桁")], ["error", true]);
r = T.check({ regNo: "T7OOO012050002" });
t("19 英字 O 混じり → 誤り・0 の打ち間違いのヒント", [r.status, has(r, "数字の 0")], ["error", true]);
r = T.check({ regNo: "" });
t("20 空欄 → 誤り", [r.status, has(r, "空です")], ["error", true]);
r = T.check({ regNo: "7.00001E+12" });
t("21 Excel の指数表示 → 誤り", [r.status, has(r, "指数表示")], ["error", true]);
r = T.check({ name: "公益社団法人日本放射線技術学会", regNo: "T" + JSRT, corpNo: NTA });
t("22 マスタの法人番号と不一致 → 誤り・違う桁を示す", [r.status, has(r, "一致しません"), has(r, "違う桁: 1・2・3")], ["error", true, true]);
r = T.check({ name: "国税庁", regNo: "T" + NTA, corpNo: "7000012050003" });
t("23 マスタ側の法人番号の検査用数字が誤り → 要確認", [r.status, has(r, "マスタ側")], ["warn", true]);
r = T.check({ name: "株式会社サンプル", regNo: "T7000012500002" });
t("24 隣り合う 2 桁の入れ替え（05→50）を検出", [T.isValidCorporateNumber("7000012500002"), r.status], [false, "error"]);
r = T.check({ name: "国税庁", regNo: "T" + NTA, corpNo: "７０００ ０１２ ０５０００２" });
t("25 マスタの法人番号が全角・空白でも照合できる", [r.status, has(r, "法人番号と一致")], ["ok", true]);
t("26 ㈱ も法人格として拾う", [T.looksLikeCorporation("㈱サンプル"), T.looksLikeCorporation("サンプル商店")], [true, false]);
t("27 長さが足りない番号には確認リンクを出さない", T.check({ regNo: "T123" }).url, "");

// --- 一括 ---
var p = T.parseTable("取引先名\t登録番号\t法人番号\r\n国税庁\tT" + NTA + "\t" + NTA + "\r\n\r\nサンプル\tT123\t\r\n");
t("28 Excel 貼り付け（見出しあり・空行は飛ばす）", [p.header, p.rows.length, p.rows[0].corpNo, p.rows[1].line], [true, 2, NTA, 3]);
p = T.parseTable('"株式会社サンプル, 本店",T' + NTA + "\n国税庁," + NTA);
t("29 CSV（見出しなし・引用符の中のカンマ）", [p.header, p.rows[0].name, p.rows[1].regNo], [false, "株式会社サンプル, 本店", NTA]);
p = T.parseTable("法人番号,登録番号,仕入先\n" + NTA + ",T" + NTA + ",国税庁");
t("30 見出しの列の順番が違っても読める", [p.rows[0].name, p.rows[0].regNo, p.rows[0].corpNo], ["国税庁", "T" + NTA, NTA]);
var all = T.checkAll([{ line: 2, name: "A社", regNo: "T" + NTA }, { line: 3, name: "B社", regNo: "T" + NTA }, { line: 4, name: "x", regNo: "1" }]);
t("31 同じ番号が別の取引先名に → 要確認・集計", [all.results[0].status, all.results[1].reasons.slice(-1)[0].indexOf("2 行目") >= 0, all.summary], ["warn", true, { total: 3, ok: 0, warn: 2, error: 1 }]);

// --- 書き出し ---
var csv = T.toCSV([T.check({ name: "=HYPERLINK(\"x\")", regNo: "T" + NTA })]);
t("32 CSV: 数式に見える値は ' を付けて無効化", csv.split("\r\n")[1].indexOf("1,\"'=HYPERLINK(\"\"x\"\")\",") === 0, true);
var enc = T.encodeShiftJIS("取引先,判定\r\n国税庁,要確認\r\n");
t("33 Shift_JIS に変換して戻すと同じ文字", [new TextDecoder("shift_jis").decode(enc.bytes), enc.lost], ["取引先,判定\r\n国税庁,要確認\r\n", 0]);
t("34 Shift_JIS にない文字は ? にして数える", T.encodeShiftJIS("A😀").lost, 1);

// --- 通信しないこと ---
var root = path.join(__dirname, "..");
var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
t("35 CSP で connect-src 'none'・default-src 'none'", [/connect-src 'none'/.test(html), /default-src 'none'/.test(html)], [true, true]);
var code = ["index.html", "app.js", "core/toroku.js"].map(function (f) { return fs.readFileSync(path.join(root, f), "utf8"); }).join("\n");
t("36 fetch / XMLHttpRequest / WebSocket / localStorage を使っていない", /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB/.test(code), false);

// --- 速さ（作った番号。実在の事業者の番号ではない場合も、ある場合もあるので表示しない） ---
var rows = [];
for (var i = 0; i < 10000; i++) { var b = String(100000000000 + i * 7919).slice(-12); rows.push({ line: i + 1, name: "取引先" + i, regNo: "T" + T.checkDigit(b) + b }); }
var t0 = process.hrtime.bigint(); var res = T.checkAll(rows); var ms = Number(process.hrtime.bigint() - t0) / 1e6;
t("37 1 万行を判定（すべて OK）", res.summary.ok, 10000);
console.log("     1 万行: " + ms.toFixed(0) + " ms");

console.log("\n" + pass + " / " + (pass + fail) + " passed");
process.exit(fail ? 1 : 0);
