import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { getDataSet } from "@/lib/data";
import { isOverdue } from "@/lib/stats";

const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Dashboard Training Harper Malioboro Yogyakarta",
  description: "Rencana & monitoring training tahunan per departemen — Harper Malioboro Yogyakarta 2026.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let reminderCount = 0;
  try {
    const { data } = await getDataSet();
    reminderCount = data.filter((r) => isOverdue(r)).length;
  } catch {
    reminderCount = 0;
  }

  return (
    <html lang="id" className={`${inter.variable} h-full`}>
      <body>
        <div className="app">
          <Sidebar reminderCount={reminderCount} />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
