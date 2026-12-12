import type { Metadata } from "next";
import { Manrope, Chakra_Petch } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const chakra = Chakra_Petch({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GameTrack — Sua rede social gamer",
    template: "%s | GameTrack",
  },
  description:
    "Acompanhe sua biblioteca de jogos, avalie, conecte-se com amigos e descubra novos jogos. A rede social feita para jogadores.",
  applicationName: "GameTrack",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${manrope.variable} ${chakra.variable} h-full dark`}>
      <body className="min-h-full bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
