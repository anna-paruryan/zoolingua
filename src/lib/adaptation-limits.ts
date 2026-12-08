// Лимиты адаптации в одном месте: их показывает интерфейс (форма отзыва, Method, History),
// а tests/adaptation.more.test.ts проверяет, что lib/adaptation.ts считает по этим же числам.
// Лучше всего — импортировать их и в lib/adaptation.ts вместо чисел внутри applyFeedback.
export const ADAPTATION_LIMITS = {
    noSource: { step: 0.02, cap: 0.05 },
    withSource: { step: 0.05, cap: 0.15 },
} as const
