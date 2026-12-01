import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize } from "../app/quiz/normalize.ts";

test("normalize: CRLFをLFにそろえる", () => {
  assert.equal(normalize("a\r\nb\r\n"), "a\nb");
});

test("normalize: 行末の空白と全体の前後を落とす", () => {
  assert.equal(normalize("  \nhello   \nworld\t\n\n"), "hello\nworld");
});

test("normalize: 途中の行の行頭空白と空行は残す（先頭行の前空白は trim で落ちる）", () => {
  assert.equal(normalize("first\n  indented\n\nnext"), "first\n  indented\n\nnext");
});

test("normalize: 空文字列は空のまま", () => {
  assert.equal(normalize(""), "");
  assert.equal(normalize("  \n \n"), "");
});
