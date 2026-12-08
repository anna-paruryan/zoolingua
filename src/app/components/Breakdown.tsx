"use client"

import { useState } from "react"
import { CONTEXTS, SIGNALS } from "@/data/rules"
import { ADAPTATION_LIMITS as L } from "@/lib/adaptation-limits"
import type { AnalysisResponse, Candidate, Origin, Species } from "@/types"
import { IconAlert, IconCheck, IconExternal, IconMinus, IconSpark, IconX } from "./icons"
import { Eyebrow, LEVEL, Panel, PanelHead, SPECIES_META, Tag, URGENCY, UrgencyTag, pct, signed } from "./ui"

export type Submitted = { signals: string[]; origins: Record<string, Origin>; context: string | null }

type Props = { species: Species; result: AnalysisResponse; submitted: Submitted }

/** Разбор результата: 01 ввод → 02 контекст → 03 трактовки с трассировкой → 04 источники → отзыв */
export default function Breakdown({ species, result, submitted }: Props) {
    const labelOf = useLabel(species)
    const contextLabel = CONTEXTS.find((c) => c.key === submitted.context)?.label

    return (
        <section id="breakdown" className="mt-12 scroll-mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <Eyebrow>Step 3 · Why this reading</Eyebrow>
                    <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                        What went in, and what came out
                    </h2>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
                    Analysis {result.analysisId.slice(-8)}
                    {result.rulesetVersion && ` · Rules v${result.rulesetVersion}`}
                    {result.algorithmVersion && ` · Engine v${result.algorithmVersion}`}
                </p>
            </div>

            {/* Ввод и контекст отдельно от трактовки */}
            <div className="mt-5 grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Panel>
                    <PanelHead left="01 · Input signals" right={SPECIES_META[species]?.name} />
                    <div className="flex flex-wrap gap-2 p-4 sm:p-5">
                        {submitted.signals.map((k) => (
                            <span
                                key={k}
                                className="inline-flex items-center gap-2 rounded-full border border-line bg-raised/50 py-1 pl-3 pr-1.5 text-[13px]"
                            >
                                {labelOf(k)}
                                <span
                                    className={`rounded-full px-1.5 py-px font-mono text-[9px] uppercase tracking-[0.12em] ${
                                        submitted.origins[k] === "LLM_CONFIRMED" ? "bg-accent/15 text-accent" : "bg-line text-dim"
                                    }`}
                                >
                                    {submitted.origins[k] === "LLM_CONFIRMED" ? "✦ text, confirmed" : "manual"}
                                </span>
                            </span>
                        ))}
                    </div>
                </Panel>
                <Panel>
                    <PanelHead left="02 · Context" />
                    <div className="p-4 sm:p-5">
                        <p className="font-display text-lg font-semibold">{contextLabel ?? "None given"}</p>
                        <p className="mt-1 text-sm text-muted">
                            {contextLabel
                                ? "Rules that list this situation apply their context multiplier."
                                : "No context multipliers were applied."}
                        </p>
                    </div>
                </Panel>
            </div>

            {/* Трактовки */}
            {result.candidates.length > 0 && (
                <div className="mt-4 flex flex-col gap-4">
                    {result.candidates.map((c, i) => (
                        <CandidateCard key={c.ruleId} c={c} rank={i} labelOf={labelOf} analysisId={result.analysisId} />
                    ))}
                </div>
            )}
        </section>
    )
}

function useLabel(species: Species) {
    const map = new Map((SIGNALS[species] ?? []).map((s) => [s.key, s.label]))
    return (k: string) => map.get(k) ?? k
}

/* ---------------- Карточка трактовки ---------------- */

