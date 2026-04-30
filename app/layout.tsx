import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/lib/toast";
import { Nav } from "@/components/Nav";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ledger — Personal Expense Tracker",
  description:
    "Track your daily spending, visualize trends, and stay on top of your budget.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen font-sans antialiased">
        <ToastProvider>
          <div className="flex min-h-screen flex-col">
            <Nav />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-slate-200 bg-white/60 py-6 text-center text-xs text-slate-500">
              Built with Next.js · Data stays in your browser
            </footer>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
