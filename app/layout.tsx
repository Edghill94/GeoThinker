import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ToastRoot } from "@/components/ui/toast";
import { Navbar } from "@/components/navbar";
import { ThemeInit } from "@/components/theme-init";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "GeoThinker — Guess the City",
  description: "A fast, casual geography game. Look at a place, pick the city, climb the leaderboard.",
  openGraph: {
    title: "GeoThinker — Guess the City",
    description: "A fast, casual geography game. Look at a place, pick the city, climb the leaderboard.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeInit />
      </head>
      <body className={`${inter.variable} min-h-screen font-sans`}>
        <ToastRoot>
          <Navbar />
          <main>{children}</main>
          <footer className="border-t py-6 text-center text-xs text-muted-foreground">
            <div className="container">
              Image attribution: Mapillary contributors and Unsplash photographers.
              Placeholder images via picsum.photos.
            </div>
          </footer>
        </ToastRoot>
      </body>
    </html>
  );
}
