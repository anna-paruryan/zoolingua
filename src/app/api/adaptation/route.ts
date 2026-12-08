import {NextResponse} from "next/server"
import {db} from "@/lib/db"
import {getProfileId} from "@/lib/profile"
import {RULE_BY_ID} from "@/data/rules"

export async function GET() {
    const profileId = await getProfileId()
    const [items, logs] = await Promise.all([
        db.adaptation.findMany({where: {profileId}, orderBy: {updatedAt: "desc"}}),
        db.adjustmentLog.findMany({where: {profileId}, orderBy: {createdAt: "desc"}, take: 10}),
    ])
    return NextResponse.json({
        items: items.filter((i) => i.delta !== 0 || i.hasSourceBacked)
            .map((i) => ({
                ruleId: i.ruleId,
                label: RULE_BY_ID[i.ruleId]?.label ?? i.ruleId,
                delta: i.delta,
                hasSourceBacked: i.hasSourceBacked
            })),
        logs: logs.map((l) => ({
            id: l.id, ruleId: l.ruleId, label: l.ruleId ? RULE_BY_ID[l.ruleId]?.label ?? l.ruleId : null,
            oldDelta: l.oldDelta, newDelta: l.newDelta, reason: l.reason, createdAt: l.createdAt.toISOString()
        })),
    })
}

/** Reset: base weights and sources never change, only the profile's deltas are cleared. History stays in the log. */
export async function DELETE() {
    const profileId = await getProfileId()
    await db.$transaction(async (tx) => {
        const rows = await tx.adaptation.findMany({where: {profileId}})
        if (rows.length === 0) return
        await tx.adjustmentLog.createMany({
            data: rows.map((r) => ({
                profileId,
                ruleId: r.ruleId,
                oldDelta: r.delta,
                newDelta: 0,
                reason: "RESET" as const
            })),
        })
        await tx.adaptation.deleteMany({where: {profileId}})
    })
    return NextResponse.json({ok: true})
}