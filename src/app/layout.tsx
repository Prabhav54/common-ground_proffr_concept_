import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_ENV === "production" ? "https://getcommonground.vercel.app" : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
  title: { default: "Common Ground: cold emails to startup founders", template: "%s · Common Ground" },
  description: "Find Indian startup founders you share something real with (a college, an employer, the work they are hiring for) and write them a short email that says so.",
  applicationName: "Common Ground",
  openGraph: {
    title: "Common Ground",
    description: "Cold emails to Indian startup founders, with a reason to reply. Founders of recently funded Indian startups, ranked by what you share with them.",
    type: "website",
    siteName: "Common Ground",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
