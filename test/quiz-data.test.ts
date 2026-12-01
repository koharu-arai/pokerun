import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const LANGS = ["cpp", "python", "javascript", "typescript", "java", "c", "ruby", "go", "rust", "vb"];

function load(lang: string) {
  return JSON.parse(readFileSync(new URL(`../app/quiz/${lang}.json`, import.meta.url), "utf8"));
}

test("全10言語のデータがあり、idがファイル名と一致する", () => {
  for (const lang of LANGS) {
    const data = load(lang);
    assert.equal(data.id, lang);
    assert.equal(typeof data.label, "string");
    assert.ok(data.label.length > 0);
    assert.ok(Array.isArray(data.questions) && data.questions.length > 0, `${lang}: 問題が無い`);
  }
});

test("問題数：C++は30問、その他は7問（合計93問）", () => {
  let total = 0;
  for (const lang of LANGS) {
    const n = load(lang).questions.length;
    assert.equal(n, lang === "cpp" ? 30 : 7, `${lang} の問題数`);
    total += n;
  }
  assert.equal(total, 93);
});

test("各問題の必須項目が型どおりに入っている", () => {
  for (const lang of LANGS) {
    for (const q of load(lang).questions) {
      const where = `${lang}: ${q.question?.slice(0, 20)}`;
      assert.equal(typeof q.question, "string", where);
      assert.ok(q.question.length > 0, where);
      assert.equal(typeof q.explanation, "string", where);
      assert.ok(q.explanation.length > 0, where);
      if (q.type === "choice") {
        assert.equal(q.choices.length, 4, `${where}（選択肢は4つ）`);
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `${where}（answerの範囲）`);
      } else if (q.type === "output") {
        assert.equal(typeof q.code, "string", where);
        assert.ok(q.code.length > 0, where);
        assert.equal(typeof q.expected, "string", where);
      } else if (q.type === "code") {
        assert.equal(typeof q.stdin, "string", where);
        assert.equal(typeof q.expected, "string", where);
      } else {
        assert.fail(`${where}: 未知の type ${q.type}`);
      }
    }
  }
});
