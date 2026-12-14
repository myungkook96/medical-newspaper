import type { Metadata } from "next";
import Link from "next/link";
import AuthNav from "@/components/AuthNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "의료 신문 편집국",
  description: "의료 정보·데이터·신의료기술을 매일 발행하는 일인 인터넷 의료 신문",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const today = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  return (
    <html lang="ko">
      <body>
        <header className="masthead">
          <p className="masthead-date">{today}</p>
          <h1 className="masthead-title">
            <Link href="/">의료 신문</Link>
          </h1>
          <p className="masthead-tagline">의료 정보 · 데이터 · 신의료기술을 매일 전합니다</p>
          <nav className="main-nav" aria-label="주요 메뉴">
            <Link href="/">오늘의 지면</Link>
            <Link href="/candidates">취재 후보</Link>
            <Link href="/editorial">편집국</Link>
            <AuthNav />
          </nav>
        </header>
        <main className="container">{children}</main>
        <footer className="footer">
          <p>
            본 신문의 기사는 정보 제공을 목적으로 하며, 진단·치료를 대신하지
            않습니다. 건강 관련 결정은 의료 전문가와 상담하세요.
          </p>
        </footer>
      </body>
    </html>
  );
}
