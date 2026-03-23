// =============================================================================
// PREDICT0 TWIN v3 — Root Layout
// Phase 2: Dashboard
// =============================================================================

import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PREDICT0 TWIN v3 — Autonomous Prediction Market Bot",
  description:
    "Twin Turbine Engine with Zer0 Advisor EdgeScore intelligence. Paper-trading simulation for Polymarket + Kalshi.",
  icons: { icon: "/favicon.ico", apple: "/icons/icon-192.png" },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PREDICT0",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0a0a0f",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-predict-bg text-slate-200 antialiased min-h-screen">
        {children}
        {/* Register service worker for PWA + push notifications */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js').then(function(reg) {
                  console.log('[PREDICT0] Service worker registered:', reg.scope);
                }).catch(function(err) {
                  console.warn('[PREDICT0] SW registration failed:', err);
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
