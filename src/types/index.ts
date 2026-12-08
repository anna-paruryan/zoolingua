export type Species = "DOG" | "CAT" | "HORSE"
export type EvidenceLevel = "STRONG" | "MODERATE" | "WEAK"
export type SignalRole = "REQUIRED" | "SUPPORTING" | "CONTRADICTING"
export type Urgency = "CALM" | "WATCH" | "WARNING" | "STOP"
export type Origin = "MANUAL" | "LLM_CONFIRMED"

export type SourceDTO = {
    id: string
    citation: string
    url?: string
    level: EvidenceLevel
    extrapolated: boolean
    note?: string
}
export type RuleSignal = { key: string; role: SignalRole; weight: number }
export type RuleDTO = {
    id: string
    species: Species
    label: string
    description: string
    limitations: string
    urgency: Urgency
    signals: RuleSignal[]
    contexts: { context: string; multiplier: number }[]
    sources: SourceDTO[]
}

export type AnalysisInput = { species: Species; signals: string[]; context: string | null }

export type Trace = {
    matched: string[]
    missingRequired: string[]
    contradicted: string[]
    ceiling: number
    coverage: number
    penalty: number
    context: { context: string; multiplier: number } | null
    requiredFactor: number
    base: number
    adaptationDelta: number
}
export type Candidate = {
    ruleId: string
    label: string
    description: string
    limitations: string
    sources: SourceDTO[]
    confidence: number
    trace: Trace
    urgency?: Urgency
}
export type Analysis = {
    status: "OK" | "AMBIGUOUS" | "INSUFFICIENT" | "NO_DATA_FOR_SPECIES"
    candidates: Candidate[]
    hints: string[]
}
export type AnalysisResponse = Analysis & {
    analysisId: string
    species: Species
    rulesetVersion?: string
    algorithmVersion?: string
}

export type AdaptationView = {
    items: { ruleId: string; label: string; delta: number; hasSourceBacked: boolean }[]
    logs: { id: string; ruleId: string | null; label: string | null; oldDelta: number; newDelta: number; reason: string; createdAt: string }[]
}