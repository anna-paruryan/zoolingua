import type { Metadata } from "next"
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" })
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" })
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" })

export const metadata: Metadata = {
    title: "Zoolingua · Evidence-based animal translator",
    description:
        "Reads dog, cat and horse body language against published studies. Shows the reading, alternatives, confidence and every source behind it.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${inter.variable} ${grotesk.variable} ${mono.variable}`}>
        <body>{children}</body>
        </html>
    )
}
