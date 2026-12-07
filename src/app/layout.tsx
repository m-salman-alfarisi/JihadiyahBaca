import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "JihadiyahBaca — Perpustakaan MIS & SMP Jihadiyah Palembang",
  description:
    "Sistem informasi peminjaman buku fisik perpustakaan MIS & SMP Jihadiyah Palembang dengan menu tambahan bacaan digital resmi SIBI Kemendikdasmen.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('jb_theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${plusJakarta.variable} ${fraunces.variable} min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  );
}
