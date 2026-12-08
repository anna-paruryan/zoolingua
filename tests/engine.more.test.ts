// tests/engine.more.test.ts: дополняет engine.test.ts. Вторая половина гоняет движок на НАСТОЯЩИХ правилах.
import { describe, expect, it } from "vitest"
import { analyze } from "@/lib/engine"
import { RULE_BY_ID, RULES, SPECIES } from "@/data/rules"
import type { RuleDTO, SourceDTO } from "@/types"

const src = (o: Partial<SourceDTO> = {}): SourceDTO => ({
    id: "s1", citation: "Test (2020). Test source.", level: "MODERATE", url: undefined, note: undefined, extrapolated: false, ...o,
})
const rule = (o: Partial<RuleDTO> = {}): RuleDTO => ({
    id: "r1", species: "DOG", label: "L", description: "d", limitations: "l", urgency: "CALM",
    signals: [
        { key: "a", role: "REQUIRED", weight: 1 },
        { key: "b", role: "SUPPORTING", weight: 1 },
        { key: "x", role: "CONTRADICTING", weight: 0.5 },
    ],
    contexts: [{ context: "vet", multiplier: 0.5 }],
    sources: [src()],
    ...o,
})
const input = (signals: string[], context: string | null = null) => ({ species: "DOG" as const, signals, context })

describe("engine: дополнительно", () => {
    it("слабые доказательства дают потолок ниже умеренных", () => {
        const weak = analyze(input(["a", "b"]), [rule({ sources: [src({ level: "WEAK" })] })])
        const moderate = analyze(input(["a", "b"]), [rule()])
        expect(weak.candidates[0]?.trace.ceiling ?? 0).toBeLessThan(moderate.candidates[0].trace.ceiling)
    })

    it("кандидаты отсортированы по убыванию уверенности", () => {
        const partial = rule({ id: "r2", signals: [{ key: "a", role: "REQUIRED", weight: 1 }, { key: "c", role: "SUPPORTING", weight: 1 }] })
        const r = analyze(input(["a", "b"]), [partial, rule()])
        const conf = r.candidates.map((c) => c.confidence)
        expect(conf).toEqual([...conf].sort((x, y) => y - x))
        expect(r.candidates[0].ruleId).toBe("r1")
    })

    it("одинаковый ввод даёт одинаковый результат (иначе старые логи не объяснить)", () => {
        const a = analyze(input(["a", "b"], "vet"), [rule()], { r1: 0.03 })
        const b = analyze(input(["a", "b"], "vet"), [rule()], { r1: 0.03 })
        expect(a).toEqual(b)
    })

    it("отрицательная адаптация не уводит уверенность ниже 0", () => {
        const r = analyze(input(["a", "b"]), [rule()], { r1: -5 })
        for (const c of r.candidates) expect(c.confidence).toBeGreaterThanOrEqual(0)
    })

    it("контекст, которого нет в правиле, ни на что не влияет", () => {
        const none = analyze(input(["a", "b"]), [rule()])
        const food = analyze(input(["a", "b"], "food"), [rule()])
        expect(food.candidates[0].confidence).toBeCloseTo(none.candidates[0].confidence)
        expect(food.candidates[0].trace.context).toBeNull()
    })

    it("отзывы не превращают «недостаточно данных» в ответ", () => {
        // без обязательного сигнала база ниже порога; поправка +0.15 подняла бы её выше
        expect(analyze(input(["b"]), [rule()]).status).toBe("INSUFFICIENT")
        expect(analyze(input(["b"]), [rule()], { r1: 0.15 }).status).toBe("INSUFFICIENT")
    })

    it("адаптация видна в trace и сдвигает уверенность", () => {
        const base = analyze(input(["a"]), [rule()])
        const adapted = analyze(input(["a"]), [rule()], { r1: 0.05 })
        expect(adapted.candidates[0].trace.adaptationDelta).toBeCloseTo(0.05)
        expect(adapted.candidates[0].confidence).toBeGreaterThan(base.candidates[0].confidence)
    })
})

describe("engine на настоящих правилах", () => {
    // Если одно из этих падает: правило никогда не сработает, даже если отметить все его сигналы.
    for (const r of RULES) {
        it(`${r.id} срабатывает на свои сигналы`, () => {
            const signals = r.signals.filter((s) => s.role !== "CONTRADICTING").map((s) => s.key)
            const res = analyze({ species: r.species, signals, context: null }, RULES.filter((x) => x.species === r.species), {})
            expect(["OK", "AMBIGUOUS"]).toContain(res.status)
            expect(res.candidates[0]?.ruleId).toBe(r.id)
        })
    }

    // Ключ orbital_tightening есть и у кошки, и у лошади. Роут фильтрует правила по виду,
    // но если analyze вызвать со всеми правилами, кошка не должна получить «боль лошади».
    // Упало? Добавь в начало analyze: rules = rules.filter((r) => r.species === input.species)
    it("правила другого вида не попадают в результат", () => {
        for (const sp of SPECIES) {
            const res = analyze({ species: sp, signals: ["orbital_tightening"], context: null }, RULES, {})
            for (const c of res.candidates) expect(RULE_BY_ID[c.ruleId].species).toBe(sp)
        }
    })
})
