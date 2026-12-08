import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Emergency QR | Your Car. Your Safety. One Smart QR.",
  description:
    "Privacy-first emergency QR sticker platform for car owners. Instant public emergency profile with vehicle info and prioritized family contact buttons.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
