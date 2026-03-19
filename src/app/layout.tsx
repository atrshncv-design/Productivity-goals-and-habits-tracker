import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#9C27B0" },
    { media: "(prefers-color-scheme: dark)", color: "#1A1A1A" },
  ],
};

export const metadata: Metadata = {
  title: "Tracker Pro - Приложение для продуктивности",
  description: "Управление привычками, целями и задачами в одном месте. Современное приложение для продуктивности с напоминаниями.",
  keywords: ["Tracker Pro", "Productivity", "Habits", "Goals", "Tasks", "Привычки", "Цели", "Задачи", "Продуктивность"],
  authors: [{ name: "Tracker Pro Team" }],
  
  // PWA
  manifest: "/manifest.json",
  
  // Icons
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  
  // Apple specific
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tracker Pro",
  },
  
  // Open Graph
  openGraph: {
    title: "Tracker Pro - Приложение для продуктивности",
    description: "Управление привычками, целями и задачами с напоминаниями",
    type: "website",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "Tracker Pro",
      },
    ],
  },
  
  // Twitter
  twitter: {
    card: "summary_large_image",
    title: "Tracker Pro",
    description: "Управление привычками, целями и задачами",
    images: ["/icon-512.png"],
  },
  
  // Other
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        {/* Apple Touch Icon */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        
        {/* iOS Meta Tags */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Tracker Pro" />
        
        {/* Startup Images for iOS */}
        <link rel="apple-touch-startup-image" href="/icon-512.png" />
        
        {/* Theme Color */}
        <meta name="theme-color" content="#9C27B0" />
        <meta name="msapplication-TileColor" content="#9C27B0" />
        
        {/* Mask Icon for Safari */}
        <link rel="mask-icon" href="/icon-512.png" color="#9C27B0" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
