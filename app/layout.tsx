import type { Metadata } from "next";
import "./globals.css";
import { themeInitScript } from "./theme-script";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://psy-er-assessment.exact-cloud-8851.chatgpt.site";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const imageUrl = `${siteUrl}/og-v5.png`;
const title = "JNUH PSY | 환자평가도구";
const description =
  "정신건강의학과 환자의 병력, 정신상태검사, 위험도, 평가척도와 감별진단을 구조화하여 기록하는 임상 보조 도구";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  icons: {
    icon: `${basePath}/favicon.svg`,
    shortcut: `${basePath}/favicon.svg`,
  },
  openGraph: {
    title,
    description,
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: imageUrl,
        width: 1200,
        height: 630,
        alt: "JNUH PSY 환자평가도구 · 정신건강의학과",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [imageUrl],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
