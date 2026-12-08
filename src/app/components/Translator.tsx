
"use client"

import { useState } from "react"
import { CONTEXTS, RULES, SIGNALS, signalLabel } from "@/data/rules"
import { MIN_CONFIDENCE } from "@/lib/confidence"
import type { AnalysisResponse, Origin, Species } from "@/types"
import { IconAlert, IconArrow, IconInfo, IconSpark } from "./icons"
import Breakdown, { type Submitted } from "./Breakdown"
import { Bar, Eyebrow, Panel, PanelHead, SPECIES_META, STATUS, URGENCY, UrgencyTag, pct } from "./ui"

type Phase = "idle" | "matching" | "analyzing"
type Notice = { tone: "info" | "error"; text: string } | null

// Компонент монтируется заново при смене вида (key={species} в page.tsx),
// поэтому сигналы и результат другого животного не «протекают».
export default function Translator({ species }: { species: Species }) {
    const signalList = SIGNALS[species] ?? []
    const ruleCount = RULES.filter((r) => r.species === species).length

    const [text, setText] = useState("")
    const [matchedText, setMatchedText] = useState("")
    const [selected, setSelected] = useState<string[]>([])
    const [fromText, setFromText] = useState<string[]>([]) // ключи, которые Groq нашёл в тексте
    const [context, setContext] = useState("")
    const [phase, setPhase] = useState<Phase>("idle")
    const [notice, setNotice] = useState<Notice>(null)
    const [error, setError] = useState<string | null>(null) // ошибка ввода (под кнопкой)
    const [failed, setFailed] = useState<string | null>(null) // ошибка сервера/сети (в панели результата)
    const [result, setResult] = useState<AnalysisResponse | null>(null)
    const [submitted, setSubmitted] = useState<Submitted | null>(null)

    const busy = phase !== "idle"
    const textPending = text.trim() !== "" && text.trim() !== matchedText

    function toggle(key: string) {
        // Ручной клик снимает метку «из текста»: теперь это выбор пользователя
        setFromText((f) => f.filter((k) => k !== key))
        setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]))
        setError(null)
    }

    function clearAll() {
        setText("")
        setMatchedText("")
        setSelected([])
        setFromText([])
        setContext("")
        setNotice(null)
        setError(null)
        setFailed(null)
        setResult(null)
        setSubmitted(null)
    }

    /** Groq только сопоставляет текст со списком сигналов. Найденное показывается чипами — пользователь подтверждает. */
    async function matchText() {
        const t = text.trim()
        if (!t) return
        setPhase("matching")
        setNotice(null)
        try {
            const r = await fetch("/api/extract", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ species, text: t }),
            })
            const d = await r.json().catch(() => ({}))
            setMatchedText(t)
            if (!r.ok) {
                setNotice({ tone: "error", text: d.error ?? "Could not match the text. Pick signals manually." })
                return
            }
            const keys: string[] = Array.isArray(d.signals) ? d.signals : []
            const fresh = keys.filter((k) => !selected.includes(k))
            setFromText((f) => [...new Set([...f, ...fresh])])
            setSelected((s) => [...new Set([...s, ...keys])])
            // Демо-режим (GROQ_DEMO=1 без ключа): честно говорим, что это совпадение по фразам, а не модель
            const mode = d.demo ? "Demo mode, keyword matching without Groq. " : ""
            setNotice(
                keys.length
                    ? {
                        tone: "info",
                        text: `${mode}Found ${keys.length} signal${keys.length > 1 ? "s" : ""} in your text (marked ✦). Check them, untick anything wrong, then translate.`,
                    }
                    : { tone: "info", text: `${mode}None of the listed signals is described in the text. Pick them below instead.` }
            )
        } catch {
            setNotice({ tone: "error", text: "Network error while matching the text. Pick signals manually." })
        } finally {
            setPhase("idle")
        }
    }

    async function analyze() {
        // Сначала текст → сигналы, и пользователь их видит. Анализ — следующим нажатием.
        if (textPending) return matchText()
        if (selected.length === 0) {
            setError("Pick at least one signal, or describe what you see and match it.")
            return
        }

        const origins: Record<string, Origin> = Object.fromEntries(
            selected.map((k) => [k, fromText.includes(k) ? "LLM_CONFIRMED" : "MANUAL"])
        )
        const payload = { species, signals: selected, context: context || null, origins }

        setPhase("analyzing")
        setError(null)
        setFailed(null)
        setResult(null)
        try {
            const res = await fetch("/api/analyze", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(payload),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data) {
                setFailed(data?.error ?? `The server answered ${res.status}. Try again.`)
                return
            }
            // Движок кладёт в hints ключи недостающих сигналов: показываем их названия
            setResult({ ...data, hints: (data.hints ?? []).map((h: string) => signalLabel(species, h)) })
            setSubmitted({ signals: selected, origins, context: context || null })
        } catch {
            setFailed("No connection to the server. Check your network and try again.")
        } finally {
            setPhase("idle")
        }
    }

    const ctaLabel =
        phase === "matching" ? "Matching text…" : phase === "analyzing" ? "Analyzing…" : textPending ? "Match text to signals" : "Translate"

    return (
        <>
            <div id="workbench" className="grid scroll-mt-20 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-5">
                {/* ---------- ВВОД ---------- */}
                <Panel>
                    <PanelHead
                        left={<>Step 2 · What you observed</>}
                        right={selected.length ? `${selected.length} selected` : SPECIES_META[species]?.name}
                    />

                    <div className="flex flex-col gap-7 p-4 sm:p-5">
                        {ruleCount === 0 && (
                            <div className="flex gap-3 rounded-lg border border-warning/30 bg-warning/[0.06] p-3 text-sm text-warning">
                                <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                                There are no published readings for this animal in the rule set yet. You can still run an
                                analysis: it will report that data is missing instead of guessing.
                            </div>
                        )}

                        {/* 01 — текст */}
                        <div>
                            <div className="flex items-center justify-between gap-3">
                                <StepLabel n="A" title="Describe it" />
                                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-dim">optional</span>
                            </div>
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                rows={3}
                                maxLength={600}
                                placeholder={PLACEHOLDER[species] ?? "Describe what you see…"}
                                className="mt-3 w-full resize-y rounded-lg border border-line bg-ink/60 p-3 text-[15px] leading-relaxed placeholder:text-dim focus:border-accent/60 focus:outline-none"
                            />
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <p className="flex items-center gap-1.5 text-xs text-dim">
                                    <IconInfo className="h-3.5 w-3.5" />
                                    The language model only maps your words to the list below. It never interprets.
                                </p>
                                <button
                                    onClick={matchText}
                                    disabled={!text.trim() || busy}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-line-strong px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-muted transition hover:border-accent/60 hover:text-accent disabled:opacity-40"
                                >
                                    <IconSpark className="h-3.5 w-3.5" />
                                    {phase === "matching" ? "Matching…" : "Match text"}
                                </button>
                            </div>
                            {notice && (
                                <p
                                    role="status"
                                    className={`mt-3 rounded-lg border px-3 py-2 text-sm ${
                                        notice.tone === "error"
                                            ? "border-stop/30 bg-stop/[0.06] text-stop"
                                            : "border-accent/25 bg-accent/[0.05] text-accent"
                                    }`}
                                >
                                    {notice.text}
                                </p>
                            )}
                        </div>

                        {/* 02 — сигналы */}
                        <div>
                            <StepLabel n="B" title="Tap the signals you see" />
                            {signalList.length === 0 ? (
                                <p className="mt-3 text-sm text-muted">No signal list for this animal yet.</p>
                            ) : (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {signalList.map((sig) => {
                                        const on = selected.includes(sig.key)
                                        const llm = fromText.includes(sig.key)
                                        return (
                                            <button
                                                key={sig.key}
                                                onClick={() => toggle(sig.key)}
                                                aria-pressed={on}
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition ${
                                                    on
                                                        ? "border-accent/70 bg-accent/10 text-fg"
                                                        : "border-line bg-raised/40 text-muted hover:border-line-strong hover:text-fg"
                                                }`}
                                            >
                                                {llm && <IconSpark className="h-3.5 w-3.5 text-accent" />}
                                                {sig.label}
                                            </button>
                                        )
                                    })}
                                </div>
                            )}
                        </div>

                        {/* 03 — контекст */}
                        <div>
                            <StepLabel n="C" title="Situation" />
                            <div className="mt-3 flex flex-wrap gap-2">
                                {[{ key: "", label: "No context" }, ...CONTEXTS].map((c) => {
                                    const on = context === c.key
                                    return (
                                        <button
                                            key={c.key || "none"}
                                            onClick={() => setContext(c.key)}
                                            aria-pressed={on}
                                            className={`rounded-md border px-3 py-1.5 text-[13px] transition ${
                                                on
                                                    ? "border-fg/70 bg-fg text-ink"
                                                    : "border-line text-muted hover:border-line-strong hover:text-fg"
                                            }`}
                                        >
                                            {c.label}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {error && (
                            <p role="alert" className="flex gap-2 rounded-lg border border-stop/30 bg-stop/[0.06] px-3 py-2 text-sm text-stop">
                                <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                                {error}
                            </p>
                        )}

                        <div className="flex items-center gap-3">
                            <button
                                onClick={analyze}
                                disabled={busy}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-ink transition hover:bg-accent/90 disabled:cursor-wait disabled:opacity-60"
                            >
                                {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />}
                                {ctaLabel}
                                {!busy && <IconArrow className="h-4 w-4" />}
                            </button>
                            <button
                                onClick={clearAll}
                                disabled={busy}
                                className="rounded-lg border border-line px-4 py-3 text-sm text-muted transition hover:border-line-strong hover:text-fg disabled:opacity-40"
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                </Panel>

                {/* ---------- КРАТКИЙ РЕЗУЛЬТАТ ---------- */}
                <Readout
                    phase={phase}
                    result={result}
                    error={failed}
                    ruleCount={ruleCount}
                    species={species}
                    signals={submitted?.signals ?? []}
                />
            </div>

            {result && submitted && <Breakdown species={species} result={result} submitted={submitted} />}
        </>
    )
}

const PLACEHOLDER: Partial<Record<Species, string>> = {
    DOG: "e.g. front legs down and rear up, loose wiggly body, tail wagging more to the right…",
    CAT: "e.g. tail straight up, slow blinking, rubbing against my leg…",
    HORSE: "e.g. ears pinned back, swishing tail, lifting a hind leg…",
}

function StepLabel({ n, title }: { n: string; title: string }) {
    return (
        <p className="flex items-center gap-2.5 text-sm font-medium">
            <span className="grid h-5 w-5 place-items-center rounded border border-line-strong font-mono text-[10px] text-dim">
                {n}
            </span>
            {title}
        </p>
    )
}

/* ---------------- Правая панель: короткий итог ---------------- */

function Readout({
                     phase,
                     result,
                     error,
                     ruleCount,
                     species,
                     signals,
                 }: {
    phase: Phase
    result: AnalysisResponse | null
    error: string | null
    ruleCount: number
    species: Species
    signals: string[]
}) {
    const status = result ? STATUS[result.status] : null
    const hasReading = !!result && result.candidates.length > 0 && result.status !== "INSUFFICIENT" && result.status !== "NO_DATA_FOR_SPECIES"

    return (
        <Panel className="self-start lg:sticky lg:top-20">
            <PanelHead
                left="Readout"
                right={
                    status ? (
                        <span className={`flex items-center gap-1.5 ${status.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                            {status.label}
                        </span>
                    ) : phase === "analyzing" ? (
                        <span className="text-accent">Running</span>
                    ) : (
                        "Awaiting input"
                    )
                }
            />

            <div className="p-4 sm:p-5">
                {phase === "analyzing" ? (
                    <div aria-busy="true">
                        <Eyebrow>Matching against {ruleCount} published patterns</Eyebrow>
                        {[0.7, 0.45, 0.25].map((w, i) => (
                            <div key={i} className="mt-5 animate-pulse">
                                <div className="flex justify-between">
                                    <div className="h-3 rounded bg-raised" style={{ width: `${w * 70}%` }} />
                                    <div className="h-3 w-8 rounded bg-raised" />
                                </div>
                                <div className="mt-2 h-1.5 rounded-full bg-raised" />
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className="py-4 text-center">
                        <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-stop/30 text-stop">
                            <IconAlert className="h-5 w-5" />
                        </span>
                        <p className="mt-3 font-display text-lg font-semibold">No reading this time</p>
                        <p className="mt-1 text-sm text-muted">{error}</p>
                    </div>
                ) : !result ? (
                    <div>
                        <Eyebrow>Layout preview</Eyebrow>
                        {[0.62, 0.38, 0.2].map((w, i) => (
                            <div key={i} className="mt-5 opacity-60">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-dim">{i === 0 ? "Most likely reading" : `Alternative ${i}`}</span>
                                    <span className="font-mono text-xs text-dim">—%</span>
                                </div>
                                <div className="mt-2 h-1.5 rounded-full bg-line">
                                    <div className="h-full rounded-full bg-line-strong" style={{ width: `${w * 100}%` }} />
                                </div>
                            </div>
                        ))}
                        <p className="mt-6 text-sm leading-relaxed text-muted">
                            Your reading shows up here: the most likely interpretation first, then the alternatives, each
                            with its own confidence.
                        </p>
                    </div>
                ) : !hasReading ? (
                    <Insufficient result={result} species={species} signals={signals} />
                ) : (
                    <div>
                        {result.status === "AMBIGUOUS" && (
                            <p className="mb-4 flex gap-2 rounded-lg border border-warning/30 bg-warning/[0.06] px-3 py-2 text-[13px] text-warning">
                                <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                                Readings are close. Treat this as “one of these”, not a single answer.
                            </p>
                        )}
                        <ol className="flex flex-col gap-5">
                            {result.candidates.map((c, i) => {
                                const u = c.urgency ? URGENCY[c.urgency] : null
                                return (
                                    <li key={c.ruleId}>
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
                                                {i === 0 ? "Most likely" : `Alternative ${i}`}
                                            </span>
                                            <UrgencyTag urgency={c.urgency} />
                                        </div>
                                        <div className="mt-1 flex items-baseline justify-between gap-3">
                                            <a
                                                href={`#rule-${c.ruleId}`}
                                                className={`font-display font-semibold tracking-tight hover:underline ${
                                                    i === 0 ? "text-xl" : "text-base text-fg/90"
                                                }`}
                                            >
                                                {c.label}
                                            </a>
                                            <span className="font-mono text-sm tabular-nums">{pct(c.confidence)}</span>
                                        </div>
                                        <Bar value={c.confidence} color={u?.bg ?? "bg-accent"} className="mt-2" />
                                    </li>
                                )
                            })}
                        </ol>
                        {result.hints.length > 0 && <Hints hints={result.hints} />}
                        <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-dim">
                            A percentage says how well your signals match a published pattern, capped by how strong the
                            evidence is. It is not the chance that the animal feels this.{" "}
                            <a href="#breakdown" className="text-accent hover:underline">
                                See why ↓
                            </a>
                        </p>
                    </div>
                )}
            </div>
        </Panel>
    )
}

function Insufficient({ result, species, signals }: { result: AnalysisResponse; species: Species; signals: string[] }) {
    const noData = result.status === "NO_DATA_FOR_SPECIES"
    // Сигналы, которые ни одно правило этого вида не использует как довод «за»:
    // они могут только ослаблять трактовки, поэтому сами по себе ответа не дают.
    const rules = RULES.filter((r) => r.species === species)
    const notSupporting = noData
        ? []
        : signals
            .filter((k) => !rules.some((r) => r.signals.some((s) => s.key === k && s.role !== "CONTRADICTING")))
            .map((k) => ({
                key: k,
                against: rules.filter((r) => r.signals.some((s) => s.key === k && s.role === "CONTRADICTING")).map((r) => r.label),
            }))
    const adapted = result.candidates.some((c) => c.trace.adaptationDelta !== 0)
    return (
        <div>
            <div className="rounded-lg border border-dashed border-line-strong p-4">
                <p className="font-display text-lg font-semibold">
                    {noData ? "No research data for this animal" : "Not enough evidence for a reading"}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {noData
                        ? "The rule set has no published patterns for this species, so there is nothing to compare your signals with. We won't make one up."
                        : "None of the published patterns is supported strongly enough by these signals. Rather than guess, the engine stops here."}
                </p>
            </div>
            {notSupporting.length > 0 && (
                <div className="mt-5">
                    <Eyebrow>Why there is no reading</Eyebrow>
                    <ul className="mt-2 flex flex-col gap-2">
                        {notSupporting.map(({ key, against }) => (
                            <li key={key} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-warning" />
                                <span>
                                    <span className="text-fg">{signalLabel(species, key)}</span>
                                    {against.length > 0
                                        ? ` only argues against ${against.map((l) => `“${l}”`).join(", ")}. It supports no reading on its own.`
                                        : " is not used by any rule yet."}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {result.hints.length > 0 && <Hints hints={result.hints} />}
            {result.candidates.length > 0 && (
                <div className="mt-5">
                    <Eyebrow>Closest patterns (below {pct(MIN_CONFIDENCE)} from evidence)</Eyebrow>
                    <ul className="mt-2 flex flex-col gap-2">
                        {result.candidates.map((c) => (
                            <li key={c.ruleId} className="flex items-center justify-between gap-3 text-sm text-muted">
                                {c.label}
                                <span className="shrink-0 font-mono text-xs">
                                    {pct(c.confidence)}
                                    {c.trace.adaptationDelta !== 0 && ` · evidence ${pct(c.trace.base)}`}
                                </span>
                            </li>
                        ))}
                    </ul>
                    {adapted && (
                        <p className="mt-3 text-xs leading-relaxed text-dim">
                            Your feedback shifts scores, but a reading needs at least {pct(MIN_CONFIDENCE)} from the
                            evidence alone.
                        </p>
                    )}
                </div>
            )}
        </div>
    )
}

function Hints({ hints }: { hints: string[] }) {
    return (
        <div className="mt-5">
            <Eyebrow>Also check for</Eyebrow>
            <ul className="mt-2 flex flex-col gap-1.5">
                {hints.map((h) => (
                    <li key={h} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-accent" />
                        {h}
                    </li>
                ))}
            </ul>
        </div>
    )
}
