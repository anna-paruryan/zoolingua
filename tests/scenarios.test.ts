// tests/scenarios.test.ts: сценарии «Как проверить» из ТЗ на настоящих правилах и движке.
// Те же шаги описаны в README для ручной проверки, и цифры там те же.
// Ожидания опираются только на потолки 0.9 (MODERATE) и 0.7 (MODERATE, extrapolated), которые
// уже зафиксированы в engine.test.ts, поэтому от остальных констант confidence.ts они не зависят.
import { describe, expect, it } from "vitest"
import { RULES } from "@/data/rules"
import { analyze } from "@/lib/engine"
import type { Species } from "@/types"

const run = (species: Species, signals: string[], context: string | null = null, adaptation: Record<string, number> = {}) =>
    analyze({ species, signals, context }, RULES, adaptation)

const PLAY = ["play_bow", "bouncy_movement", "loose_body"]

describe("сценарии проверки", () => {
    it("А. трактовка: игра в контексте игры упирается в потолок 90%", () => {
        const r = run("DOG", PLAY, "play")
        expect(r.status).toBe("OK")
        expect(r.candidates[0].ruleId).toBe("dog-play-invitation")
        expect(r.candidates[0].confidence).toBeCloseTo(0.9)
    })

    it("Б. трактовка и альтернатива", () => {
        const r = run("DOG", ["tail_wag_left", "turn_head_away", "low_body", "lip_lick"])
        expect(r.candidates.map((c) => c.ruleId)).toEqual(["dog-wag-left", "dog-stress-appeasement"])
        expect(r.candidates[0].confidence).toBeCloseTo(0.9)
        expect(r.candidates[1].confidence).toBeCloseTo(0.63)
    })

    it("В. неоднозначность: две трактовки с равной уверенностью", () => {
        const r = run("DOG", ["tail_wag_left", "turn_head_away", "low_body", "lip_lick", "yawn", "paw_lift"])
        expect(r.status).toBe("AMBIGUOUS")
        expect(r.candidates[0].confidence).toBeCloseTo(r.candidates[1].confidence)
    })

    it("Г. недостаточно данных: подсказывает недостающий обязательный сигнал", () => {
        const r = run("CAT", ["relaxed_body"])
        expect(r.status).toBe("INSUFFICIENT")
        expect(r.hints).toContain("slow_blink")
    })

    it("Д. противоречащий сигнал снижает уверенность", () => {
        const clean = run("DOG", PLAY).candidates[0].confidence
        const contra = run("DOG", [...PLAY, "stiff_body"]).candidates.find((c) => c.ruleId === "dog-play-invitation")!
        expect(contra.confidence).toBeLessThan(clean)
        expect(contra.trace.contradicted).toEqual(["stiff_body"])
    })

    it("Е. контекст: у ветеринара 72% вместо 90%", () => {
        const r = run("DOG", PLAY, "vet")
        expect(r.candidates[0].confidence).toBeCloseTo(0.72)
        expect(r.candidates[0].trace.context).toEqual({ context: "vet", multiplier: 0.8 })
    })

    it("Ж. экстраполированный источник: не выше 70%", () => {
        const r = run("CAT", ["tail_up", "approach_calmly"])
        expect(r.candidates[0].ruleId).toBe("cat-tail-up")
        expect(r.candidates[0].confidence).toBeCloseTo(0.7)
    })

    it("И. сигналы другого вида не дают трактовки", () => {
        const r = run("CAT", ["play_bow"])
        expect(r.candidates).toHaveLength(0)
    })

    it("Г2. отзывы не вытаскивают ответ из «недостаточно данных»", () => {
        // Horse → только Head raised: база 18% (нет обязательного Ears forward); +0.15 дало бы 33%
        const r = run("HORSE", ["head_raised"], null, { "horse-attention": 0.15 })
        expect(r.status).toBe("INSUFFICIENT")
        expect(r.candidates[0].confidence).toBeGreaterThan(r.candidates[0].trace.base)
    })

    it("Г3. сигнал, который только противоречит, сам ответа не даёт", () => {
        const r = run("CAT", ["flattened_ears"])
        expect(r.status).toBe("INSUFFICIENT")
        expect(r.candidates).toHaveLength(0)
    })

    it("К. адаптация сдвигает уверенность в пределах лимита и не выше потолка", () => {
        const id = "dog-play-invitation"
        expect(run("DOG", PLAY, "vet", { [id]: 0.05 }).candidates[0].confidence).toBeCloseTo(0.77)
        expect(run("DOG", PLAY, "vet", { [id]: 0.15 }).candidates[0].confidence).toBeCloseTo(0.87)
        expect(run("DOG", PLAY, "play", { [id]: 0.15 }).candidates[0].confidence).toBeCloseTo(0.9)
        // после сброса — снова базовое значение
        expect(run("DOG", PLAY, "vet", {}).candidates[0].confidence).toBeCloseTo(0.72)
    })
})
