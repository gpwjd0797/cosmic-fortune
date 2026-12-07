import type { Metadata } from "next";
import "./cosmic.css";

export const metadata: Metadata = {
  title: "COSMIC FORTUNE | AI 통합 운세",
  description: "자미두수, 사주명리학, 서양 점성술을 바탕으로 한 AI 통합 운세 서비스 COSMIC FORTUNE의 시작 화면입니다.",
  applicationName: "COSMIC FORTUNE",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
