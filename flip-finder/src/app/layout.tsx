import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
});

const jakartaDisplay = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Flip Finder — Italia | OMI, Catasto, Idealista",
  description:
    "Itaalia kinnisvara: Idealista.it / Immobiliare, OMI hinnad, Catasto, sulgemiskulud, plusvalenza ja mentori analüüs eesti keeles.",
  manifest: "/manifest.webmanifest",
  themeColor: "#4f46e5",
  appleWebApp: {
    capable: true,
    title: "Flip Finder",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="et"
      className={`${jakarta.variable} ${jakartaDisplay.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
