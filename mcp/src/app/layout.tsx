import "./globals.css";
import { LISTING } from "@/lib/listing";

export const metadata = {
  title: LISTING.title,
  description: LISTING.short,
  icons: { icon: "/brand/xx-circle.gif" },
  openGraph: { title: LISTING.title, description: LISTING.short, images: [LISTING.icon] },
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
