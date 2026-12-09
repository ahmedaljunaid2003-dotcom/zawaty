import type { Metadata, Viewport } from "next";
import { Cairo, Amiri } from "next/font/google";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "ذواتي | دار الهدايا والمنتجات الفاخرة",
  description:
    "منصة ذواتي العالمية لتنسيق وطلب الهدايا الفاخرة، العطور الملكية، وصناديق الإهداء المصممة حسب الطلب.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-hidden bg-[#09090B] text-[#FAF8F5] font-sans selection:bg-[#C8A461]/30 selection:text-[#F5DFAA]">
        {children}
      </body>
    </html>
  );
}
