"use client";

import { useEffect, useRef, useState } from "react";

export type FormComp = {
  id: string;
  type: "button" | "label" | "textbox";
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  fontSize: number;
  actionTargetId?: string;
  actionText?: string;
};

const STORAGE_KEY = "pokerun:form:v1";
const CANVAS_H = 440;

const TYPE_LABEL: Record<FormComp["type"], string> = {
  button: "ボタン",
  label: "ラベル",
  textbox: "テキストボックス",
};

const DEFAULT_SIZES: Record<FormComp["type"], { w: number; h: number }> = {
  button: { w: 130, h: 46 },
  label: { w: 160, h: 34 },
  textbox: { w: 190, h: 42 },
};

function starterComps(): FormComp[] {
  return [
    {
      id: "c-label",
      type: "label",
      x: 24,
      y: 24,
      w: 220,
      h: 34,
      text: "ここに結果が出ます",
      fontSize: 16,
    },
    {
      id: "c-text",
      type: "textbox",
      x: 24,
      y: 76,
      w: 220,
      h: 42,
      text: "名前を入力",
      fontSize: 16,
    },
    {
      id: "c-btn",
      type: "button",
      x: 24,
      y: 136,
      w: 140,
      h: 46,
      text: "押してみる",
      fontSize: 16,
      actionTargetId: "c-label",
      actionText: "ボタンが押されました！",
    },
  ];
}

let seq = 0;
function newId(): string {
  seq += 1;
  return `c-${Date.now().toString(36)}-${seq}`;
}

