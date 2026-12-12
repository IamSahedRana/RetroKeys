import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Clarity } from "@/components/Clarity";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RetroKeys",
  description: "RetroKeys - Retro Audio recorder keychain",
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
    shortcut: "/icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={poppins.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- Material Symbols via <link> as required by legacy/spec */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-surface">
        <div className="mx-auto min-h-screen w-full bg-surface">
          {children}
        </div>
        <Toaster
          position="top-center"
          offset={16}
          mobileOffset={12}
          gap={8}
          visibleToasts={3}
          closeButton
          toastOptions={{
            duration: 3200,
            classNames: {
              toast: "cn-toast shadow-soft border border-outline-variant bg-surface text-on-surface",
              title: "font-label text-label-md",
              description: "font-body text-body-sm text-on-surface-secondary",
              closeButton: "bg-surface border-outline-variant text-on-surface-secondary hover:bg-panel-grey",
            },
          }}
        />
        <Clarity />
      </body>
    </html>
  );
}
