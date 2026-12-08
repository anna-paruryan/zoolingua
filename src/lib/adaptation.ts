import {
    MAX_DELTA_NO_SOURCE, MAX_DELTA_WITH_SOURCE, STEP_NO_SOURCE, STEP_WITH_SOURCE,
} from "./confidence"

export type FeedbackVerdict = "AGREE" | "DISAGREE"

export type AdaptationState = { delta: number; hasSourceBacked: boolean }

export function applyFeedback(
    current: AdaptationState,
    verdict: FeedbackVerdict,
    hasSource: boolean
): AdaptationState & { applied: number } {
    const backed = current.hasSourceBacked || hasSource
    const cap = backed ? MAX_DELTA_WITH_SOURCE : MAX_DELTA_NO_SOURCE
    const step = (hasSource ? STEP_WITH_SOURCE : STEP_NO_SOURCE) * (verdict === "AGREE" ? 1 : -1)
    const next = Math.round(Math.min(cap, Math.max(-cap, current.delta + step)) * 1000) / 1000
    return { delta: next, hasSourceBacked: backed, applied: Math.round((next - current.delta) * 1000) / 1000 }
}