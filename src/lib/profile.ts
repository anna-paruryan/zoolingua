import { cookies } from "next/headers"
import { db } from "./db"

const COOKIE = "zl_profile"

/** Anonymous profile: uuid in an httpOnly cookie. Call only from route handlers. */
export async function getProfileId(): Promise<string> {
    const jar = await cookies()
    const existing = jar.get(COOKIE)?.value
    if (existing) {
        const found = await db.profile.findUnique({ where: { id: existing } })
        if (found) return found.id
    }
    const created = await db.profile.create({ data: {} })
    jar.set(COOKIE, created.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 })
    return created.id
}