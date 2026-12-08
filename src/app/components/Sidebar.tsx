"use client"

import { IconBook, IconClock, IconScan } from "./icons"
import { Logo, type View } from "./ui"

const ITEMS: { key: View; label: string; Icon: typeof IconScan }[] = [
    { key: "translator", label: "Read", Icon: IconScan },
    { key: "history", label: "History", Icon: IconClock },
    { key: "method", label: "Method", Icon: IconBook },
]

type Props = { view: View; onView: (v: View) => void }

export default function Sidebar({ view, onView }: Props) {
    const go = (v: View) => {
        onView(v)
        window.scrollTo({ top: 0 })
    }

    return (
        <>
            {/* Компьютер: узкая колонка иконок слева */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col border-r border-line bg-ink md:flex">
                <div className="grid h-14 place-items-center border-b border-line">
                    <Logo />
                </div>
                <nav className="flex flex-col gap-1 p-2" aria-label="Main">
                    {ITEMS.map(({ key, label, Icon }) => {
                        const active = view === key
                        return (
                            <button
                                key={key}
                                onClick={() => go(key)}
                                aria-current={active ? "page" : undefined}
                                className={`relative flex flex-col items-center gap-1.5 rounded-lg py-2.5 font-mono text-[9px] uppercase tracking-[0.14em] transition ${
                                    active ? "bg-raised text-accent" : "text-dim hover:bg-raised/60 hover:text-fg"
                                }`}
                            >
                                {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-r bg-accent" />}
                                <Icon className="h-[18px] w-[18px]" />
                                {label}
                            </button>
                        )
                    })}
                </nav>
                <p className="mt-auto border-t border-line px-1 py-3 text-center font-mono text-[8px] uppercase leading-relaxed tracking-[0.14em] text-dim">
                    Evidence
                    <br />
                    engine
                </p>
            </aside>

            {/* Телефон: нижняя панель навигации */}
            <nav
                aria-label="Main"
                className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
            >
                {ITEMS.map(({ key, label, Icon }) => {
                    const active = view === key
                    return (
                        <button
                            key={key}
                            onClick={() => go(key)}
                            aria-current={active ? "page" : undefined}
                            className={`flex flex-col items-center gap-1 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
                                active ? "text-accent" : "text-dim"
                            }`}
                        >
                            <Icon className="h-5 w-5" />
                            {label}
                        </button>
                    )
                })}
            </nav>
        </>
    )
}
