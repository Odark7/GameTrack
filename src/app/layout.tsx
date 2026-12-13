import type { Metadata, Viewport } from "next";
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

const description =
  "Acompanhe sua biblioteca de jogos, avalie, conecte-se com amigos e descubra novos jogos. A rede social feita para jogadores.";

export const metadata: Metadata = {
  title: {
    default: "GameTrack — Sua rede social gamer",
    template: "%s | GameTrack",
  },
  description,
  applicationName: "GameTrack",
  keywords: ["jogos", "rede social gamer", "biblioteca de jogos", "steam", "atividades", "gametrack"],
  category: "gaming",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "GameTrack",
    title: "GameTrack — Sua rede social gamer",
    description,
  },
  twitter: {
    card: "summary",
    title: "GameTrack — Sua rede social gamer",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0c0f",
  colorScheme: "dark",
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
