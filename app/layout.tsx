import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/lora/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Megha & Kishan · Wedding invitation",
  description: "31 January 2027 · Jatni, Odisha",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  themeColor: "#f8f4eb",
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
