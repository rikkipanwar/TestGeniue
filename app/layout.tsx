import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TestGenie AI",
  description: "AI-powered software testing automation workflow generator"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
