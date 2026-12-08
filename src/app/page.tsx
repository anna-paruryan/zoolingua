"use client"

import { useState } from "react"

import type { Species } from "@/types"
import { Eyebrow, type View } from "@/app/components/ui"
import History from "@/app/components/History"
import Method from "@/app/components/Method"
import SpeciesPicker from "@/app/components/SpeciesPicker"
import Hero from "@/app/components/Hero"
import Translator from "@/app/components/Translator"
import Header from "@/app/components/Header"
import Sidebar from "@/app/components/Sidebar"

export default function Home() {
    const [species, setSpecies] = useState<Species>("DOG")
    const [view, setView] = useState<View>("translator")

    return (
        <div className="min-h-screen overflow-x-clip">
            <Sidebar view={view} onView={setView} />

            <div className="md:pl-[72px]">
                <Header view={view} onView={setView} />

                <main className="mx-auto max-w-6xl px-4 pb-28 pt-10 sm:px-6 md:pb-20 lg:pt-14">
                    {view === "translator" && (
                        <div className="flex flex-col gap-10">
                            <Hero />
                            <div className="flex flex-col gap-4">
                                <SpeciesPicker species={species} onSpecies={setSpecies} />
                                {/* key сбрасывает выбранные сигналы и результат при смене животного */}
                                <Translator key={species} species={species} />
                            </div>
                        </div>
                    )}
                    {view === "history" && <History />}
                    {view === "method" && <Method />}
                </main>

                <footer className="border-t border-line">
                    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 pb-28 sm:px-6 md:grid-cols-[1.4fr_1fr] md:pb-10">
                        <div>
                            <Eyebrow>Zoolingua · Evidence-based reading</Eyebrow>
                            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                                A prototype that reads dog, cat and horse signals against published behaviour research and
                                shows its working: input, context, rules, sources and confidence.
                            </p>
                        </div>
                        <div>
                            <Eyebrow>Not a diagnosis</Eyebrow>
                            <p className="mt-3 text-sm leading-relaxed text-muted">
                                Interpretations come from published studies and can be wrong for an individual animal. If
                                you see pain or distress, contact a vet.
                            </p>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    )
}
