// tests/rules.test.ts: целостность данных. Ловит опечатки в ключах, правила без источников,
// «мёртвые» кнопки-сигналы и изменение правил без повышения RULESET_VERSION.
import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import { CONTEXTS, RULE_BY_ID, RULES, RULESET_VERSION, SIGNALS, SPECIES } from "@/data/rules"

// Когда меняешь правила: повысь RULESET_VERSION и добавь сюда новую пару версия → хеш (хеш покажет упавший тест).
const KNOWN_HASHES: Record<string, string> = {
    "2026-12-09.1": "3e665354ada56faf",
}

describe("data/rules", () => {
    it("не меньше 3 видов, у каждого есть правила", () => {
        expect(SPECIES.length).toBeGreaterThanOrEqual(3)
        for (const sp of SPECIES) expect(RULES.filter((r) => r.species === sp).length, sp).toBeGreaterThan(0)
    })

    it("id правил уникальны и все есть в RULE_BY_ID", () => {
        const ids = RULES.map((r) => r.id)
        expect(new Set(ids).size).toBe(ids.length)
        for (const id of ids) expect(RULE_BY_ID[id]).toBeDefined()
    })

    it("у каждого правила есть хотя бы один источник", () => {
        for (const r of RULES) expect(r.sources.length, r.id).toBeGreaterThan(0)
    })

    it("каждый сигнал правила есть в списке сигналов ЕГО вида", () => {
        for (const r of RULES) {
            const allowed = new Set(SIGNALS[r.species].map((s) => s.key))
            for (const s of r.signals) expect(allowed.has(s.key), `${r.id}: ${s.key}`).toBe(true)
        }
    })

    it("каждая кнопка-сигнал используется хоть одним правилом своего вида", () => {
        for (const sp of SPECIES) {
            const used = new Set(RULES.filter((r) => r.species === sp).flatMap((r) => r.signals.map((s) => s.key)))
            for (const s of SIGNALS[sp]) expect(used.has(s.key), `${sp}: ${s.key}`).toBe(true)
        }
    })

    it("контексты в правилах существуют в CONTEXTS", () => {
        const keys = new Set(CONTEXTS.map((c) => c.key))
        for (const r of RULES) for (const c of r.contexts) expect(keys.has(c.context), `${r.id}: ${c.context}`).toBe(true)
    })

    it("веса REQUIRED + SUPPORTING в сумме дают 1", () => {
        for (const r of RULES) {
            const sum = r.signals.filter((s) => s.role !== "CONTRADICTING").reduce((a, s) => a + s.weight, 0)
            expect(sum, r.id).toBeCloseTo(1, 6)
        }
    })

    it("веса и множители в разумных пределах", () => {
        for (const r of RULES) {
            for (const s of r.signals) expect(s.weight > 0 && s.weight <= 1, `${r.id}: ${s.key}`).toBe(true)
            for (const c of r.contexts) expect(c.multiplier >= 0.5 && c.multiplier <= 1.5, `${r.id}: ${c.context}`).toBe(true)
        }
    })

    it("у каждого источника есть https-ссылка, или в note сказано, почему её нет", () => {
        for (const s of RULES.flatMap((r) => r.sources)) {
            if (s.url) expect(s.url, s.id).toMatch(/^https:\/\//)
            else expect(s.note, `${s.id}: нет url и нет пояснения`).toBeTruthy()
        }
    })

    it("один id источника = одна и та же цитата", () => {
        const seen = new Map<string, string>()
        for (const s of RULES.flatMap((r) => r.sources)) {
            if (seen.has(s.id)) expect(s.citation, s.id).toBe(seen.get(s.id))
            seen.set(s.id, s.citation)
        }
    })

    it("правила не менялись без повышения RULESET_VERSION", () => {
        const hash = createHash("sha256").update(JSON.stringify({ SPECIES, CONTEXTS, SIGNALS, RULES })).digest("hex").slice(0, 16)
        expect(KNOWN_HASHES[RULESET_VERSION], `Новый хеш для ${RULESET_VERSION}: ${hash}`).toBe(hash)
    })
})
