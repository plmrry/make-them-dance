import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  description:
    "Upload a photo of yourself and watch AI transform you into a dancing GIF!",
  title: "Make Them Dance",
};

export const viewport: Viewport = {
  initialScale: 1,
  maximumScale: 1,
  minimumScale: 1,
  userScalable: false,
  width: "device-width",
};

export default function RootLayout(props: LayoutProps<"/">) {
  return (
    <html className="bg-background" lang="en">
      <body
        className={`${geistMono.variable} bg-background font-mono text-foreground antialiased`}
      >
        {props.children}
        {props.admin}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
export type RootLayout = typeof RootLayout;
