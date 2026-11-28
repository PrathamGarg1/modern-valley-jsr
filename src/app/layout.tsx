import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "House No. 78 PG — Modern Valley, Khanpur (Near CU)",
  description:
    "Newly built PG residence for Boys & Girls at House No. 78, Modern Valley, Khanpur, near Chandigarh University. Live floor-wise room availability, fixed rent ₹9,000–₹10,000/mo, and direct owner contact.",
};

export const viewport: Viewport = {
  themeColor: "#0F1E36",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F5F3EE] text-[#0F1E36] selection:bg-[#0F1E36] selection:text-white">
        {children}
      </body>
    </html>
  );
}
