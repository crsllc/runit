import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "RunIt | Errand Running Platform",
  description: "A two-sided errand running platform for customers and local runners.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
