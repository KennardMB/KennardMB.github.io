import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kennard Mahib - Product, Games, Operations",
  description:
    "Kennard Mahib Bariumanto. Product, games, and operations. Apple Developer Academy, Bali.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link
          rel="preload"
          as="image"
          href="/macos-folder-256.png"
          type="image/png"
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
