"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import FormDesigner from "./FormDesigner";
import ExportFileButton from "./ExportFileButton";
import { LANG_DEFAULT_FILES } from "./export-file";

const CodeEditor = dynamic(() => import("./CodeEditor"), {
  ssr: false,
  loading: () => <div className="editor-loading">エディタを読み込み中…</div>,
});

const LearnPanel = dynamic(() => import("./LearnPanel"), { ssr: false });

const SavedPanel = dynamic(() => import("./SavedPanel"), { ssr: false });

type LangDef = {
  id: string;
  label: string;
  sample: string;
  defaultStdin: string;
};

const LANGS: LangDef[] = [
  {
    id: "cpp",
    label: "C++",
    sample: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    cout << a + b << endl;
    return 0;
}
`,
    defaultStdin: "3 5",
  },
  {
    id: "python",
    label: "Python",
    sample: `a, b = map(int, input().split())
print(a + b)
`,
    defaultStdin: "3 5",
  },
  {
    id: "javascript",
    label: "JavaScript",
    sample: `const fs = require("fs");
const [a, b] = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
console.log(a + b);
`,
    defaultStdin: "3 5",
  },
  {
    id: "typescript",
    label: "TypeScript",
    sample: `function greet(name: string): string {
  return "Hello, " + name + "!";
}

let total: number = 0;
for (let i = 1; i <= 10; i++) {
  total += i;
}
console.log(greet("World"));
console.log("1から10の合計は " + total + " です");
`,
    defaultStdin: "",
  },
  {
    id: "java",
    label: "Java",
    sample: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int a = sc.nextInt();
        int b = sc.nextInt();
        System.out.println(a + b);
    }
}
`,
    defaultStdin: "3 5",
  },
  {
    id: "c",
    label: "C",
    sample: `#include <stdio.h>

int main(void) {
    int a, b;
    scanf("%d %d", &a, &b);
    printf("%d\\n", a + b);
    return 0;
}
`,
    defaultStdin: "3 5",
  },
  {
    id: "ruby",
    label: "Ruby",
    sample: `a, b = gets.split.map(&:to_i)
puts a + b
`,
    defaultStdin: "3 5",
  },
  {
    id: "go",
    label: "Go",
    sample: `package main

import "fmt"

func main() {
    var a, b int
    fmt.Scan(&a, &b)
    fmt.Println(a + b)
}
`,
    defaultStdin: "3 5",
  },
  {
    id: "rust",
    label: "Rust",
    sample: `use std::io::Read;

fn main() {
    let mut s = String::new();
    std::io::stdin().read_to_string(&mut s).unwrap();
    let nums: Vec<i32> = s
        .split_whitespace()
        .map(|x| x.parse().unwrap())
        .collect();
    println!("{}", nums[0] + nums[1]);
}
`,
    defaultStdin: "3 5",
  },
  {
    id: "vb",
    label: "Visual Basic",
    sample: `Module Program
    Sub Main()
        Dim line As String = Console.ReadLine()
        Dim parts() As String = line.Split(" "c)
        Dim a As Integer = Integer.Parse(parts(0))
        Dim b As Integer = Integer.Parse(parts(1))
        Console.WriteLine(a + b)
    End Sub
End Module
`,
    defaultStdin: "3 5",
  },
];

type RunResult = {
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string;
  statusId: number;
  status: string;
  time: string | null;
};

const LS = {
  lang: "pokerun:lang",
  mode: "pokerun:mode",
  code: (id: string) => `pokerun:code:${id}`,
  stdin: (id: string) => `pokerun:stdin:${id}`,
};

