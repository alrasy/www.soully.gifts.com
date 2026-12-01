import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "soully — ورد وهدايا من القلب",
  description: "متجر الورد والهدايا ومرفقاتها بطابع الريف الأوروبي، في الكويت.",
  icons: {
    icon: "/assets/flower-mark.svg",
    shortcut: "/assets/flower-mark.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
