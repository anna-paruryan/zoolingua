import { NextResponse } from "next/server"
import type { Prisma } from "@/generated/prisma/client"
import { analyze } from "@/lib/engine"
import { ALGORITHM_VERSION } from "@/lib/confidence"
import { db } from "@/lib/db"
import { getProfileId } from "@/lib/profile"

import type { Species } from "@/types"
import {CONTEXTS, RULE_BY_ID, RULES, RULESET_VERSION, SIGNALS, SPECIES} from "@/data/rules"

const json = (v: unknown) => v as Prisma.InputJsonValue
type Body = {
    species?: unknown
    signals?: unknown
    context?: unknown
    origins?: Record<string, unknown>
}
export async function POST(req: Request) {
    const body = (await req.json().catch(() => null)) as Body | null
    if (typeof body !== "object" || body === null) {
        return NextResponse.json({ error: "Invalid input" }, { status: 400 })
    }
    const species = body?.species as Species
    if (!SPECIES.includes(species)) return NextResponse.json({ error: "Choose an animal first." }, { status: 400 })

    // Species isolation: only that species' signal vocabulary is accepted.
    const allowed = new Set(SIGNALS[species].map((s) => s.key))
    const rawSignals = Array.isArray(body.signals) ? body.signals.filter((s): s is string => typeof s === "string") : []
    const signals = [...new Set(rawSignals)].filter((k) => allowed.has(k))
    if (signals.length === 0) return NextResponse.json({ error: "Select at least one signal." }, { status: 400 })

    const context = CONTEXTS.some((c) => c.key === body.context) ? (body.context as string) : null
    const origins = Object.fromEntries(
        signals.map((k) => [k, body.origins?.[k] === "LLM_CONFIRMED" ? "LLM_CONFIRMED" : "MANUAL"])
    )

    const profileId = await getProfileId()
    const rows = await db.adaptation.findMany({ where: { profileId } })
    const adaptation = Object.fromEntries(rows.map((r) => [r.ruleId, r.delta]))

    const analysis = analyze({ species, signals, context }, RULES.filter((r) => r.species === species), adaptation)
    const candidates = analysis.candidates.map((c) => ({ ...c, urgency: RULE_BY_ID[c.ruleId].urgency }))
    const output = { ...analysis, candidates }

    const log = await db.analysisLog.create({
        data: {
            profileId, species,
            input: json({ signals, context, origins }),
            output: json(output),
            adaptationSnapshot: json(adaptation),
            rulesetVersion: RULESET_VERSION,
            algorithmVersion: ALGORITHM_VERSION,
            llmUsed: Object.values(origins).includes("LLM_CONFIRMED"),
        },
    })
    return NextResponse.json({ ...output, analysisId: log.id, species, rulesetVersion: RULESET_VERSION, algorithmVersion: ALGORITHM_VERSION })
}