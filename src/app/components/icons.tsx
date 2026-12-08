// Простые линейные иконки без зависимостей (stroke = currentColor)
type P = { className?: string }

function Svg({ className = "h-4 w-4", children }: P & { children: React.ReactNode }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            {children}
        </svg>
    )
}

export const IconScan = (p: P) => (
    <Svg {...p}>
        <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
    </Svg>
)

export const IconClock = (p: P) => (
    <Svg {...p}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
    </Svg>
)

export const IconBook = (p: P) => (
    <Svg {...p}>
        <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
        <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6M9 10.5h4" />
    </Svg>
)

export const IconPaw = (p: P) => (
    <Svg {...p}>
        <path d="M8.5 15.5c0-2.2 1.6-4 3.5-4s3.5 1.8 3.5 4-1.6 3.5-3.5 3.5-3.5-1.3-3.5-3.5z" />
        <circle cx="6" cy="10" r="1.6" />
        <circle cx="9.5" cy="6.2" r="1.6" />
        <circle cx="14.5" cy="6.2" r="1.6" />
        <circle cx="18" cy="10" r="1.6" />
    </Svg>
)

export const IconArrow = (p: P) => (
    <Svg {...p}>
        <path d="M5 12h14M13 6l6 6-6 6" />
    </Svg>
)

export const IconExternal = (p: P) => (
    <Svg {...p}>
        <path d="M7 17 17 7M9 7h8v8" />
    </Svg>
)

export const IconCheck = (p: P) => (
    <Svg {...p}>
        <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
)

export const IconX = (p: P) => (
    <Svg {...p}>
        <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </Svg>
)

export const IconAlert = (p: P) => (
    <Svg {...p}>
        <path d="M12 3.5 21 19.5H3z" />
        <path d="M12 10v4M12 17h.01" />
    </Svg>
)

export const IconInfo = (p: P) => (
    <Svg {...p}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 11v5M12 8h.01" />
    </Svg>
)

export const IconSpark = (p: P) => (
    <Svg {...p}>
        <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" />
    </Svg>
)

export const IconReset = (p: P) => (
    <Svg {...p}>
        <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
        <path d="M4 4v4.5h4.5" />
    </Svg>
)

export const IconMinus = (p: P) => (
    <Svg {...p}>
        <path d="M6 12h12" />
    </Svg>
)
