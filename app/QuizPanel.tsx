"use client";

import { useState } from "react";
import { QUIZ_DATA } from "./quiz/index";
import type {
  ChoiceQuestion,
  CodeQuestion,
  OutputQuestion,
  QuizQuestion,
} from "./quiz/types";

type Props = {
  initialLang: string;
  onClose: () => void;
};

type Filter = "all" | "choice" | "written";

/** 出力の比較用：行末の空白と全体の前後の空白・改行をそろえる */
const normalize = (s: string): string =>
  s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim();

const typeLabel = (q: QuizQuestion): string =>
  q.type === "choice"
    ? "選択問題"
    : q.type === "output"
      ? "記述問題（出力を書く）"
      : "記述問題（コードを書く）";

/* ---------------- 選択問題 ---------------- */
function ChoiceCard({
  q,
  onAnswer,
}: {
  q: ChoiceQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);

  const pick = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    onAnswer(i === q.answer);
  };

  return (
    <article className="lesson-card">
      <p className="quiz-q-text">{q.question}</p>
      {q.code && <pre className="lesson-code">{q.code}</pre>}
      {q.stdin !== undefined && q.stdin !== "" && (
        <p className="lesson-meta">
          入力：<code>{q.stdin}</code>
        </p>
      )}
      <div className="quiz-choices">
        {q.choices.map((c, i) => {
          let cls = "quiz-choice";
          if (selected !== null) {
            if (i === q.answer) cls += " quiz-choice-correct";
            else if (i === selected) cls += " quiz-choice-wrong";
          }
          return (
            <button
              key={i}
              type="button"
              className={cls}
              onClick={() => pick(i)}
              disabled={selected !== null}
            >
              {c}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div
          className={
            selected === q.answer ? "quiz-result quiz-ok" : "quiz-result quiz-ng"
          }
        >
          <p className="quiz-result-title">
            {selected === q.answer ? "⭕ 正解！" : "❌ 不正解"}
          </p>
          <p className="quiz-explanation">{q.explanation}</p>
        </div>
      )}
    </article>
  );
}

/* ---------------- 記述問題（出力を書く） ---------------- */
function OutputCard({
  q,
  onAnswer,
}: {
  q: OutputQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);

  const check = () => {
    if (checked !== null) return;
    const ok = normalize(text) === normalize(q.expected);
    setChecked(ok);
    onAnswer(ok);
  };

  return (
    <article className="lesson-card">
      <p className="quiz-q-text">{q.question}</p>
      <pre className="lesson-code">{q.code}</pre>
      {q.stdin !== undefined && q.stdin !== "" && (
        <p className="lesson-meta">
          入力：<code>{q.stdin}</code>
        </p>
      )}
      <label className="saved-field-label" htmlFor="quiz-output-answer">
        あなたの答え（表示される通りに入力）
      </label>
      <textarea
        id="quiz-output-answer"
        className="quiz-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="実行結果をここに書く"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        disabled={checked !== null}
      />
      <button
        type="button"
        className="try-btn"
        onClick={check}
        disabled={checked !== null || text.trim() === ""}
      >
        答え合わせ
      </button>
      {checked !== null && (
        <div className={checked ? "quiz-result quiz-ok" : "quiz-result quiz-ng"}>
          <p className="quiz-result-title">
            {checked ? "⭕ 正解！" : "❌ 不正解"}
          </p>
          <p className="lesson-meta quiz-answer-label">正解の出力：</p>
          <pre className="lesson-code quiz-answer-code">{q.expected}</pre>
          <p className="quiz-explanation">{q.explanation}</p>
        </div>
      )}
    </article>
  );
}

/* ---------------- 記述問題（コードを書く） ---------------- */
type RunResp = {
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string;
  statusId: number;
  status: string;
};

function CodeCard({
  q,
  langId,
  onAnswer,
}: {
  q: CodeQuestion;
  langId: string;
  onAnswer: (correct: boolean) => void;
}) {
  const [code, setCode] = useState(q.starter ?? "");
  const [running, setRunning] = useState(false);
  const [judged, setJudged] = useState<boolean | null>(null);
  const [run, setRun] = useState<RunResp | null>(null);
  const [error, setError] = useState<string | null>(null);

  const judge = async () => {
    if (running || judged !== null) return;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: langId, code, stdin: q.stdin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "実行に失敗しました。もう一度試してください");
        return;
      }
      const r = data as RunResp;
      setRun(r);
      const ok = normalize(r.stdout) === normalize(q.expected);
      setJudged(ok);
      onAnswer(ok);
    } catch {
      setError("通信に失敗しました。ネットワークを確認してください");
    } finally {
      setRunning(false);
    }
  };

  return (
    <article className="lesson-card">
      <p className="quiz-q-text">{q.question}</p>
      {q.exampleStdin !== undefined && (
        <p className="lesson-meta">
          入力の例：<code>{q.exampleStdin}</code>
        </p>
      )}
      {q.exampleOutput !== undefined && (
        <p className="lesson-meta">
          出力の例：<code>{q.exampleOutput}</code>
        </p>
      )}
      <p className="lesson-meta">
        ※ 判定には、例とは別の入力を使うことがあります
      </p>
      <label className="saved-field-label" htmlFor="quiz-code-editor">
        コードを書く欄
      </label>
      <textarea
        id="quiz-code-editor"
        className="quiz-editor"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={10}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        disabled={judged !== null}
      />
      <button
        type="button"
        className="try-btn"
        onClick={judge}
        disabled={running || judged !== null || code.trim() === ""}
      >
        {running ? "実行中…" : judged !== null ? "判定済み" : "▶ 実行して答え合わせ"}
      </button>
      {error && <p className="quiz-error">{error}</p>}
      {run && judged !== null && (
        <div className={judged ? "quiz-result quiz-ok" : "quiz-result quiz-ng"}>
          <p className="quiz-result-title">
            {judged ? "⭕ 正解！" : "❌ 不正解"}
          </p>
          {run.compileOutput && (
            <>
              <p className="lesson-meta quiz-answer-label">コンパイルエラー：</p>
              <pre className="lesson-code quiz-answer-code">{run.compileOutput}</pre>
            </>
          )}
          <p className="lesson-meta quiz-answer-label">あなたのコードの出力：</p>
          <pre className="lesson-code quiz-answer-code">
            {run.stdout === "" ? "（出力なし）" : run.stdout}
          </pre>
          {run.stderr && (
            <>
              <p className="lesson-meta quiz-answer-label">標準エラー：</p>
              <pre className="lesson-code quiz-answer-code">{run.stderr}</pre>
            </>
          )}
          <p className="lesson-meta quiz-answer-label">期待される出力：</p>
          <pre className="lesson-code quiz-answer-code">{q.expected}</pre>
          <p className="quiz-explanation">{q.explanation}</p>
        </div>
      )}
    </article>
  );
}

