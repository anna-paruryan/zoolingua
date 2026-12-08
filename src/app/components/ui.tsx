// Общие кусочки интерфейса: подписи, панели, полоски, бейджи
import type { Analysis, EvidenceLevel, Species, Urgency } from "@/types"

export type View = "translator" | "history" | "method"

export const VIEW_LABEL: Record<View, string> = {
    translator: "Translator",
    history: "History",
    method: "Method & sources",
}

export const SPECIES_META: Record<Species, { name: string; latin: string }> = {
    DOG: { name: "Dog", latin: "Canis familiaris" },
    CAT: { name: "Cat", latin: "Felis catus" },
    HORSE: { name: "Horse", latin: "Equus caballus" },
}

export const URGENCY: Record<Urgency, { label: string; text: string; bg: string; ring: string }> = {
    CALM: { label: "Calm", text: "text-calm", bg: "bg-calm", ring: "border-calm/40" },
    WATCH: { label: "Watch", text: "text-watch", bg: "bg-watch", ring: "border-watch/40" },
    WARNING: { label: "Warning", text: "text-warning", bg: "bg-warning", ring: "border-warning/40" },
    STOP: { label: "Stop", text: "text-stop", bg: "bg-stop", ring: "border-stop/40" },
}

export const STATUS: Record<Analysis["status"], { label: string; text: string; dot: string }> = {
    OK: { label: "Reading found", text: "text-accent", dot: "bg-accent" },
    AMBIGUOUS: { label: "Ambiguous", text: "text-warning", dot: "bg-warning" },
    INSUFFICIENT: { label: "Not enough data", text: "text-muted", dot: "bg-dim" },
    NO_DATA_FOR_SPECIES: { label: "No data for species", text: "text-muted", dot: "bg-dim" },
}

export const LEVEL: Record<EvidenceLevel, { label: string; cls: string }> = {
    STRONG: { label: "Strong", cls: "border-calm/40 text-calm" },
    MODERATE: { label: "Moderate", cls: "border-watch/40 text-watch" },
    WEAK: { label: "Weak", cls: "border-warning/40 text-warning" },
}

export const pct = (n: number) => `${Math.round(n * 100)}%`
export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(2)}`

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    return <p className={`font-mono text-[11px] uppercase tracking-[0.18em] text-dim ${className}`}>{children}</p>
}

export function Panel({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
    return (
        <section id={id} className={`rounded-xl border border-line bg-panel ${className}`}>
            {children}
        </section>
    )
}

export function PanelHead({ left, right }: { left: React.ReactNode; right?: React.ReactNode }) {
    return (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{left}</div>
            {right && <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">{right}</div>}
        </div>
    )
}

export function Bar({ value, color = "bg-accent", className = "" }: { value: number; color?: string; className?: string }) {
    const w = Math.max(0, Math.min(1, value)) * 100
    return (
        <div className={`h-1.5 overflow-hidden rounded-full bg-line ${className}`}>
            <div className={`animate-grow h-full rounded-full ${color}`} style={{ width: `${w}%` }} />
        </div>
    )
}

export function UrgencyTag({ urgency }: { urgency?: Urgency }) {
    if (!urgency) return null
    const u = URGENCY[urgency]
    return (
        <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] ${u.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${u.bg}`} />
            {u.label}
        </span>
    )
}

export function Tag({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] ${className}`}
        >
            {children}
        </span>
    )
}

export function Logo({ className = "" }: { className?: string }) {
    return (
        <span
            className={`grid h-8 w-8 place-items-center rounded-md bg-accent font-mono text-[12px] font-bold tracking-tight text-ink shadow-[0_0_24px_-6px_var(--color-accent)] ${className}`}
        >
            ZL
        </span>
    )
}
