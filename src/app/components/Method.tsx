"use client"

import { useState } from "react"
import { RULES, RULESET_VERSION, SPECIES } from "@/data/rules"
import type { SourceDTO, Species } from "@/types"
import { IconExternal } from "./icons"
import { Eyebrow, LEVEL, Panel, PanelHead, SPECIES_META, Tag } from "./ui"

// ВАЖНО: тексты шагов написаны по полям trace (lib/engine). Сверь формулировки с lib/confidence.ts,
// если там другой порядок или смысл множителей — поправь здесь.
const STEPS = [
    {
        k: "Evidence ceiling",
        t: "Every reading has a maximum it can ever reach, tied to the evidence behind it. A reading backed by weak or extrapolated studies cannot show high confidence, however many signals match.",
    },
    {
        k: "Signal coverage",
        t: "How much of the reading's weighted signal pattern you actually observed. Signals that are more telling for that reading weigh more.",
    },
    {
        k: "Required signals",
        t: "Some readings depend on a key signal. If it is missing, the required factor cuts the score sharply.",
    },
    {
        k: "Contradictions",
        t: "Signals that argue against a reading subtract a penalty instead of being ignored.",
    },
    {
        k: "Context",
        t: "The situation you picked can raise or lower a reading through a multiplier taken from the rule data.",
    },
    {
        k: "Your adaptation",
        t: "Feedback on your profile adds a small, capped delta on top. It never edits base weights or sources, and it can be reset.",
    },
]

const PRINCIPLES = [
    { h: "Confidence is not certainty", p: "A percentage is how well signals match a published pattern. It never says what the animal feels." },
    { h: "Words in, signals out", p: "The language model only maps your description to a fixed list. The rule engine does all the reading and scoring." },
    { h: "Feedback can't make a fact", p: "Your opinion tunes your own profile within limits. Published evidence stays exactly as published." },
]

export default function Method() {
    const [tab, setTab] = useState<Species>(SPECIES[0])

    return (
        <div>
            <Eyebrow>Method · Rules v{RULESET_VERSION}</Eyebrow>
            <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
                A percentage is a match score, <span className="text-accent">not mind-reading.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
                Here is how a confidence number is built, what it can and can&apos;t mean, and every source behind every
                reading, for each animal.
            </p>

            {/* Шаги расчёта */}
            <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
                {STEPS.map((s, i) => (
                    <div key={s.k} className="bg-panel p-5">
                        <p className="font-mono text-[11px] tracking-[0.18em] text-accent">0{i + 1}</p>
                        <p className="mt-3 font-display text-lg font-semibold">{s.k}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.t}</p>
                    </div>
                ))}
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
                If no reading clears the minimum, you get <span className="text-fg">Not enough data</span> instead of a
                guess. If the top readings are close, the result is marked <span className="text-warning">Ambiguous</span>.
                Each result card shows every one of these numbers for that analysis.
            </p>

            {/* Принципы */}
            <div className="mt-12 grid gap-6 md:grid-cols-3">
                {PRINCIPLES.map((p) => (
                    <div key={p.h} className="border-l-2 border-accent/70 pl-4">
                        <p className="font-display text-base font-semibold">{p.h}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.p}</p>
                    </div>
                ))}
            </div>

            {/* Библиотека источников */}
            <div className="mt-14 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Eyebrow>Sources library</Eyebrow>
                    <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Every source, per animal</h2>
                </div>
                <div className="flex gap-1 rounded-lg border border-line bg-panel p-1" role="tablist">
                    {SPECIES.map((s) => (
                        <button
                            key={s}
                            role="tab"
                            aria-selected={tab === s}
                            onClick={() => setTab(s)}
                            className={`rounded-md px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition ${
                                tab === s ? "bg-raised text-accent" : "text-dim hover:text-fg"
                            }`}
                        >
                            {SPECIES_META[s]?.name ?? s}
                        </button>
                    ))}
                </div>
            </div>

            <SourceList species={tab} />
        </div>
    )
}

function SourceList({ species }: { species: Species }) {
    const rules = RULES.filter((r) => r.species === species)
    const byId = new Map<string, { src: SourceDTO; usedBy: string[] }>()
    for (const r of rules) {
        for (const s of r.sources) {
            const e = byId.get(s.id) ?? { src: s, usedBy: [] }
            e.usedBy.push(r.label)
            byId.set(s.id, e)
        }
    }
    const list = [...byId.values()]

    if (rules.length === 0) {
        return (
            <Panel className="mt-5">
                <div className="p-8 text-center">
                    <p className="font-display text-lg font-semibold">No research data for this animal yet</p>
                    <p className="mt-1 text-sm text-muted">Analyses for it report missing data instead of guessing.</p>
                </div>
            </Panel>
        )
    }

    return (
        <Panel className="mt-5">
            <PanelHead left={`${rules.length} readings · ${list.length} sources`} right={SPECIES_META[species]?.latin} />
            <ul className="divide-y divide-line">
                {list.map(({ src, usedBy }) => (
                    <li key={src.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:px-5">
                        <div className="min-w-0">
                            <div className="flex flex-wrap gap-1.5">
                                <Tag className={LEVEL[src.level].cls}>{LEVEL[src.level].label}</Tag>
                                {src.extrapolated && <Tag className="border-warning/40 text-warning">Extrapolated</Tag>}
                            </div>
                            <p className="mt-2 text-sm leading-relaxed">{src.citation}</p>
                            {src.note && <p className="mt-1 text-xs text-dim">{src.note}</p>}
                            {src.url && (
                                <a
                                    href={src.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent hover:underline"
                                >
                                    Open <IconExternal className="h-3.5 w-3.5" />
                                </a>
                            )}
                        </div>
                        <div>
                            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">Used by</p>
                            <p className="mt-1 text-[13px] leading-relaxed text-muted">{usedBy.join(", ")}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}
