import type { Metadata, Viewport } from "next";
import "@fontsource/pinyon-script/latin-400.css";
import "@fontsource-variable/cormorant-garamond/index.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource/kalam/latin-400.css";
import "@fontsource/kalam/latin-700.css";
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
