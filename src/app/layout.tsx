import type { Metadata } from "next";
import "./globals.css";
import "./listening-scene.css";
export const metadata: Metadata = {
  title: "声屿 Soundisle · 私人音乐空间",
  description: "探索许嵩的专辑与精选单曲，收藏和播放你的本地音乐。",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
