"use client"
import { create } from "zustand"
import type { AdaptationView, AnalysisResponse, Origin, Species } from "@/types"

type Status = "idle" | "extracting" | "analyzing" | "error"
type FeedbackInput = { ruleId: string; verdict: "AGREE" | "DISAGREE"; comment?: string; evidenceUrl?: string }
type FeedbackResult = { applied: number; delta: number; withSource: boolean }

type State = {
    species: Species | null
    text: string
    context: string | null
    signals: string[]
    origins: Record<string, Origin>
    suggested: string[]
    status: Status
    error: string | null
    result: AnalysisResponse | null
    adaptation: AdaptationView | null
    setSpecies: (s: Species) => void
    setText: (t: string) => void
    setContext: (c: string | null) => void
    toggleSignal: (k: string) => void
    extract: () => Promise<void>
    acceptSuggested: () => void
    analyze: () => Promise<void>
    sendFeedback: (f: FeedbackInput) => Promise<FeedbackResult>
    loadAdaptation: () => Promise<void>
    resetAdaptation: () => Promise<void>
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { headers: { "content-type": "application/json" }, ...init })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.")
    return data as T
}
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.")

export const useTranslator = create<State>((set, get) => ({
    species: null, text: "", context: null, signals: [], origins: {}, suggested: [],
    status: "idle", error: null, result: null, adaptation: null,

    // Switching species drops signals and results so rules of one species never leak into another.
    setSpecies: (species) =>
        set((s) => s.species === species ? s : { species, signals: [], origins: {}, suggested: [], result: null, error: null, status: "idle" }),
    setText: (text) => set({ text }),
    setContext: (context) => set({ context }),
    toggleSignal: (k) =>
        set((s) => {
            const on = s.signals.includes(k)
            const origins = { ...s.origins }
            if (on) delete origins[k]; else origins[k] = "MANUAL"
            return { signals: on ? s.signals.filter((x) => x !== k) : [...s.signals, k], origins }
        }),

    extract: async () => {
        const { species, text } = get()
        set({ status: "extracting", error: null })
        try {
            const { signals } = await call<{ signals: string[] }>("/api/extract", { method: "POST", body: JSON.stringify({ species, text }) })
            set({ suggested: signals, status: signals.length ? "idle" : "error",
                error: signals.length ? null : "No signals found in that text. Pick them from the list." })
        } catch (e) { set({ status: "error", error: msg(e) }) }
    },
    // Suggestions become input only after the person accepts them.
    acceptSuggested: () =>
        set((s) => {
            const origins = { ...s.origins }
            for (const k of s.suggested) if (!s.signals.includes(k)) origins[k] = "LLM_CONFIRMED"
            return { signals: [...new Set([...s.signals, ...s.suggested])], origins, suggested: [] }
        }),

    analyze: async () => {
        const { species, signals, context, origins } = get()
        set({ status: "analyzing", error: null })
        try {
            const result = await call<AnalysisResponse>("/api/analyze", { method: "POST", body: JSON.stringify({ species, signals, context, origins }) })
            set({ result, status: "idle" })
        } catch (e) { set({ status: "error", error: msg(e) }) }
    },

    sendFeedback: async (f) => {
        const analysisId = get().result?.analysisId
        const r = await call<FeedbackResult>("/api/feedback", { method: "POST", body: JSON.stringify({ ...f, analysisId }) })
        await get().loadAdaptation()
        return r
    },
    loadAdaptation: async () => {
        try { set({ adaptation: await call<AdaptationView>("/api/adaptation") }) } catch { /* panel shows empty state */ }
    },
    resetAdaptation: async () => {
        await call("/api/adaptation", { method: "DELETE" })
        await get().loadAdaptation()
    },
}))