/* ---------------- 本体 ---------------- */
export default function QuizPanel({ initialLang, onClose }: Props) {
  const [langId, setLangId] = useState(
    QUIZ_DATA.some((l) => l.id === initialLang) ? initialLang : QUIZ_DATA[0].id
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [pos, setPos] = useState(0);
  /** 回答記録：キー `${langId}:${問題インデックス}` → 正解かどうか */
  const [results, setResults] = useState<Record<string, boolean>>({});

  const lang = QUIZ_DATA.find((l) => l.id === langId) ?? QUIZ_DATA[0];

  const filtered = lang.questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) =>
      filter === "all"
        ? true
        : filter === "choice"
          ? q.type === "choice"
          : q.type !== "choice"
    );

  const answeredHere = lang.questions.filter(
    (_, i) => results[`${langId}:${i}`] !== undefined
  ).length;
  const correctHere = lang.questions.filter(
    (_, i) => results[`${langId}:${i}`] === true
  ).length;

  const current = filtered[Math.min(pos, Math.max(filtered.length - 1, 0))];

  const switchLang = (id: string) => {
    setLangId(id);
    setPos(0);
  };

  const switchFilter = (f: Filter) => {
    setFilter(f);
    setPos(0);
  };

  const recordAnswer = (origIndex: number, correct: boolean) => {
    setResults((prev) => {
      const key = `${langId}:${origIndex}`;
      if (prev[key] !== undefined) return prev;
      return { ...prev, [key]: correct };
    });
  };

  return (
    <div className="learn-overlay" role="dialog" aria-label="練習コーナー">
      <div className="learn-topbar">
        <button type="button" className="learn-back-btn" onClick={onClose}>
          ← もどる
        </button>
        <span className="learn-title">✏️ 練習</span>
      </div>

      <div className="learn-content">
        <label className="section-label lang-select-label" htmlFor="quiz-lang-select">
          言語
        </label>
        <select
          id="quiz-lang-select"
          className="lang-select"
          value={langId}
          onChange={(e) => switchLang(e.target.value)}
          aria-label="練習する言語の選択"
        >
          {QUIZ_DATA.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>

        <div className="mode-tabs learn-tabs" role="tablist" aria-label="問題の形式">
          {(
            [
              ["all", "すべて"],
              ["choice", "選択"],
              ["written", "記述"],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={filter === f ? "mode-tab active" : "mode-tab"}
              onClick={() => switchFilter(f)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="quiz-scorebar">
          <span className="quiz-score-chip">
            スコア：正解 {correctHere} / 回答 {answeredHere}（全{lang.questions.length}問）
          </span>
          {filtered.length > 0 && (
            <span className="quiz-progress">
              問題 {Math.min(pos + 1, filtered.length)} / {filtered.length}
            </span>
          )}
        </div>

        {current ? (
          <>
            <p className="quiz-type-label">{typeLabel(current.q)}</p>
            {current.q.type === "choice" ? (
              <ChoiceCard
                key={`${langId}:${current.i}`}
                q={current.q}
                onAnswer={(ok) => recordAnswer(current.i, ok)}
              />
            ) : current.q.type === "output" ? (
              <OutputCard
                key={`${langId}:${current.i}`}
                q={current.q}
                onAnswer={(ok) => recordAnswer(current.i, ok)}
              />
            ) : (
              <CodeCard
                key={`${langId}:${current.i}`}
                q={current.q}
                langId={langId}
                onAnswer={(ok) => recordAnswer(current.i, ok)}
              />
            )}

            <div className="quiz-nav">
              <button
                type="button"
                className="quiz-nav-btn"
                onClick={() => setPos((p) => Math.max(0, p - 1))}
                disabled={pos === 0}
              >
                ← 前の問題
              </button>
              <button
                type="button"
                className="quiz-nav-btn"
                onClick={() =>
                  setPos((p) => Math.min(filtered.length - 1, p + 1))
                }
                disabled={pos >= filtered.length - 1}
              >
                次の問題へ →
              </button>
            </div>
            {answeredHere === lang.questions.length && (
              <p className="quiz-finish">
                🎉 {lang.label} の問題を全部解きました！ 正解 {correctHere} /{" "}
                {lang.questions.length} 問
              </p>
            )}
          </>
        ) : (
          <p className="hint-text">この形式の問題はありません。</p>
        )}
      </div>
    </div>
  );
}
