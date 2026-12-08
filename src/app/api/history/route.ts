import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getProfileId } from "@/lib/profile"
import { RULE_BY_ID } from "@/data/rules"

export async function GET() {
    const profileId = await getProfileId()

    const logs = await db.analysisLog.findMany({
        where: { profileId },
        orderBy: { createdAt: "desc" },
        take: 20,
    })

    const adaptations = await db.adaptation.findMany({
        where: { profileId },
        orderBy: { updatedAt: "desc" },
    })

    const history = logs.map((log) => {
        const input = log.input as unknown as { signals?: string[]; context?: string | null }
        const output = log.output as unknown as { status?: string; candidates?: { label?: string; confidence?: number }[] }
        return {
            id: log.id,
            createdAt: log.createdAt,
            species: log.species,
            signals: input.signals ?? [],
            context: input.context ?? null,
            status: output.status ?? "UNKNOWN",
            topLabel: output.candidates?.[0]?.label ?? null,
            topConfidence: output.candidates?.[0]?.confidence ?? null,
            rulesetVersion: log.rulesetVersion,
        }
    })

    const items = adaptations.map((a) => ({
        ruleId: a.ruleId,
        label: RULE_BY_ID[a.ruleId]?.label ?? a.ruleId,
        delta: a.delta,
        hasSourceBacked: a.hasSourceBacked ?? false,
    }))

    return NextResponse.json({ history, adaptations: items })
}