import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Oswald } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import HeaderLogo from "@/components/layout/HeaderLogo";


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  variable: "--font-oswald",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "UnTelevised Live - Community Streaming Platform",
    template: "%s | UnTelevised Live",
  },
  description:
    "A modern live streaming platform for the UnTelevised Media community. Watch multiple streams, chat in real-time, and engage with creators.",
  keywords: [
    "live streaming",
    "community",
    "video",
    "chat",
    "real-time",
    "creators",
  ],
  authors: [{ name: "UnTelevised Media" }],
  creator: "UnTelevised Media",
  publisher: "UnTelevised Media",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
  },
  metadataBase: new URL("https://untelevised.live"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://untelevised.live",
    siteName: "UnTelevised Live",
    title: "UnTelevised Live - Community Streaming Platform",
    description:
      "A modern live streaming platform for the UnTelevised Media community.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "UnTelevised Live",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "UnTelevised Live - Community Streaming Platform",
    description:
      "A modern live streaming platform for the UnTelevised Media community.",
    images: ["/og-image.png"],
    creator: "@untelevised",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "your-google-verification-code",
  },
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable} ${oswald.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-black text-white font-sans antialiased">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Header logoSlot={<HeaderLogo />} />
            <main className="flex-1 flex flex-col">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
