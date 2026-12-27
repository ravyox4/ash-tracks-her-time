import type { Metadata } from "next";
import { League_Spartan, Londrina_Solid, Urbanist } from "next/font/google";
import { Shell } from "@/components/shell";
import "./globals.css";

const urbanist = Urbanist({ variable: "--font-urbanist", subsets: ["latin"] });
const spartan = League_Spartan({
  variable: "--font-spartan",
  subsets: ["latin"],
});
const londrina = Londrina_Solid({
  variable: "--font-londrina",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Ash tracks her time",
  description: "Colour in your hours, then see where they went.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${urbanist.variable} ${spartan.variable} ${londrina.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh font-medium">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
