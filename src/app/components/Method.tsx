"use client"

import { useState } from "react"
import { RULES, RULESET_VERSION, SPECIES } from "@/data/rules"
import type { SourceDTO, Species } from "@/types"
import { ADAPTATION_LIMITS as L } from "@/lib/adaptation-limits"
import { AMBIGUITY_MARGIN, CEILING, EXTRAPOLATED_CEILING, MAX_PENALTY, MIN_CONFIDENCE, MISSING_REQUIRED_FACTOR } from "@/lib/confidence"
import { IconExternal } from "./icons"
import { Eyebrow, LEVEL, Panel, PanelHead, SPECIES_META, Tag, pct } from "./ui"

// Тексты и числа соответствуют lib/engine.ts и lib/confidence.ts: константы импортируются, а не переписываются
const f2 = (n: number) => n.toFixed(2)
const STEPS = [
    {
        k: "Evidence ceiling",
        f: "ceiling",
        t: `The highest ceiling among the rule's sources, set by evidence level: strong ${pct(CEILING.STRONG)}, moderate ${pct(CEILING.MODERATE)}, weak ${pct(CEILING.WEAK)}. If a study is applied beyond what it tested (extrapolated), the ceiling drops to ${pct(EXTRAPOLATED_CEILING.STRONG)} / ${pct(EXTRAPOLATED_CEILING.MODERATE)} / ${pct(EXTRAPOLATED_CEILING.WEAK)}.`,
    },
    {
        k: "Signal coverage",
        f: "× coverage",
        t: "Weights of the rule's required and supporting signals you observed, divided by the weights of all of them. A rule with none of its signals observed is not shown at all.",
    },
    {
        k: "Contradictions",
        f: "× (1 − penalty)",
        t: `The weights of contradicting signals you observed add up to a penalty, at most ${f2(MAX_PENALTY)}.`,
    },
    {
        k: "Context",
        f: "× context",
        t: "The multiplier the rule gives for the situation you picked. If the rule says nothing about it, the multiplier is 1.",
    },
    {
        k: "Required signals",
        f: "× required",
        t: `If any required signal is missing, the score is multiplied by ${f2(MISSING_REQUIRED_FACTOR)}.`,
    },
    {
        k: "Your adaptation",
        f: "+ adaptation",
        t: `Feedback on your profile adds a delta: ±${L.noSource.step} a step up to ±${L.noSource.cap} without a source, ±${L.withSource.step} up to ±${L.withSource.cap} with one. The result is then clipped to between 0 and the ceiling.`,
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

            {/* Формула целиком */}
            <div className="mt-10 overflow-x-auto rounded-xl border border-accent/30 bg-accent/[0.04] px-5 py-4 font-mono text-[13px] leading-relaxed text-fg">
                confidence = clip(ceiling × coverage × (1 − penalty) × context × required + adaptation, 0, ceiling)
            </div>

            {/* Шаги расчёта */}
            <div className="mt-4 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
                {STEPS.map((s, i) => (
                    <div key={s.k} className="bg-panel p-5">
                        <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.14em]">
                            <span className="text-accent">0{i + 1}</span>
                            <span className="text-dim">{s.f}</span>
                        </div>
                        <p className="mt-3 font-display text-lg font-semibold">{s.k}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.t}</p>
                    </div>
                ))}
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
                If the best reading is below {pct(MIN_CONFIDENCE)}, you get <span className="text-fg">Not enough data</span>{" "}
                instead of a guess, with the missing required signals as hints. If the top two are less than{" "}
                {Math.round(AMBIGUITY_MARGIN * 100)} points apart, the result is marked{" "}
                <span className="text-warning">Ambiguous</span>. An animal with no rules backed by sources gets{" "}
                <span className="text-fg">No data for species</span>. Each result card shows every one of these numbers
                for that analysis.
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
