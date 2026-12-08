import { NextResponse } from "next/server"
import { applyFeedback } from "@/lib/adaptation"
import { db } from "@/lib/db"
import { getProfileId } from "@/lib/profile"
import {RULE_BY_ID} from "@/data/rules";


function validUrl(v: unknown): string | null {
    if (typeof v !== "string" || !v.trim()) return null
    try {
        const u = new URL(v.trim())
        return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null
    } catch { return null }
}

export async function POST(req: Request) {
    const b = await req.json().catch(() => null)
    const verdict = b?.verdict
    if ((verdict !== "AGREE" && verdict !== "DISAGREE") || !RULE_BY_ID[b?.ruleId])
        return NextResponse.json({ error: "Invalid feedback." }, { status: 400 })

    const profileId = await getProfileId()
    const log = await db.analysisLog.findFirst({ where: { id: String(b.analysisId), profileId } })
    const shown = (log?.output as { candidates?: { ruleId: string }[] } | undefined)?.candidates ?? []
    if (!log || !shown.some((c) => c.ruleId === b.ruleId))
        return NextResponse.json({ error: "That reading was not part of this analysis." }, { status: 400 })

    const evidenceUrl = validUrl(b.evidenceUrl)
    const comment = typeof b.comment === "string" ? b.comment.slice(0, 500) : null

    const result = await db.$transaction(async (tx) => {
        const cur = await tx.adaptation.findUnique({ where: { profileId_ruleId: { profileId, ruleId: b.ruleId } } })
        const state = { delta: cur?.delta ?? 0, hasSourceBacked: cur?.hasSourceBacked ?? false }
        const next = applyFeedback(state, verdict, evidenceUrl !== null)
        await tx.adaptation.upsert({
            where: { profileId_ruleId: { profileId, ruleId: b.ruleId } },
            create: { profileId, ruleId: b.ruleId, delta: next.delta, hasSourceBacked: next.hasSourceBacked },
            update: { delta: next.delta, hasSourceBacked: next.hasSourceBacked },
        })
        const fb = await tx.feedback.create({
            data: { profileId, analysisLogId: log.id, ruleId: b.ruleId, verdict, comment, evidenceUrl, appliedDelta: next.applied },
        })
        await tx.adjustmentLog.create({
            data: { profileId, ruleId: b.ruleId, oldDelta: state.delta, newDelta: next.delta,
                reason: verdict === "AGREE" ? "FEEDBACK_AGREE" : "FEEDBACK_DISAGREE", feedbackId: fb.id },
        })
        return { ...next, withSource: evidenceUrl !== null }
    })
    return NextResponse.json(result)
}