// tests/extract.test.ts: роут Groq. Сеть не нужна: fetch подменяется.
// Проверяет главное обещание: модель только выбирает ключи из списка, всё лишнее отбрасывается.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Ошибки Groq роут пишет в console.error: в тестах это ожидаемо, не засоряем вывод
vi.spyOn(console, "error").mockImplementation(() => {})
import { POST } from "@/app/api/extract/route"
import { SIGNALS, SPECIES } from "@/data/rules"
import { DEMO_PHRASES } from "@/data/extract-demo"

const req = (body: unknown) =>
    new Request("http://localhost/api/extract", { method: "POST", body: JSON.stringify(body) })

const groqReply = (content: unknown) =>
    new Response(JSON.stringify({ choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }] }), {
        status: 200,
    })

function mockGroq(reply: () => Response) {
    const f = vi.fn(async (_url: string, _init?: RequestInit) => reply())
    vi.stubGlobal("fetch", f)
    return f
}

describe("/api/extract (Groq)", () => {
    beforeEach(() => {
        process.env.GROQ_API_KEY = "test-key"
    })
    afterEach(() => {
        vi.unstubAllGlobals()
        delete process.env.GROQ_API_KEY
        delete process.env.GROQ_DEMO
        delete process.env.GROQ_MODEL
    })

    it("оставляет только ключи этого вида: выдуманные, чужие и повторы отбрасываются", async () => {
        mockGroq(() => groqReply({ signals: ["play_bow", "made_up", "play_bow", "tail_up", 42] }))
        const res = await POST(req({ species: "DOG", text: "front down, rear up" }))
        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ signals: ["play_bow"] })
    })

    it("отправляет в Groq только список сигналов выбранного вида и temperature 0", async () => {
        const f = mockGroq(() => groqReply({ signals: [] }))
        await POST(req({ species: "CAT", text: "slow blink" }))
        const body = JSON.parse(String(f.mock.calls[0][1]?.body))
        expect(body.temperature).toBe(0)
        expect(body.model).toBe("openai/gpt-oss-120b")
        const user = JSON.parse(body.messages[1].content)
        expect(user.allowed.map((s: { key: string }) => s.key)).toEqual(SIGNALS.CAT.map((s) => s.key))
    })

    it("обрезает текст до 600 символов", async () => {
        const f = mockGroq(() => groqReply({ signals: [] }))
        await POST(req({ species: "DOG", text: "a".repeat(2000) }))
        const user = JSON.parse(JSON.parse(String(f.mock.calls[0][1]?.body)).messages[1].content)
        expect(user.text.length).toBe(600)
    })

    it("без ключа: 503, Groq не вызывается", async () => {
        delete process.env.GROQ_API_KEY
        const f = mockGroq(() => groqReply({ signals: [] }))
        const res = await POST(req({ species: "DOG", text: "bow" }))
        expect(res.status).toBe(503)
        expect(f).not.toHaveBeenCalled()
    })

    it("ошибка Groq: 502 с понятным сообщением", async () => {
        mockGroq(() => new Response("rate limited", { status: 429 }))
        const res = await POST(req({ species: "DOG", text: "bow" }))
        expect(res.status).toBe(502)
        expect((await res.json()).error).toMatch(/manually/i)
    })

    it("модель вернула не JSON: 502, а не падение", async () => {
        mockGroq(() => groqReply("sure! the dog is playing"))
        const res = await POST(req({ species: "DOG", text: "bow" }))
        expect(res.status).toBe(502)
    })

    it("неизвестный вид или пустой текст: 400", async () => {
        const f = mockGroq(() => groqReply({ signals: [] }))
        expect((await POST(req({ species: "FISH", text: "bow" }))).status).toBe(400)
        expect((await POST(req({ species: "DOG", text: "   " }))).status).toBe(400)
        expect(f).not.toHaveBeenCalled()
    })

    it("демо-режим без ключа: ключевые фразы, без запроса в Groq", async () => {
        delete process.env.GROQ_API_KEY
        process.env.GROQ_DEMO = "1"
        const f = mockGroq(() => groqReply({ signals: [] }))
        const res = await POST(req({ species: "DOG", text: "Front legs down, bum up, bouncing around" }))
        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ signals: ["play_bow", "bouncy_movement"], demo: true })
        expect(f).not.toHaveBeenCalled()
    })

    it("с ключом демо-режим игнорируется: идёт настоящий запрос", async () => {
        process.env.GROQ_DEMO = "1"
        const f = mockGroq(() => groqReply({ signals: ["play_bow"] }))
        const res = await POST(req({ species: "DOG", text: "bow" }))
        expect(await res.json()).toEqual({ signals: ["play_bow"] })
        expect(f).toHaveBeenCalledOnce()
    })

    it("фразы демо-режима ссылаются только на сигналы своего вида", () => {
        for (const sp of SPECIES) {
            const allowed = new Set(SIGNALS[sp].map((s) => s.key))
            for (const k of Object.keys(DEMO_PHRASES[sp])) expect(allowed.has(k), `${sp}: ${k}`).toBe(true)
        }
    })

    it("модель можно поменять переменной GROQ_MODEL", async () => {
        process.env.GROQ_MODEL = "qwen/qwen3.6-27b"
        const f = mockGroq(() => groqReply({ signals: [] }))
        await POST(req({ species: "DOG", text: "bow" }))
        expect(JSON.parse(String(f.mock.calls[0][1]?.body)).model).toBe("qwen/qwen3.6-27b")
    })
})
