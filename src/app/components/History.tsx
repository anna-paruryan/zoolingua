"use client"

import { useCallback, useEffect, useState } from "react"
import { SIGNALS } from "@/data/rules"
import type { AdaptationView, Species } from "@/types"
import { ADAPTATION_LIMITS as L } from "@/lib/adaptation-limits"
import { IconAlert, IconReset } from "./icons"
import { Bar, Eyebrow, Panel, PanelHead, SPECIES_META, STATUS, Tag, pct, signed } from "./ui"

type HistoryItem = {
    id: string
    createdAt: string
    species: string
    signals: string[]
    context: string | null
    topLabel: string | null
    topConfidence: number | null
    status: string
    rulesetVersion?: string
}

const REASON: Record<string, { label: string; cls: string }> = {
    FEEDBACK_AGREE: { label: "Agree", cls: "border-calm/40 text-calm" },
    FEEDBACK_DISAGREE: { label: "Disagree", cls: "border-stop/40 text-stop" },
    RESET: { label: "Reset", cls: "border-line-strong text-muted" },
}

const time = (iso: string) =>
    new Date(iso).toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })

export default function History() {
    const [history, setHistory] = useState<HistoryItem[]>([])
    const [adapt, setAdapt] = useState<AdaptationView>({ items: [], logs: [] })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [confirming, setConfirming] = useState(false)
    const [resetting, setResetting] = useState(false)
    const [flash, setFlash] = useState<string | null>(null)

    const load = useCallback(async () => {
        setError(null)
        try {
            const [h, a] = await Promise.all([fetch("/api/history"), fetch("/api/adaptation")])
            if (!h.ok || !a.ok) throw new Error()
            const hd = await h.json()
            const ad = await a.json()
            setHistory(hd.history ?? [])
            setAdapt({ items: ad.items ?? [], logs: ad.logs ?? [] })
        } catch {
            setError("Could not load your history. Check the connection and try again.")
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        load()
    }, [load])

    async function reset() {
        setResetting(true)
        try {
            const r = await fetch("/api/adaptation", { method: "DELETE" })
            if (!r.ok) throw new Error()
            setConfirming(false)
            setFlash("All readings are back at their published base weight. The reset is in the change log.")
            await load()
        } catch {
            setFlash("Reset failed. Nothing was changed.")
        } finally {
            setResetting(false)
        }
    }

    const maxAbs = Math.max(0.1, ...adapt.items.map((i) => Math.abs(i.delta)))

    return (
        <div>
            <Eyebrow>Profile · Anonymous, stored in a cookie</Eyebrow>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-[-0.02em] sm:text-5xl">History &amp; adaptation</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
                Every analysis is saved with its input, output, rule version and the adaptation in force at that moment,
                so any result can be explained later.
            </p>

            {error && (
                <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-stop/30 bg-stop/[0.06] p-3 text-sm text-stop">
                    <span className="flex gap-2">
                        <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                        {error}
                    </span>
                    <button onClick={() => { setLoading(true); load() }} className="font-mono text-[11px] uppercase tracking-[0.12em] underline">
                        Retry
                    </button>
                </div>
            )}

            <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-5">
                {/* ---------- Анализы ---------- */}
                <Panel className="self-start">
                    <PanelHead left="Recent analyses" right={loading ? "Loading" : `${history.length} shown`} />
                    {loading ? (
                        <Skeleton rows={5} />
                    ) : history.length === 0 ? (
                        <Empty title="No analyses yet" text="Translate something first. Each analysis will appear here." />
                    ) : (
                        <ul className="divide-y divide-line">
                            {history.map((h) => {
                                const sp = h.species as Species
                                const labels = new Map((SIGNALS[sp] ?? []).map((s) => [s.key, s.label]))
                                const st = STATUS[h.status as keyof typeof STATUS]
                                return (
                                    <li key={h.id} className="grid gap-2 px-4 py-4 sm:grid-cols-[110px_minmax(0,1fr)_120px] sm:gap-4 sm:px-5">
                                        <div className="flex items-center gap-2 sm:block">
                                            <p className="font-mono text-[11px] text-dim">{time(h.createdAt)}</p>
                                            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent sm:mt-1">
                                                {SPECIES_META[sp]?.name ?? h.species}
                                            </p>
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-medium">{h.topLabel ?? st?.label ?? h.status}</p>
                                            <p className="mt-0.5 truncate text-[13px] text-dim">
                                                {h.signals.map((k) => labels.get(k) ?? k).join(" · ")}
                                            </p>
                                        </div>
                                        <div className="sm:text-right">
                                            {h.topConfidence !== null ? (
                                                <>
                                                    <p className="font-mono text-sm tabular-nums">{pct(h.topConfidence)}</p>
                                                    <Bar value={h.topConfidence} className="mt-1.5" />
                                                </>
                                            ) : (
                                                <p className={`font-mono text-[10px] uppercase tracking-[0.14em] ${st?.text ?? "text-muted"}`}>
                                                    {st?.label ?? h.status}
                                                </p>
                                            )}
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </Panel>

                <div className="flex flex-col gap-4 lg:gap-5">
                    {/* ---------- Адаптация ---------- */}
                    <Panel>
                        <PanelHead
                            left="Adaptation"
                            right={
                                adapt.items.length > 0 && !confirming ? (
                                    <button
                                        onClick={() => setConfirming(true)}
                                        className="inline-flex items-center gap-1.5 text-muted transition hover:text-stop"
                                    >
                                        <IconReset className="h-3.5 w-3.5" /> Reset
                                    </button>
                                ) : null
                            }
                        />
                        <div className="p-4 sm:p-5">
                            <p className="text-sm leading-relaxed text-muted">
                                Your feedback shifts how strongly a reading is weighted for you. Base weights and sources
                                stay as published.
                            </p>
                            <p className="mt-2 font-mono text-[11px] leading-relaxed text-dim">
                                Limit ±{L.noSource.cap.toFixed(2)} without a source · ±{L.withSource.cap.toFixed(2)} with one
                            </p>

                            {confirming && (
                                <div className="mt-4 rounded-lg border border-stop/30 bg-stop/[0.06] p-3">
                                    <p className="text-sm">
                                        Reset {adapt.items.length} adjustment{adapt.items.length > 1 ? "s" : ""} to zero? The
                                        history of changes is kept.
                                    </p>
                                    <div className="mt-3 flex gap-2">
                                        <button
                                            onClick={reset}
                                            disabled={resetting}
                                            className="rounded-md bg-stop px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                                        >
                                            {resetting ? "Resetting…" : "Reset all"}
                                        </button>
                                        <button
                                            onClick={() => setConfirming(false)}
                                            className="rounded-md border border-line px-3 py-1.5 text-sm text-muted hover:text-fg"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            )}
                            {flash && <p className="mt-4 rounded-lg border border-accent/25 bg-accent/[0.05] px-3 py-2 text-sm text-accent">{flash}</p>}

                            {loading ? (
                                <Skeleton rows={3} bare />
                            ) : adapt.items.length === 0 ? (
                                <p className="mt-4 rounded-lg border border-dashed border-line-strong p-4 text-sm text-dim">
                                    No feedback yet. Every reading is at its published base weight.
                                </p>
                            ) : (
                                <ul className="mt-4 flex flex-col gap-3">
                                    {adapt.items.map((a) => {
                                        const w = (Math.abs(a.delta) / maxAbs) * 50
                                        return (
                                            <li key={a.ruleId}>
                                                <div className="flex items-center justify-between gap-3 text-sm">
                                                    <span className="truncate">{a.label}</span>
                                                    <span className="flex shrink-0 items-center gap-2">
                                                        {a.hasSourceBacked && <Tag className="border-calm/40 text-calm">Source</Tag>}
                                                        <span
                                                            className={`font-mono tabular-nums ${a.delta > 0 ? "text-calm" : a.delta < 0 ? "text-stop" : "text-dim"}`}
                                                        >
                                                            {signed(a.delta)}
                                                        </span>
                                                    </span>
                                                </div>
                                                {/* Шкала от центра: влево — ослаблено, вправо — усилено */}
                                                <div className="relative mt-1.5 h-1.5 rounded-full bg-line">
                                                    <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
                                                    <span
                                                        className={`absolute inset-y-0 rounded-full ${a.delta >= 0 ? "bg-calm" : "bg-stop"}`}
                                                        style={a.delta >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                                                    />
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </div>
                    </Panel>

                    {/* ---------- Журнал изменений ---------- */}
                    <Panel>
                        <PanelHead left="Change log" right={adapt.logs.length ? `Last ${adapt.logs.length}` : undefined} />
                        {loading ? (
                            <Skeleton rows={3} />
                        ) : adapt.logs.length === 0 ? (
                            <Empty title="Nothing changed yet" text="Feedback and resets are recorded here with old and new values." />
                        ) : (
                            <ul className="divide-y divide-line">
                                {adapt.logs.map((l) => (
                                    <li key={l.id} className="flex items-center gap-3 px-4 py-3 text-sm sm:px-5">
                                        <Tag className={REASON[l.reason]?.cls ?? "border-line text-muted"}>{REASON[l.reason]?.label ?? l.reason}</Tag>
                                        <span className="min-w-0 flex-1 truncate">{l.label ?? "All readings"}</span>
                                        <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                                            {signed(l.oldDelta)} → {signed(l.newDelta)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                </div>
            </div>
        </div>
    )
}

function Skeleton({ rows, bare }: { rows: number; bare?: boolean }) {
    return (
        <div className={`flex animate-pulse flex-col gap-4 ${bare ? "mt-4" : "p-4 sm:p-5"}`} aria-busy="true">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                    <div className="h-3 w-16 rounded bg-raised" />
                    <div className="h-3 flex-1 rounded bg-raised" />
                    <div className="h-3 w-10 rounded bg-raised" />
                </div>
            ))}
        </div>
    )
}

function Empty({ title, text }: { title: string; text: string }) {
    return (
        <div className="p-6 text-center">
            <p className="font-display text-lg font-semibold">{title}</p>
            <p className="mt-1 text-sm text-muted">{text}</p>
        </div>
    )
}