export default function Home() {
  const [mode, setMode] = useState<"code" | "form">("code");
  const [langId, setLangId] = useState("cpp");
  const [code, setCode] = useState(LANGS[0].sample);
  const [stdin, setStdin] = useState(LANGS[0].defaultStdin);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [learnOpen, setLearnOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const hydratedRef = useRef(false);

  // 端末に保存された状態を復元する
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem(LS.mode);
      if (savedMode === "form" || savedMode === "code") setMode(savedMode);
      const savedLang = localStorage.getItem(LS.lang);
      const lang = LANGS.find((l) => l.id === savedLang) ?? LANGS[0];
      setLangId(lang.id);
      setCode(localStorage.getItem(LS.code(lang.id)) ?? lang.sample);
      setStdin(localStorage.getItem(LS.stdin(lang.id)) ?? lang.defaultStdin);
    } catch {
      // localStorage が使えない環境では初期値のまま
    }
    hydratedRef.current = true;
  }, []);

  const handleCodeChange = useCallback(
    (value: string) => {
      setCode(value);
      try {
        localStorage.setItem(LS.code(langId), value);
      } catch {}
    },
    [langId]
  );

  const handleStdinChange = (value: string) => {
    setStdin(value);
    try {
      localStorage.setItem(LS.stdin(langId), value);
    } catch {}
  };

  const switchLang = (id: string) => {
    const lang = LANGS.find((l) => l.id === id);
    if (!lang) return;
    setLangId(id);
    setResult(null);
    setError(null);
    try {
      localStorage.setItem(LS.lang, id);
      setCode(localStorage.getItem(LS.code(id)) ?? lang.sample);
      setStdin(localStorage.getItem(LS.stdin(id)) ?? lang.defaultStdin);
    } catch {
      setCode(lang.sample);
      setStdin(lang.defaultStdin);
    }
  };

  const switchMode = (m: "code" | "form") => {
    setMode(m);
    try {
      localStorage.setItem(LS.mode, m);
    } catch {}
  };

  // 指定した言語・コード・標準入力をエディタに読み込む（学ぶ／保存ページ共通）
  const loadIntoEditor = (
    targetLangId: string,
    newCode: string,
    newStdin: string
  ) => {
    const lang = LANGS.find((l) => l.id === targetLangId);
    if (!lang) return;
    setMode("code");
    setLangId(lang.id);
    setCode(newCode);
    setStdin(newStdin);
    setResult(null);
    setError(null);
    try {
      localStorage.setItem(LS.mode, "code");
      localStorage.setItem(LS.lang, lang.id);
      localStorage.setItem(LS.code(lang.id), newCode);
      localStorage.setItem(LS.stdin(lang.id), newStdin);
    } catch {}
    setLearnOpen(false);
    setSavedOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0 });
    }
  };

  // 「学ぶ」コーナーのレッスンをエディタに読み込む
  const tryLesson = (targetLangId: string, lessonCode: string, lessonStdin: string) =>
    loadIntoEditor(targetLangId, lessonCode, lessonStdin);

  const resetSample = () => {
    const lang = LANGS.find((l) => l.id === langId) ?? LANGS[0];
    handleCodeChange(lang.sample);
    handleStdinChange(lang.defaultStdin);
    setResult(null);
    setError(null);
  };

  const run = async () => {
    if (running) return;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: langId, code, stdin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "実行に失敗しました");
        setResult(null);
      } else {
        setResult(data as RunResult);
      }
    } catch {
      setError("通信に失敗しました。ネットワークを確認してください");
      setResult(null);
    } finally {
      setRunning(false);
    }
  };

  const statusBadge = result
    ? result.statusId === 3
      ? { text: `正常終了${result.time ? `（${result.time}秒）` : ""}`, cls: "badge-ok" }
      : result.statusId === 6
        ? { text: "コンパイルエラー", cls: "badge-err" }
        : { text: result.status || "エラー", cls: "badge-err" }
    : null;

  return (
    <main className="container">
      <header className="app-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="ポケランのアイコン" className="app-icon" />
        <h1>ポケラン</h1>
        <div className="header-actions">
          <button
            type="button"
            className="learn-open-btn"
            onClick={() => setSavedOpen(true)}
          >
            💾 保存
          </button>
          <button
            type="button"
            className="learn-open-btn"
            onClick={() => setLearnOpen(true)}
          >
            📚 学ぶ
          </button>
        </div>
      </header>

      {learnOpen && (
        <LearnPanel
          initialLang={langId}
          onClose={() => setLearnOpen(false)}
          onTryCode={tryLesson}
        />
      )}

      {savedOpen && (
        <SavedPanel
          current={{
            langId,
            langLabel:
              LANGS.find((l) => l.id === langId)?.label ?? langId,
            code,
            stdin,
          }}
          langLabel={(id) => LANGS.find((l) => l.id === id)?.label ?? id}
          onClose={() => setSavedOpen(false)}
          onLoad={(item) => loadIntoEditor(item.langId, item.code, item.stdin)}
        />
      )}

      <div className="mode-tabs" role="tablist" aria-label="モード切替">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "code"}
          className={mode === "code" ? "mode-tab active" : "mode-tab"}
          onClick={() => switchMode("code")}
        >
          ⌨️ コード
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "form"}
          className={mode === "form" ? "mode-tab active" : "mode-tab"}
          onClick={() => switchMode("form")}
        >
          🪟 フォーム
        </button>
      </div>

      {mode === "form" ? (
        <FormDesigner />
      ) : (
        <>
          <label className="section-label lang-select-label" htmlFor="lang-select">
            言語
          </label>
          <select
            id="lang-select"
            className="lang-select"
            value={langId}
            onChange={(e) => switchLang(e.target.value)}
            aria-label="言語選択"
          >
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>

          <CodeEditor value={code} language={langId} onChange={handleCodeChange} />

          <div className="editor-actions">
            <button type="button" className="small-btn" onClick={resetSample}>
              サンプルに戻す
            </button>
          </div>

          <label className="section-label" htmlFor="stdin-box">
            標準入力（stdin）
          </label>
          <textarea
            id="stdin-box"
            className="console-input"
            value={stdin}
            onChange={(e) => handleStdinChange(e.target.value)}
            placeholder="プログラムへの入力をここに書く（例: 3 5）"
            rows={2}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />

          <button
            type="button"
            className="run-btn"
            onClick={run}
            disabled={running}
          >
            {running ? (
              <>
                <span className="spinner" aria-hidden /> 実行中…
              </>
            ) : (
              "▶ 実行する"
            )}
          </button>

          <ExportFileButton
            code={code}
            langId={langId}
            defaultFileName={LANG_DEFAULT_FILES[langId] ?? "main.txt"}
          />

          <div className="console" aria-live="polite">
            <div className="console-header">
              <span className="console-dots" aria-hidden>
                <i /> <i /> <i />
              </span>
              <span className="console-title">コンソール</span>
              {statusBadge && (
                <span className={`badge ${statusBadge.cls}`}>{statusBadge.text}</span>
              )}
            </div>
            <div className="console-body">
              {error && <pre className="console-err">{error}</pre>}
              {!error && !result && (
                <p className="console-placeholder">
                  「実行する」を押すと、ここに結果が表示されます。
                </p>
              )}
              {result && (
                <>
                  {result.compileOutput && (
                    <>
                      <p className="console-label console-label-err">
                        コンパイルエラー
                      </p>
                      <pre className="console-err">{result.compileOutput}</pre>
                    </>
                  )}
                  {result.stdout && (
                    <>
                      <p className="console-label">標準出力</p>
                      <pre className="console-out">{result.stdout}</pre>
                    </>
                  )}
                  {result.stderr && (
                    <>
                      <p className="console-label console-label-err">標準エラー</p>
                      <pre className="console-err">{result.stderr}</pre>
                    </>
                  )}
                  {result.message && (
                    <pre className="console-err">{result.message}</pre>
                  )}
                  {!result.compileOutput &&
                    !result.stdout &&
                    !result.stderr &&
                    !result.message && (
                      <p className="console-placeholder">（出力なし）</p>
                    )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      <footer className="app-footer">
        <p>
          コードとフォームは、この端末に自動保存されます。
          <br />
          ホーム画面に追加するとアプリのように使えます。
        </p>
      </footer>
    </main>
  );
}