function CandidateCard({
                           c,
                           rank,
                           labelOf,
                           analysisId,
                       }: {
    c: Candidate
    rank: number
    labelOf: (k: string) => string
    analysisId: string
}) {
    const u = c.urgency ? URGENCY[c.urgency] : null
    const t = c.trace

    return (
        <article id={`rule-${c.ruleId}`} className="scroll-mt-20 overflow-hidden rounded-xl border border-line bg-panel">
            {/* Шапка */}
            <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                    03 · {rank === 0 ? "Most likely" : `Alternative ${rank}`}
                </span>
                <UrgencyTag urgency={c.urgency} />
                <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.16em] text-dim">{c.ruleId}</span>
            </header>

            <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                {/* Левая колонка: трактовка + трассировка */}
                <div className="p-4 sm:p-5 lg:border-r lg:border-line">
                    <div className="flex items-start justify-between gap-4">
                        <h3 className="font-display text-2xl font-semibold tracking-tight">{c.label}</h3>
                        <div className="text-right">
                            <p className={`font-display text-3xl font-semibold tabular-nums ${u?.text ?? "text-accent"}`}>
                                {pct(c.confidence)}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">confidence</p>
                        </div>
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted">{c.description}</p>

                    <div className="mt-4 border-l-2 border-warning/60 pl-3">
                        <Eyebrow className="text-warning/90">Limitations</Eyebrow>
                        <p className="mt-1 text-sm leading-relaxed text-muted">{c.limitations}</p>
                    </div>

                    {/* Какие сигналы сработали */}
                    <div className="mt-6">
                        <Eyebrow>Signals in this rule</Eyebrow>
                        <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                            {t.matched.map((k) => (
                                <SignalRow key={`m-${k}`} kind="match" label={labelOf(k)} />
                            ))}
                            {t.missingRequired.map((k) => (
                                <SignalRow key={`r-${k}`} kind="missing" label={labelOf(k)} />
                            ))}
                            {t.contradicted.map((k) => (
                                <SignalRow key={`c-${k}`} kind="contra" label={labelOf(k)} />
                            ))}
                            {t.matched.length + t.missingRequired.length + t.contradicted.length === 0 && (
                                <li className="text-dim">No signals of this rule were observed.</li>
                            )}
                        </ul>
                    </div>

                    {/* Факторы уверенности — из trace движка, без пересчёта на клиенте */}
                    <div className="mt-6">
                        <Eyebrow>How the score was built</Eyebrow>
                        <dl className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
                            <Factor k="Evidence ceiling" v={pct(t.ceiling)} hint="Max this rule can reach, set by its evidence" />
                            <Factor k="Signal coverage" v={pct(t.coverage)} hint="Share of the rule's weighted signals you observed" />
                            <Factor k="Required factor" v={`×${t.requiredFactor.toFixed(2)}`} hint="Drops when a required signal is missing" />
                            <Factor k="Contradiction" v={`×${(1 - t.penalty).toFixed(2)}`} hint="1 − penalty from contradicting signals" />
                            <Factor
                                k="Context"
                                v={t.context ? `×${t.context.multiplier.toFixed(2)}` : "—"}
                                hint={t.context ? "Multiplier for the chosen situation" : "No context applied"}
                            />
                            <Factor k="Base score" v={pct(t.base)} hint="Before your profile's adaptation" />
                            <Factor
                                k="Your adaptation"
                                v={signed(t.adaptationDelta)}
                                hint="From your feedback; base weights unchanged"
                                accent={t.adaptationDelta !== 0}
                            />
                            <Factor k="Final" v={pct(c.confidence)} hint="Shown confidence" strong />
                        </dl>
                        <p className="mt-2 font-mono text-[11px] leading-relaxed text-dim">
                            {t.ceiling.toFixed(2)} × {t.coverage.toFixed(2)} × {(1 - t.penalty).toFixed(2)} ×{" "}
                            {(t.context?.multiplier ?? 1).toFixed(2)} × {t.requiredFactor.toFixed(2)} = {t.base.toFixed(2)}
                            {t.adaptationDelta !== 0 && ` ${t.adaptationDelta > 0 ? "+" : "−"} ${Math.abs(t.adaptationDelta).toFixed(2)}`}
                            {" → "}
                            {c.confidence.toFixed(2)}
                            {t.base + t.adaptationDelta > t.ceiling + 1e-9 && " (capped at the ceiling)"}
                        </p>
                    </div>
                </div>

                {/* Правая колонка: источники + отзыв */}
                <div className="flex flex-col border-t border-line lg:border-t-0">
                    <div className="p-4 sm:p-5">
                        <Eyebrow>04 · Sources ({c.sources.length})</Eyebrow>
                        {c.sources.length === 0 ? (
                            <p className="mt-2 text-sm text-warning">No source is attached to this rule.</p>
                        ) : (
                            <ul className="mt-3 flex flex-col gap-3">
                                {c.sources.map((s) => (
                                    <li key={s.id} className="rounded-lg border border-line bg-raised/40 p-3">
                                        <div className="flex flex-wrap gap-1.5">
                                            <Tag className={LEVEL[s.level].cls}>{LEVEL[s.level].label} evidence</Tag>
                                            {s.extrapolated && <Tag className="border-warning/40 text-warning">Extrapolated</Tag>}
                                        </div>
                                        <p className="mt-2 text-[13px] leading-relaxed">{s.citation}</p>
                                        {s.note && <p className="mt-1 text-xs leading-relaxed text-dim">{s.note}</p>}
                                        {s.url && (
                                            <a
                                                href={s.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent hover:underline"
                                            >
                                                Open source <IconExternal className="h-3.5 w-3.5" />
                                            </a>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <Feedback analysisId={analysisId} ruleId={c.ruleId} />
                </div>
            </div>
        </article>
    )
}

function SignalRow({ kind, label }: { kind: "match" | "missing" | "contra"; label: string }) {
    const m = {
        match: { Icon: IconCheck, cls: "text-calm", note: "observed" },
        missing: { Icon: IconMinus, cls: "text-stop", note: "required, not observed" },
        contra: { Icon: IconX, cls: "text-warning", note: "argues against this reading" },
    }[kind]
    return (
        <li className="flex items-center gap-2">
            <m.Icon className={`h-4 w-4 shrink-0 ${m.cls}`} />
            <span>{label}</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-dim">· {m.note}</span>
        </li>
    )
}

function Factor({ k, v, hint, strong, accent }: { k: string; v: string; hint: string; strong?: boolean; accent?: boolean }) {
    return (
        <div className={`p-3 ${strong ? "bg-raised" : "bg-panel"}`} title={hint}>
            <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-dim">{k}</dt>
            <dd
                className={`mt-1 font-display text-lg font-semibold tabular-nums ${
                    strong ? "text-fg" : accent ? "text-accent" : "text-fg/85"
                }`}
            >
                {v}
            </dd>
        </div>
    )
}

/* ---------------- Обратная связь ---------------- */

type FeedbackResult = { delta: number; applied: number; hasSourceBacked: boolean; withSource: boolean }

function Feedback({ analysisId, ruleId }: { analysisId: string; ruleId: string }) {
    const [verdict, setVerdict] = useState<"AGREE" | "DISAGREE" | null>(null)
    const [url, setUrl] = useState("")
    const [comment, setComment] = useState("")
    const [state, setState] = useState<"idle" | "sending" | "done">("idle")
    const [error, setError] = useState<string | null>(null)
    const [res, setRes] = useState<FeedbackResult | null>(null)

    async function send() {
        if (!verdict) return
        setState("sending")
        setError(null)
        try {
            const r = await fetch("/api/feedback", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ analysisId, ruleId, verdict, evidenceUrl: url.trim() || null, comment: comment.trim() || null }),
            })
            const d = await r.json().catch(() => null)
            if (!r.ok || !d) {
                setError(d?.error ?? `Could not save feedback (${r.status}).`)
                setState("idle")
                return
            }
            setRes(d)
            setState("done")
        } catch {
            setError("No connection. Feedback was not saved.")
            setState("idle")
        }
    }

    if (state === "done" && res) {
        return (
            <div className="mt-auto border-t border-line bg-raised/40 p-4 sm:p-5">
                <p className="flex items-center gap-2 text-sm font-medium text-calm">
                    <IconCheck className="h-4 w-4" /> Feedback saved
                </p>
                <dl className="mt-3 grid grid-cols-3 gap-3">
                    <div>
                        <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-dim">This step</dt>
                        <dd className="font-display text-lg font-semibold tabular-nums">{signed(res.applied)}</dd>
                    </div>
                    <div>
                        <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-dim">Profile delta</dt>
                        <dd className="font-display text-lg font-semibold tabular-nums text-accent">{signed(res.delta)}</dd>
                    </div>
                    <div>
                        <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-dim">With source</dt>
                        <dd className="font-display text-lg font-semibold">{res.withSource ? "Yes" : "No"}</dd>
                    </div>
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                    {res.applied === 0
                        ? `No change: this reading is already at its limit of ±${(res.hasSourceBacked ? L.withSource.cap : L.noSource.cap).toFixed(2)} for your profile.${
                            res.hasSourceBacked ? "" : ` A source link raises the limit to ±${L.withSource.cap.toFixed(2)}.`
                        }`
                        : "Applies from your next analysis. The base weight and the published sources stay as they are, and this change is logged in History, where you can reset it."}
                </p>
            </div>
        )
    }

    return (
        <div className="mt-auto border-t border-line p-4 sm:p-5">
            <Eyebrow>Does this match what you saw?</Eyebrow>
            <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                    onClick={() => setVerdict("AGREE")}
                    aria-pressed={verdict === "AGREE"}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${
                        verdict === "AGREE" ? "border-calm/60 bg-calm/10 text-calm" : "border-line text-muted hover:text-fg"
                    }`}
                >
                    <IconCheck className="h-4 w-4" /> It fits
                </button>
                <button
                    onClick={() => setVerdict("DISAGREE")}
                    aria-pressed={verdict === "DISAGREE"}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${
                        verdict === "DISAGREE" ? "border-stop/60 bg-stop/10 text-stop" : "border-line text-muted hover:text-fg"
                    }`}
                >
                    <IconX className="h-4 w-4" /> Doesn&apos;t fit
                </button>
            </div>

            {verdict && (
                <div className="mt-3 flex flex-col gap-2">
                    <input
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="Evidence link (optional): study, vet note, video"
                        className="w-full rounded-lg border border-line bg-ink/60 px-3 py-2 text-sm placeholder:text-dim focus:border-accent/60 focus:outline-none"
                    />
                    <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={2}
                        maxLength={500}
                        placeholder="Comment (optional)"
                        className="w-full resize-none rounded-lg border border-line bg-ink/60 px-3 py-2 text-sm placeholder:text-dim focus:border-accent/60 focus:outline-none"
                    />
                    <p className="flex gap-2 text-xs leading-relaxed text-dim">
                        <IconSpark className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                        <span>
                            Without a source: step ±{L.noSource.step.toFixed(2)}, limit ±{L.noSource.cap.toFixed(2)}. With a
                            source link: step ±{L.withSource.step.toFixed(2)}, limit ±{L.withSource.cap.toFixed(2)}. Only your
                            profile changes, the score never goes above the evidence ceiling, and the link is stored for
                            review, not checked automatically. Feedback can&apos;t turn a reading into a fact.
                        </span>
                    </p>
                    {error && (
                        <p className="flex gap-2 text-sm text-stop">
                            <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                            {error}
                        </p>
                    )}
                    <button
                        onClick={send}
                        disabled={state === "sending"}
                        className="rounded-lg bg-fg px-3 py-2 text-sm font-semibold text-ink transition hover:bg-fg/90 disabled:opacity-60"
                    >
                        {state === "sending" ? "Saving…" : "Send feedback"}
                    </button>
                </div>
            )}
        </div>
    )
}
