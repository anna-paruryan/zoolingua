//tests/adaptation.test.ts
import { describe, expect, it } from "vitest"
import { applyFeedback } from "@/lib/adaptation"

describe("adaptation", () => {
    it("без источника шаг 0.02, лимит 0.05", () => {
        let s = { delta: 0, hasSourceBacked: false }
        for (let i = 0; i < 10; i++) s = applyFeedback(s, "AGREE", false)
        expect(s.delta).toBe(0.05)
    })
    it("с источником шаг 0.05, лимит 0.15", () => {
        let s = { delta: 0, hasSourceBacked: false }
        for (let i = 0; i < 10; i++) s = applyFeedback(s, "AGREE", true)
        expect(s.delta).toBe(0.15)
        expect(s.hasSourceBacked).toBe(true)
    })
    it("DISAGREE уменьшает дельту", () => {
        expect(applyFeedback({ delta: 0, hasSourceBacked: false }, "DISAGREE", false).delta).toBe(-0.02)
    })
})