import type { Metadata } from "next";
import { Bodoni_Moda, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/lib/wallet";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WindowBanner from "@/components/WindowBanner";

const display = Bodoni_Moda({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Quilox: sealed-bid auctions for real-world assets",
  description:
    "Private sealed-bid auctions, fundraising and encrypted document sharing for paintings, classic cars, jewelry and watches, protected by post-quantum cryptography on QoreChain.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <WalletProvider>
          <Header />
          <main className="wrap">
            <WindowBanner />
            {children}
          </main>
          <Footer />
        </WalletProvider>
      </body>
    </html>
  );
}
