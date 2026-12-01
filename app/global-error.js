"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="ja">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F6F4EF",
          color: "#17233B",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ textAlign: "center", padding: 24 }}>
          <p style={{ fontSize: 16, fontWeight: 700 }}>エラーが起きたよ</p>
          <p style={{ fontSize: 13, color: "#6E7787" }}>時間をおいて、もう一度試してね。</p>
          <button
            onClick={() => reset()}
            style={{
              marginTop: 12,
              height: 44,
              padding: "0 24px",
              borderRadius: 999,
              border: "none",
              background: "#16294D",
              color: "#fff",
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            再試行
          </button>
        </div>
      </body>
    </html>
  );
}
