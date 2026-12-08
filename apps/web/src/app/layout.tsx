import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces, Lora } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: "600",
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: "600",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EveryEvent: church events, organised",
    template: "%s | EveryEvent",
  },
  description:
    "Registration, payment, QR tickets, check-in and attendance reports for church events. Free to start.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7fafa",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${fraunces.variable} ${lora.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
