import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ポケラン | PokeRun",
  description:
    "スマホで色んな言語のプログラミングが書いて実行できるアプリ。C++ / Python / JavaScript / Java / C / Ruby / Go / Rust / TypeScript 対応。",
  manifest: "/manifest.webmanifest",
  applicationName: "ポケラン",
  appleWebApp: {
    capable: true,
    title: "ポケラン",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#16a34a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
