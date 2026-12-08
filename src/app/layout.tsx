import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MYSOS | Smart Emergency QR — Your Car. Your Safety. One Smart QR.",
  description:
    "MYSOS privacy-first emergency QR card platform for vehicle owners. Download PNG/PDF, print yourself, and connect emergency responders with family in seconds.",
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
