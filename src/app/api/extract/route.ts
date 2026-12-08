//src/app/api/extract/route.ts
import { NextResponse } from "next/server"
import { SIGNALS, SPECIES } from "@/data/rules"
import type { Species } from "@/types"

/** Groq only maps free text to a fixed signal list. It never interprets or scores: the rule engine does that. */
type Body = {
    species?: unknown
    text?: unknown
}
export async function POST(req: Request) {
    const b = (await req.json().catch(() => null)) as Body | null
    const species = b?.species as Species
    const text = typeof b?.text === "string" ? b.text.trim().slice(0, 600) : ""
    if (!SPECIES.includes(species) || !text) return NextResponse.json({ error: "Choose an animal and describe what you see." }, { status: 400 })
    if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: "Text matching is unavailable. Pick signals manually." }, { status: 503 })

    const list = SIGNALS[species]
    try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${process.env.GROQ_API_KEY}` },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                temperature: 0,
                response_format: { type: "json_object" },
                messages: [
                    { role: "system", content:
                            'Map an owner\'s description of animal behaviour to a fixed list of observable signals. Use only keys from the list. Include a key only if the text explicitly describes it. Do not infer emotions or add signals. Reply as JSON: {"signals": ["key", ...]}.' },
                    { role: "user", content: JSON.stringify({ species, allowed: list, text }) },
                ],
            }),
        })
        if (!res.ok) throw new Error(String(res.status))
        const data = await res.json()
        const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? "{}")
        const allowed = new Set(list.map((s) => s.key))
        const signals = (Array.isArray(parsed.signals) ? parsed.signals : []).filter((k: unknown): k is string => typeof k === "string" && allowed.has(k))
        return NextResponse.json({ signals: [...new Set(signals)] })
    } catch {
        return NextResponse.json({ error: "Could not match the text. Pick signals manually." }, { status: 502 })
    }
}