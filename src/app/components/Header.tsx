"use client"

import { RULESET_VERSION } from "@/data/rules"
import { IconScan } from "./icons"
import { Logo, VIEW_LABEL, type View } from "./ui"

type Props = { view: View; onView: (v: View) => void }

export default function Header({ view, onView }: Props) {
    function newReading() {
        onView("translator")
        requestAnimationFrame(() => document.getElementById("workbench")?.scrollIntoView({ behavior: "smooth", block: "start" }))
    }

    return (
        <header className="sticky top-0 z-30 border-b border-line bg-ink/80 backdrop-blur-md">
            <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
                {/* На телефоне логотип здесь, на компе — в левой колонке */}
                <Logo className="md:hidden" />
                <p className="font-display text-[15px] font-semibold tracking-tight">Zoolingua</p>
                <span className="h-4 w-px bg-line-strong" />
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">{VIEW_LABEL[view]}</p>

                <div className="ml-auto flex items-center gap-4">
                    <p className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted lg:flex">
                        <span className="h-1.5 w-1.5 rounded-full bg-calm shadow-[0_0_8px_var(--color-calm)]" />
                        Evidence-based · Rules v{RULESET_VERSION}
                    </p>
                    <button
                        onClick={newReading}
                        className="hidden items-center gap-2 rounded-md bg-accent px-3 py-1.5 text-[13px] font-medium text-ink transition hover:bg-accent/90 sm:flex"
                    >
                        <IconScan className="h-4 w-4" />
                        New reading
                    </button>
                </div>
            </div>
        </header>
    )
}
