import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROB RUN Calculator",
  description:
    "Calculate ROB RUN dirty cash unlock chains, district & jail requirements, and selling prices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-red-500/30 selection:text-red-100">
        {children}
      </body>
    </html>
  );
}
