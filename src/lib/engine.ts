import type { Analysis, AnalysisInput, Candidate, RuleDTO } from "@/types"
import {
    AMBIGUITY_MARGIN, CEILING, EXTRAPOLATED_CEILING, MAX_PENALTY,
    MIN_CONFIDENCE, MISSING_REQUIRED_FACTOR,
} from "./confidence"

const sum = (xs: { weight: number }[]) => xs.reduce((a, x) => a + x.weight, 0)
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const round = (n: number) => Math.round(n * 1000) / 1000

export function ruleCeiling(rule: RuleDTO): number {
    return Math.max(
        0,
        ...rule.sources.map((s) => (s.extrapolated ? EXTRAPOLATED_CEILING : CEILING)[s.level])
    )
}

export function analyze(
    input: AnalysisInput,
    rules: RuleDTO[],
    adaptation: Record<string, number> = {}
): Analysis {
    // Каждый вид использует только свои правила: ключ сигнала может совпадать у разных видов
    // (orbital_tightening есть у кошки и у лошади). Без источников правило тоже не используется.
    const usable = rules.filter((r) => r.species === input.species && r.sources.length > 0)
    if (usable.length === 0) return { status: "NO_DATA_FOR_SPECIES", candidates: [], hints: [] }

    const selected = new Set(input.signals)

    const candidates = usable
        .flatMap((rule): Candidate[] => {
            const positive = rule.signals.filter((s) => s.role !== "CONTRADICTING")
            const matched = positive.filter((s) => selected.has(s.key))
            if (matched.length === 0) return []

            const missingRequired = positive.filter((s) => s.role === "REQUIRED" && !selected.has(s.key))
            const contradicted = rule.signals.filter((s) => s.role === "CONTRADICTING" && selected.has(s.key))
            const ceiling = ruleCeiling(rule)
            const context = rule.contexts.find((c) => c.context === input.context) ?? null

            const coverage = sum(matched) / sum(positive)
            const penalty = Math.min(MAX_PENALTY, sum(contradicted))
            const requiredFactor = missingRequired.length ? MISSING_REQUIRED_FACTOR : 1
            const base = ceiling * coverage * (1 - penalty) * (context?.multiplier ?? 1) * requiredFactor
            const adaptationDelta = adaptation[rule.id] ?? 0

            return [{
                ruleId: rule.id,
                label: rule.label,
                description: rule.description,
                limitations: rule.limitations,
                sources: rule.sources,
                confidence: round(clamp(base + adaptationDelta, 0, ceiling)),
                trace: {
                    matched: matched.map((s) => s.key),
                    missingRequired: missingRequired.map((s) => s.key),
                    contradicted: contradicted.map((s) => s.key),
                    ceiling, coverage: round(coverage), penalty: round(penalty),
                    context, requiredFactor, base: round(base), adaptationDelta,
                },
            }]
        })
        .sort((a, b) => b.confidence - a.confidence)

    const [top, second] = candidates
    // Отзывы не превращают «недостаточно данных» в ответ: хотя бы одна трактовка
    // должна набрать порог на одних доказательствах, без поправки профиля.
    const enoughEvidence = candidates.some((c) => c.trace.base >= MIN_CONFIDENCE)
    if (!top || top.confidence < MIN_CONFIDENCE || !enoughEvidence) {
        const hints = [...new Set(candidates.flatMap((c) => c.trace.missingRequired))]
        return { status: "INSUFFICIENT", candidates, hints }
    }
    if (second && top.confidence - second.confidence < AMBIGUITY_MARGIN) {
        return { status: "AMBIGUOUS", candidates, hints: [] }
    }
    return { status: "OK", candidates, hints: [] }
}