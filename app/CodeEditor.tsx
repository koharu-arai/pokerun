"use client";

import { useEffect, useRef } from "react";
import { EditorView, keymap } from "@codemirror/view";
import { Compartment, EditorState } from "@codemirror/state";
import { basicSetup } from "codemirror";
import { oneDark } from "@codemirror/theme-one-dark";
import { indentWithTab } from "@codemirror/commands";
import { StreamLanguage } from "@codemirror/language";
import { cpp } from "@codemirror/lang-cpp";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { java } from "@codemirror/lang-java";
import { rust } from "@codemirror/lang-rust";
import { go } from "@codemirror/lang-go";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { vb } from "@codemirror/legacy-modes/mode/vb";

export function languageExtension(lang: string) {
  switch (lang) {
    case "cpp":
    case "c":
      return cpp();
    case "python":
      return python();
    case "javascript":
      return javascript();
    case "typescript":
      return javascript({ typescript: true });
    case "java":
      return java();
    case "rust":
      return rust();
    case "go":
      return go();
    case "ruby":
      return StreamLanguage.define(ruby);
    case "vb":
      return StreamLanguage.define(vb);
    default:
      return cpp();
  }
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

  useEffect(() => {
    if (!hostRef.current) return;
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: lastValueRef.current,
        extensions: [
          basicSetup,
          oneDark,
          keymap.of([indentWithTab]),
          langCompRef.current.of(languageExtension(language)),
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
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 言語切替: ハイライトを差し替える
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: langCompRef.current.reconfigure(languageExtension(language)),
    });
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
