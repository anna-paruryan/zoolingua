import { describe, expect, it } from "vitest"
import { analyze } from "@/lib/engine"
import type { RuleDTO, SourceDTO } from "@/types"

const src = (o: Partial<SourceDTO> = {}): SourceDTO => ({
    id: "s1",
    citation: "Test (2020). Test source.",
    level: "MODERATE",
    url: undefined,
    note: undefined,
    extrapolated: false,
    ...o,
})

const rule = (o: Partial<RuleDTO> = {}): RuleDTO => ({
    id: "r1",
    species: "DOG",
    label: "L",
    description: "d",
    limitations: "l",
    urgency: "CALM",
    signals: [
        { key: "a", role: "REQUIRED", weight: 1 },
        { key: "b", role: "SUPPORTING", weight: 1 },
        { key: "x", role: "CONTRADICTING", weight: 0.5 },
    ],
    contexts: [{ context: "vet", multiplier: 0.5 }],
    sources: [src()],
    ...o,
})

describe("engine", () => {
    it("NO_DATA_FOR_SPECIES без правил и для правил без источников", () => {
        expect(analyze({ species: "DOG", signals: ["a"], context: null }, []).status).toBe("NO_DATA_FOR_SPECIES")
        expect(analyze({ species: "DOG", signals: ["a"], context: null }, [rule({ sources: [] })]).status).toBe("NO_DATA_FOR_SPECIES")
    })

    it("частичное совпадение снижает coverage", () => {
        const r = analyze({ species: "DOG", signals: ["a"], context: null }, [rule()])
        expect(r.candidates[0].trace.coverage).toBe(0.5)
        expect(r.candidates[0].confidence).toBeCloseTo(0.45)
    })

    it("противоречащий сигнал снижает уверенность", () => {
        const a = analyze({ species: "DOG", signals: ["a", "b"], context: null }, [rule()]).candidates[0].confidence
        const b = analyze({ species: "DOG", signals: ["a", "b", "x"], context: null }, [rule()]).candidates[0].confidence
        expect(b).toBeLessThan(a)
    })

    it("INSUFFICIENT ниже порога и подсказывает недостающие сигналы", () => {
        const r = analyze({ species: "DOG", signals: ["b"], context: null }, [rule()])
        expect(r.status).toBe("INSUFFICIENT")
        expect(r.hints).toContain("a")
    })

    it("AMBIGUOUS при близких кандидатах", () => {
        const r = analyze({ species: "DOG", signals: ["a", "b"], context: null }, [rule({ id: "r1" }), rule({ id: "r2" })])
        expect(r.status).toBe("AMBIGUOUS")
    })

    it("экстраполяция снижает потолок", () => {
        const r = analyze({ species: "DOG", signals: ["a", "b"], context: null }, [rule({ sources: [src({ extrapolated: true })] })])
        expect(r.candidates[0].trace.ceiling).toBe(0.7)
    })

    it("контекст меняет результат", () => {
        const r = analyze({ species: "DOG", signals: ["a", "b"], context: "vet" }, [rule()])
        expect(r.candidates[0].confidence).toBeCloseTo(0.45)
    })

    it("адаптация не превышает потолок", () => {
        const r = analyze({ species: "DOG", signals: ["a", "b"], context: null }, [rule()], { r1: 5 })
        expect(r.candidates[0].confidence).toBe(0.9)
    })
})