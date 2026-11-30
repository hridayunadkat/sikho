import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist } from "next/font/google";
import { AppProvider } from "@/components/app-provider";
import { BottomNav } from "@/components/bottom-nav";
import { PwaRegister } from "@/components/pwa-register";
import { SyncManager } from "@/components/sync-manager";
import { BadgeManager } from "@/components/badge-manager";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SIKHO — Learn Gujarati",
    template: "%s · SIKHO",
  },
  description: "Short, practical Gujarati lessons for everyday conversations.",
  applicationName: "SIKHO",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SIKHO",
  },
  formatDetection: { telephone: false },
  icons: {
    apple: "/apple-touch-icon.png",
    icon: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffaf2" },
    { media: "(prefers-color-scheme: dark)", color: "#102521" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} min-h-full antialiased`}>
        <AppProvider>
          <PwaRegister />
          <BadgeManager />
          <SyncManager />
          <div className="app-frame">{children}</div>
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
        </AppProvider>
      </body>
    </html>
  );
}
