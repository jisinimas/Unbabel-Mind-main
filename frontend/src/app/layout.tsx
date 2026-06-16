import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AppShellControls } from "@/components/AppShellControls";
import { GlobalEnglishAssistant } from "@/components/GlobalEnglishAssistant";
import { UnhandledEventGuard } from "@/components/UnhandledEventGuard";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"]
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"]
});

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
      <body className={`${geist.variable} ${geistMono.variable} antialiased`}>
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
