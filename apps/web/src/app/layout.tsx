import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/theme/theme-provider";
import { THEME_BOOTSTRAP } from "@/theme/theme-script";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "Recurr",
  description: "Track your subscriptions, locally and privately.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
