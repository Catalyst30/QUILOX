import type { Metadata } from "next";
import { Fraunces, Inter_Tight } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/lib/wallet";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
const body = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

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
          <main className="wrap">{children}</main>
          <Footer />
        </WalletProvider>
      </body>
    </html>
  );
}