export default function FormDesigner() {
  const [comps, setComps] = useState<FormComp[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [labelOverrides, setLabelOverrides] = useState<Record<string, string>>({});
  const [inputValues, setInputValues] = useState<Record<string, string>>({});
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FormComp[];
        if (Array.isArray(parsed)) setComps(parsed);
        else setComps(starterComps());
      } else {
        setComps(starterComps());
      }
    } catch {
      setComps(starterComps());
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(comps));
    } catch {
      // 保存に失敗しても編集は続けられる
    }
  }, [comps, loaded]);

  const selected = comps.find((c) => c.id === selectedId) ?? null;
  const labels = comps.filter((c) => c.type === "label");

  function addComp(type: FormComp["type"]) {
    const size = DEFAULT_SIZES[type];
    const offset = (comps.length % 6) * 18;
    const comp: FormComp = {
      id: newId(),
      type,
      x: 20 + offset,
      y: 20 + offset,
      w: size.w,
      h: size.h,
      text:
        type === "button" ? "ボタン" : type === "label" ? "ラベル" : "入力欄",
      fontSize: 16,
    };
    setComps((prev) => [...prev, comp]);
    setSelectedId(comp.id);
    setPreview(false);
  }

  function updateComp(id: string, patch: Partial<FormComp>) {
    setComps((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeComp(id: string) {
    setComps((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function onPointerDown(e: React.PointerEvent, comp: FormComp) {
    if (preview) return;
    e.preventDefault();
    setSelectedId(comp.id);
    const canvasW = canvasRef.current?.clientWidth ?? 360;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = comp.x;
    const origY = comp.y;
    const move = (ev: PointerEvent) => {
      const nx = Math.min(
        Math.max(0, origX + (ev.clientX - startX)),
        Math.max(0, canvasW - comp.w)
      );
      const ny = Math.min(
        Math.max(0, origY + (ev.clientY - startY)),
        CANVAS_H - comp.h
      );
      updateComp(comp.id, { x: Math.round(nx), y: Math.round(ny) });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function handleButtonAction(comp: FormComp) {
    if (comp.actionTargetId) {
      setLabelOverrides((prev) => ({
        ...prev,
        [comp.actionTargetId!]: comp.actionText ?? "",
      }));
    }
  }

  return (
    <div>
      <div className="form-toolbar">
        <button type="button" className="chip" onClick={() => addComp("button")}>
          ＋ ボタン
        </button>
        <button type="button" className="chip" onClick={() => addComp("label")}>
          ＋ ラベル
        </button>
        <button type="button" className="chip" onClick={() => addComp("textbox")}>
          ＋ テキストボックス
        </button>
        <button
          type="button"
          className={`chip ${preview ? "chip-active" : ""}`}
          onClick={() => setPreview((p) => !p)}
        >
          {preview ? "✎ 編集に戻る" : "▶ プレビュー"}
        </button>
        <button
          type="button"
          className="chip chip-danger"
          onClick={() => {
            setComps([]);
            setSelectedId(null);
            setLabelOverrides({});
            setInputValues({});
          }}
        >
          すべて消す
        </button>
      </div>

      <div
        ref={canvasRef}
        className={`form-canvas ${preview ? "form-canvas-preview" : ""}`}
        style={{ height: CANVAS_H }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelectedId(null);
        }}
      >
        {comps.length === 0 && (
          <p className="form-empty">
            上のボタンから部品を追加してね。
            <br />
            部品はドラッグで動かせます。
          </p>
        )}
        {comps.map((comp) => {
          const style: React.CSSProperties = {
            left: comp.x,
            top: comp.y,
            width: comp.w,
            height: comp.h,
            fontSize: comp.fontSize,
          };
          const isSelected = !preview && comp.id === selectedId;
          if (preview) {
            if (comp.type === "label") {
              return (
                <div key={comp.id} className="fc-label fc-preview" style={style}>
                  {labelOverrides[comp.id] ?? comp.text}
                </div>
              );
            }
            if (comp.type === "textbox") {
              return (
                <input
                  key={comp.id}
                  className="fc-textbox fc-preview"
                  style={style}
                  placeholder={comp.text}
                  value={inputValues[comp.id] ?? ""}
                  onChange={(e) =>
                    setInputValues((prev) => ({
                      ...prev,
                      [comp.id]: e.target.value,
                    }))
                  }
                />
              );
            }
            return (
              <button
                key={comp.id}
                type="button"
                className="fc-button fc-preview"
                style={style}
                onClick={() => handleButtonAction(comp)}
              >
                {comp.text}
              </button>
            );
          }
          return (
            <div
              key={comp.id}
              className={`fc-item fc-${comp.type} ${isSelected ? "fc-selected" : ""}`}
              style={style}
              onPointerDown={(e) => onPointerDown(e, comp)}
            >
              <span className="fc-tag">{TYPE_LABEL[comp.type]}</span>
              <span className="fc-text">{comp.text}</span>
            </div>
          );
        })}
      </div>

      {!preview && selected && (
        <div className="prop-panel">
          <h3>
            プロパティ（{TYPE_LABEL[selected.type]}）
          </h3>
          <label className="prop-row">
            <span>表示テキスト</span>
            <input
              type="text"
              value={selected.text}
              onChange={(e) => updateComp(selected.id, { text: e.target.value })}
            />
          </label>
          <div className="prop-grid">
            <label className="prop-row">
              <span>幅 (px)</span>
              <input
                type="number"
                min={40}
                max={600}
                value={selected.w}
                onChange={(e) =>
                  updateComp(selected.id, {
                    w: Math.max(40, Number(e.target.value) || 40),
                  })
                }
              />
            </label>
            <label className="prop-row">
              <span>高さ (px)</span>
              <input
                type="number"
                min={24}
                max={CANVAS_H}
                value={selected.h}
                onChange={(e) =>
                  updateComp(selected.id, {
                    h: Math.max(24, Number(e.target.value) || 24),
                  })
                }
              />
            </label>
            <label className="prop-row">
              <span>文字サイズ</span>
              <input
                type="number"
                min={10}
                max={40}
                value={selected.fontSize}
                onChange={(e) =>
                  updateComp(selected.id, {
                    fontSize: Math.min(40, Math.max(10, Number(e.target.value) || 16)),
                  })
                }
              />
            </label>
          </div>
          {selected.type === "button" && (
            <fieldset className="prop-action">
              <legend>ボタンを押したときの動作</legend>
              <label className="prop-row">
                <span>対象のラベル</span>
                <select
                  value={selected.actionTargetId ?? ""}
                  onChange={(e) =>
                    updateComp(selected.id, {
                      actionTargetId: e.target.value || undefined,
                    })
                  }
                >
                  <option value="">（動作なし）</option>
                  {labels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.text || "ラベル"}（{l.id.slice(-4)}）
                    </option>
                  ))}
                </select>
              </label>
              {selected.actionTargetId && (
                <label className="prop-row">
                  <span>表示する文字</span>
                  <input
                    type="text"
                    value={selected.actionText ?? ""}
                    placeholder="例：こんにちは！"
                    onChange={(e) =>
                      updateComp(selected.id, { actionText: e.target.value })
                    }
                  />
                </label>
              )}
            </fieldset>
          )}
          <button
            type="button"
            className="delete-btn"
            onClick={() => removeComp(selected.id)}
          >
            この部品を削除
          </button>
        </div>
      )}
      {!preview && !selected && comps.length > 0 && (
        <p className="hint-text">
          部品をタップすると、テキストや大きさを編集できます。
        </p>
      )}
    </div>
  );
}
