import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// コード実行は無料・キー不要の Judge0 CE 公開インスタンスを使う。
// （Piston 公開APIは 2026-02-15 からホワイトリスト制になり利用不可のため）
const JUDGE0 = "https://ce.judge0.com";

// UI側の言語ID → Judge0 の言語名パターン（前方一致で探し、最も新しい版を選ぶ）
const LANG_PATTERNS: Record<string, RegExp> = {
  cpp: /^C\+\+ \(GCC /,
  c: /^C \(GCC /,
  python: /^Python \(3\./,
  java: /^Java \(JDK /,
  javascript: /^JavaScript \(Node\.js /,
  typescript: /^TypeScript \(/,
  ruby: /^Ruby \(/,
  go: /^Go \(/,
  rust: /^Rust \(/,
  vb: /^Visual Basic\.Net/,
};

type Judge0Language = { id: number; name: string };

let langCache: { at: number; map: Record<string, number> } | null = null;

function versionKey(name: string): number[] {
  const m = name.match(/(\d+(?:\.\d+)*)\)?\s*$/);
  if (!m) return [0];
  return m[1].split(".").map((n) => parseInt(n, 10) || 0);
}

function compareVersion(a: string, b: string): number {
  const ka = versionKey(a);
  const kb = versionKey(b);
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const d = (ka[i] || 0) - (kb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

async function resolveLanguageIds(): Promise<Record<string, number>> {
  if (langCache && Date.now() - langCache.at < 60 * 60 * 1000) {
    return langCache.map;
  }
  const res = await fetch(`${JUDGE0}/languages`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`languages fetch failed: ${res.status}`);
  const langs = (await res.json()) as Judge0Language[];
  const map: Record<string, number> = {};
  for (const [uiId, pattern] of Object.entries(LANG_PATTERNS)) {
    const candidates = langs
      .filter((l) => pattern.test(l.name))
      .sort((a, b) => compareVersion(b.name, a.name));
    if (candidates.length > 0) map[uiId] = candidates[0].id;
  }
  langCache = { at: Date.now(), map };
  return map;
}

function b64encode(text: string): string {
  return Buffer.from(text, "utf8").toString("base64");
}

function b64decode(value: string | null | undefined): string {
  if (!value) return "";
  return Buffer.from(value, "base64").toString("utf8");
}

export async function POST(req: NextRequest) {
  let body: { language?: string; code?: string; stdin?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "リクエストが不正です" }, { status: 400 });
  }

  const uiLang = body.language ?? "";
  if (!LANG_PATTERNS[uiLang]) {
    return NextResponse.json({ error: "対応していない言語です" }, { status: 400 });
  }
  const code = body.code ?? "";
  if (code.trim().length === 0) {
    return NextResponse.json({ error: "コードが空です" }, { status: 400 });
  }
  if (code.length > 50000) {
    return NextResponse.json({ error: "コードが長すぎます" }, { status: 400 });
  }

  let languageId: number | undefined;
  try {
    const map = await resolveLanguageIds();
    languageId = map[uiLang];
  } catch {
    return NextResponse.json(
      { error: "実行環境の取得に失敗しました。少し待って再試行してください" },
      { status: 502 }
    );
  }
  if (!languageId) {
    return NextResponse.json(
      { error: "その言語の実行環境が見つかりませんでした" },
      { status: 502 }
    );
  }

  let res: Response;
  try {
    res = await fetch(`${JUDGE0}/submissions?base64_encoded=true&wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_code: b64encode(code),
        language_id: languageId,
        stdin: b64encode(body.stdin ?? ""),
        cpu_time_limit: 10,
        memory_limit: 256000,
      }),
      signal: AbortSignal.timeout(50000),
    });
  } catch {
    return NextResponse.json(
      { error: "実行サーバーへの接続がタイムアウトしました。再試行してください" },
      { status: 502 }
    );
  }

  if (res.status === 429) {
    return NextResponse.json(
      { error: "実行が混み合っています。数秒待って再試行してください" },
      { status: 429 }
    );
  }
  if (!res.ok) {
    return NextResponse.json(
      { error: `実行サーバーでエラーが発生しました (${res.status})` },
      { status: 502 }
    );
  }

  const data = await res.json();
  const statusId: number = data.status?.id ?? 0;
  const isCompileError = statusId === 6;
  return NextResponse.json({
    stdout: b64decode(data.stdout),
    stderr: b64decode(data.stderr),
    // コンパイル成功時のバナー等はノイズになるため、エラー時だけ返す
    compileOutput: isCompileError ? b64decode(data.compile_output) : "",
    message: b64decode(data.message),
    statusId,
    status: data.status?.description ?? "",
    time: data.time ?? null,
  });
}
