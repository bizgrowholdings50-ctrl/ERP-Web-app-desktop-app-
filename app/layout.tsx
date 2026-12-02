import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BizGrow Holdings | Operations",
  description: "Security consultancy operations, compliance, people and finance workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
