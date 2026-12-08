// tests/adaptation.more.test.ts: дополняет adaptation.test.ts.
// Главное: числа, которые видит пользователь (lib/adaptation-limits.ts), совпадают с логикой.
import { describe, expect, it } from "vitest"
import { applyFeedback } from "@/lib/adaptation"
import { ADAPTATION_LIMITS as L } from "@/lib/adaptation-limits"

const zero = { delta: 0, hasSourceBacked: false }
const repeat = (n: number, verdict: "AGREE" | "DISAGREE", withSource: boolean) => {
    let s = zero
    for (let i = 0; i < n; i++) s = applyFeedback(s, verdict, withSource)
    return s
}

describe("adaptation: лимиты совпадают с тем, что показано в интерфейсе", () => {
    it("шаг и лимит без источника", () => {
        expect(applyFeedback(zero, "AGREE", false).delta).toBeCloseTo(L.noSource.step)
        expect(repeat(10, "AGREE", false).delta).toBeCloseTo(L.noSource.cap)
    })

    it("шаг и лимит с источником", () => {
        expect(applyFeedback(zero, "AGREE", true).delta).toBeCloseTo(L.withSource.step)
        expect(repeat(10, "AGREE", true).delta).toBeCloseTo(L.withSource.cap)
    })

    it("DISAGREE упирается в отрицательный лимит", () => {
        expect(repeat(10, "DISAGREE", false).delta).toBeCloseTo(-L.noSource.cap)
        expect(repeat(10, "DISAGREE", true).delta).toBeCloseTo(-L.withSource.cap)
    })
})

describe("adaptation: applied (его показывает форма отзыва)", () => {
    it("на лимите шаг не применяется: applied = 0", () => {
        const s = applyFeedback({ delta: L.noSource.cap, hasSourceBacked: false }, "AGREE", false)
        expect(s.delta).toBeCloseTo(L.noSource.cap)
        expect(s.applied).toBeCloseTo(0)
    })

    it("applied равен фактическому сдвигу, если шаг упёрся в лимит", () => {
        const s = applyFeedback({ delta: 0.04, hasSourceBacked: false }, "AGREE", false)
        expect(s.delta).toBeCloseTo(0.05)
        expect(s.applied).toBeCloseTo(0.01)
    })
})

describe("adaptation: поведение", () => {
    it("смена мнения: после +0.05 отзыв DISAGREE без источника даёт +0.03", () => {
        const s = applyFeedback({ delta: 0.05, hasSourceBacked: false }, "DISAGREE", false)
        expect(s.delta).toBeCloseTo(0.03)
    })

    // Так написано в schema.prisma: «хоть один отзыв с источником расширяет лимит».
    // Если задумано иначе (лимит зависит только от текущего отзыва) — поменяй ожидание.
    it("после отзыва с источником лимит остаётся расширенным, а шаг без источника маленький", () => {
        const s = applyFeedback({ delta: 0.05, hasSourceBacked: true }, "AGREE", false)
        expect(s.delta).toBeCloseTo(0.07)
        expect(s.hasSourceBacked).toBe(true)
    })

    it("не меняет входной объект", () => {
        const input = { delta: 0.02, hasSourceBacked: false }
        applyFeedback(input, "AGREE", true)
        expect(input).toEqual({ delta: 0.02, hasSourceBacked: false })
    })
})
