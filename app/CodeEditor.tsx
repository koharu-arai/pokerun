"use client";

import { useEffect, useRef } from "react";
import { EditorView, keymap } from "@codemirror/view";
import { Compartment, EditorState } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { basicSetup } from "codemirror";
import { oneDark } from "@codemirror/theme-one-dark";
import { indentWithTab } from "@codemirror/commands";
import { StreamLanguage } from "@codemirror/language";

// 言語パックは初期バンドルから外し、選択された言語だけを動的に読み込む（速度改善）
const extensionCache = new Map<string, Extension>();

export async function loadLanguageExtension(lang: string): Promise<Extension> {
  const hit = extensionCache.get(lang);
  if (hit) return hit;
  let ext: Extension;
  switch (lang) {
    case "cpp":
    case "c": {
      const m = await import("@codemirror/lang-cpp");
      ext = m.cpp();
      break;
    }
    case "python": {
      const m = await import("@codemirror/lang-python");
      ext = m.python();
      break;
    }
    case "javascript": {
      const m = await import("@codemirror/lang-javascript");
      ext = m.javascript();
      break;
    }
    case "typescript": {
      const m = await import("@codemirror/lang-javascript");
      ext = m.javascript({ typescript: true });
      break;
    }
    case "java": {
      const m = await import("@codemirror/lang-java");
      ext = m.java();
      break;
    }
    case "rust": {
      const m = await import("@codemirror/lang-rust");
      ext = m.rust();
      break;
    }
    case "go": {
      const m = await import("@codemirror/lang-go");
      ext = m.go();
      break;
    }
    case "ruby": {
      const m = await import("@codemirror/legacy-modes/mode/ruby");
      ext = StreamLanguage.define(m.ruby);
      break;
    }
    case "vb": {
      const m = await import("@codemirror/legacy-modes/mode/vb");
      ext = StreamLanguage.define(m.vb);
      break;
    }
    default: {
      const m = await import("@codemirror/lang-cpp");
      ext = m.cpp();
    }
  }
  extensionCache.set(lang, ext);
  return ext;
}

type Props = {
  value: string;
  language: string;
  onChange: (value: string) => void;
};

export default function CodeEditor({ value, language, onChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langCompRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastValueRef = useRef(value);
  const languageRef = useRef(language);
  languageRef.current = language;

  useEffect(() => {
    if (!hostRef.current) return;
    const initialLang = languageRef.current;
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: lastValueRef.current,
        extensions: [
          basicSetup,
          oneDark,
          keymap.of([indentWithTab]),
          langCompRef.current.of(extensionCache.get(initialLang) ?? []),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) {
              const v = u.state.doc.toString();
              lastValueRef.current = v;
              onChangeRef.current(v);
            }
          }),
          EditorView.theme({
            "&": { fontSize: "16px", height: "340px" },
            ".cm-scroller": {
              overflow: "auto",
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
            },
            ".cm-content": { padding: "10px 0" },
          }),
        ],
      }),
    });
    viewRef.current = view;
    // 初期言語のパックを読み込み次第ハイライトを適用する
    loadLanguageExtension(initialLang).then((ext) => {
      if (viewRef.current === view && languageRef.current === initialLang) {
        view.dispatch({
          effects: langCompRef.current.reconfigure(ext),
        });
      }
    });
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 言語切替: パックを読み込んでからハイライトを差し替える
  useEffect(() => {
    let alive = true;
    loadLanguageExtension(language).then((ext) => {
      if (alive && viewRef.current) {
        viewRef.current.dispatch({
          effects: langCompRef.current.reconfigure(ext),
        });
      }
    });
    return () => {
      alive = false;
    };
  }, [language]);

  // 言語切替などで外部からコードが差し替わった場合に反映する
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (value !== lastValueRef.current && value !== view.state.doc.toString()) {
      lastValueRef.current = value;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
      });
    }
  }, [value]);

  return <div ref={hostRef} className="editor-host" />;
}
