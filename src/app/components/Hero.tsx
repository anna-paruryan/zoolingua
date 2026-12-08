"use client"

import { RULES, SIGNALS, SPECIES } from "@/data/rules"
import { Eyebrow } from "./ui"

export default function Hero() {
    const signals = SPECIES.reduce((n, s) => n + (SIGNALS[s]?.length ?? 0), 0)
    const sources = new Set(RULES.flatMap((r) => r.sources.map((s) => s.id))).size

    const stats = [
        { label: "Species", value: SPECIES.length },
        { label: "Signals", value: signals },
        { label: "Readings", value: RULES.length },
        { label: "Sources", value: sources },
    ]

    return (
        <section className="relative">
            <div className="bg-grid pointer-events-none absolute -inset-x-6 -top-12 h-[420px]" aria-hidden="true" />
            <div
                className="pointer-events-none absolute -left-24 -top-32 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
                aria-hidden="true"
            />

            <div className="relative flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                    <Eyebrow>Zoolingua · Evidence-based reading</Eyebrow>
                    <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
                        Read the animal,
                        <br />
                        <span className="text-accent">not the guess.</span>
                    </h1>
                    <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
                        Pick the animal, describe or tap what you see and add the situation. Every reading is matched
                        against published behaviour studies and shows its confidence, the alternatives and the sources
                        behind it. When the evidence is thin, it says so.
                    </p>
                </div>

                <dl className="grid grid-cols-4 gap-6 border-t border-line pt-5 sm:gap-10 lg:border-0 lg:pt-0">
                    {stats.map((s) => (
                        <div key={s.label} className="lg:text-right">
                            <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">{s.label}</dt>
                            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{s.value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    )
}
