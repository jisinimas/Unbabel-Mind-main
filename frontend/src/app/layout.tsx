import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AppShellControls } from "@/components/AppShellControls";
import { GlobalEnglishAssistant } from "@/components/GlobalEnglishAssistant";
import { UnhandledEventGuard } from "@/components/UnhandledEventGuard";

export const metadata: Metadata = {
  title: "English Atlas",
  description: "Personalized CET-4/6, postgraduate English, IELTS, and TOEFL learning workspace"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (() => {
                if (window.__englishAtlasEventGuardInstalled) return;
                window.__englishAtlasEventGuardInstalled = true;
                const isEventLike = (reason) => {
                  if (reason instanceof Error && reason.message === '[object Event]') return true;
                  return reason &&
                    typeof reason === 'object' &&
                    (reason instanceof Event || Object.prototype.toString.call(reason) === '[object Event]' || String(reason) === '[object Event]' || 'type' in reason);
                };
                window.addEventListener('unhandledrejection', (event) => {
                  if (!isEventLike(event.reason)) return;
                  event.preventDefault();
                  event.stopImmediatePropagation();
                  const type = event.reason && event.reason.type ? event.reason.type : 'browser event';
                  console.warn('Suppressed non-fatal browser event rejection:', type, event.reason);
                }, true);
              })();
            `
          }}
        />
        <LanguageProvider>
          <AuthProvider>
            <UnhandledEventGuard />
            {children}
            <GlobalEnglishAssistant />
            <AppShellControls />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
