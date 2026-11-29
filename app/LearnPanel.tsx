"use client";

import { useState } from "react";
import { LEARN_DATA } from "./learn/index";

type Props = {
  initialLang: string;
  onClose: () => void;
  onTryCode: (langId: string, code: string, stdin: string) => void;
};

export default function LearnPanel({ initialLang, onClose, onTryCode }: Props) {
  const [langId, setLangId] = useState(
    LEARN_DATA.some((l) => l.id === initialLang) ? initialLang : LEARN_DATA[0].id
  );
  const [tab, setTab] = useState<"tutorial" | "reference">("tutorial");

  const lang = LEARN_DATA.find((l) => l.id === langId) ?? LEARN_DATA[0];

  return (
    <div className="learn-overlay" role="dialog" aria-label="学ぶコーナー">
      <div className="learn-topbar">
        <button type="button" className="learn-back-btn" onClick={onClose}>
          ← もどる
        </button>
        <span className="learn-title">📚 学ぶ</span>
      </div>

      <div className="learn-content">
        <label className="section-label lang-select-label" htmlFor="learn-lang-select">
          言語
        </label>
        <select
          id="learn-lang-select"
          className="lang-select"
          value={langId}
          onChange={(e) => setLangId(e.target.value)}
          aria-label="学ぶ言語の選択"
        >
          {LEARN_DATA.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>

        <div className="mode-tabs learn-tabs" role="tablist" aria-label="学び方の切替">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "tutorial"}
            className={tab === "tutorial" ? "mode-tab active" : "mode-tab"}
            onClick={() => setTab("tutorial")}
          >
            チュートリアル
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "reference"}
            className={tab === "reference" ? "mode-tab active" : "mode-tab"}
            onClick={() => setTab("reference")}
          >
            教科書
          </button>
        </div>

        {tab === "tutorial" ? (
          <>
            <p className="hint-text learn-intro">
              {lang.label} を1から学ぶための短いレッスンです。気になるレッスンの
              「エディタで試す」を押すと、そのままコードを実行できます。
            </p>
            {lang.lessons.map((lesson, i) => (
              <article key={i} className="lesson-card">
                <h3>
                  <span className="lesson-num">{i + 1}</span>
                  {lesson.title}
                </h3>
                {lesson.body.map((p, j) => (
                  <p key={j} className="lesson-body">
                    {p}
                  </p>
                ))}
                <pre className="lesson-code">{lesson.code}</pre>
                {lesson.stdin !== undefined && lesson.stdin !== "" && (
                  <p className="lesson-meta">
                    入力の例：<code>{lesson.stdin}</code>（標準入力に自動で入ります）
                  </p>
                )}
                {lesson.output && (
                  <p className="lesson-meta">
                    実行すると：<code>{lesson.output}</code> と表示されます
                  </p>
                )}
                <button
                  type="button"
                  className="try-btn"
                  onClick={() => onTryCode(lang.id, lesson.code, lesson.stdin ?? "")}
                >
                  ▶ エディタで試す
                </button>
              </article>
            ))}
          </>
        ) : (
          <>
            <p className="hint-text learn-intro">
              {lang.label} の文法をまとめたチートシートです。コードを書くときの
              「あれ、どう書くんだっけ？」に使ってください。
            </p>
            {lang.reference.map((section, i) => (
              <article key={i} className="lesson-card">
                <h3>{section.heading}</h3>
                <table className="ref-table">
                  <tbody>
                    {section.rows.map((row, j) => (
                      <tr key={j}>
                        <td className="ref-syntax">{row[0]}</td>
                        <td>{row[1]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
