import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import LockGate from "./components/LockGate";
import NetworkHud from "./components/NetworkHud";

export const metadata: Metadata = {
  title: "Q TEAM SEVEN",
  description: "Premium Cyberpunk Ledger and Reconciliation Dashboard — online and offline.",
  manifest: "/manifest.json",
  themeColor: "#ff003c",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Q TEAM SEVEN",
  },
  viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/logo.png" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <meta name="theme-color" content="#ff003c" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Q TEAM SEVEN" />
      </head>
      <body className="antialiased">
        <LockGate>
          {children}
        </LockGate>
        <NetworkHud />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function(registration) {
                    console.log('[SW] ready · scope:', registration.scope);
                    registration.addEventListener('updatefound', function() {
                      var w = registration.installing;
                      if (w) w.addEventListener('statechange', function() {
                        if (w.state === 'installed' && navigator.serviceWorker.controller) {
                          console.log('[SW] new version waiting');
                        }
                      });
                    });
                    setInterval(function() { registration.update(); }, 60 * 60 * 1000);
                  }).catch(function(err) { console.warn('[SW] register failed', err); });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
