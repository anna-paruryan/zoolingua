"use client"

import { RULES, SIGNALS, SPECIES } from "@/data/rules"
import type { Species } from "@/types"
import { Eyebrow, SPECIES_META } from "./ui"

type Props = { species: Species; onSpecies: (s: Species) => void }

export default function SpeciesPicker({ species, onSpecies }: Props) {
    return (
        <section>
            <div className="flex items-baseline justify-between">
                <Eyebrow>Step 1 · Choose the animal</Eyebrow>
                <Eyebrow className="hidden sm:block">Each species has its own signals, rules and sources</Eyebrow>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label="Animal">
                {SPECIES.map((s, i) => {
                    const rules = RULES.filter((r) => r.species === s).length
                    const signals = SIGNALS[s]?.length ?? 0
                    const active = s === species
                    const meta = SPECIES_META[s]
                    return (
                        <button
                            key={s}
                            role="radio"
                            aria-checked={active}
                            onClick={() => onSpecies(s)}
                            className={`group relative overflow-hidden rounded-xl border p-3 text-left transition sm:p-4 ${
                                active
                                    ? "border-accent/60 bg-accent/[0.06] shadow-[0_10px_40px_-18px_var(--color-accent)]"
                                    : "border-line bg-panel hover:border-line-strong hover:bg-raised/40"
                            }`}
                        >
                            <div className="flex min-h-3 items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
                                <span className={`hidden sm:inline ${active ? "text-accent" : "text-dim"}`}>SP-0{i + 1}</span>
                                {rules === 0 ? (
                                    <span className="text-warning">No data</span>
                                ) : (
                                    <span
                                        className={`h-2 w-2 rounded-full border ${
                                            active ? "border-accent bg-accent" : "border-line-strong"
                                        }`}
                                    />
                                )}
                            </div>
                            <p className="mt-3 font-display text-lg font-semibold tracking-tight sm:text-2xl">
                                {meta?.name ?? s}
                            </p>
                            <p className="hidden text-sm italic text-muted sm:block">{meta?.latin}</p>
                            <p className="mt-2 font-mono text-[10px] text-dim sm:mt-3 sm:text-[11px]">
                                {signals} signals · {rules} readings
                            </p>
                        </button>
                    )
                })}
            </div>
        </section>
    )
}
