import type { EvidenceLevel } from "@/types"

export const ALGORITHM_VERSION = "1.0.0"

/** Потолок уверенности по качеству доказательств. */
export const CEILING: Record<EvidenceLevel, number> = {
    STRONG: 1.0,
    MODERATE: 0.9,
    WEAK: 0.7,
}
export const EXTRAPOLATED_CEILING: Record<EvidenceLevel, number> = {
    STRONG: 0.9,
    MODERATE: 0.7,
    WEAK: 0.5,
}

export const MIN_CONFIDENCE = 0.3
export const AMBIGUITY_MARGIN = 0.1
export const MAX_PENALTY = 0.6
export const MISSING_REQUIRED_FACTOR = 0.5

export const STEP_NO_SOURCE = 0.02
export const STEP_WITH_SOURCE = 0.05
export const MAX_DELTA_NO_SOURCE = 0.05
export const MAX_DELTA_WITH_SOURCE = 0.15

export function confidenceLabel(c: number): "Low" | "Medium" | "High" {
    return c >= 0.65 ? "High" : c >= 0.4 ? "Medium" : "Low"
}