// Демо-режим разбора текста без Groq: простое совпадение по ключевым фразам.
// Включается GROQ_DEMO=1, когда GROQ_API_KEY не задан. Это не языковая модель:
// фразы ниже — примеры того, как люди описывают сигнал, на английском и русском.
// tests/extract.test.ts проверяет, что здесь только ключи из SIGNALS своего вида.
import { SIGNALS } from "@/data/rules"
import type { Species } from "@/types"

export const DEMO_PHRASES: Record<Species, Record<string, string[]>> = {
    DOG: {
        play_bow: ["play bow", "front legs down", "front down", "bum up", "butt up", "rear up", "передние лапы вниз", "попа вверх", "поклон"],
        bouncy_movement: ["bounc", "jumping around", "jumped around", "prancing", "прыга", "скач"],
        loose_body: ["loose", "wiggl", "всем телом", "расслабленное тело"],
        stiff_body: ["stiff", "frozen", "freez", "rigid", "замер", "застыл", "напряжён", "напряжен"],
        lip_lick: ["lick", "облиз", "лижет губы"],
        yawn: ["yawn", "зева"],
        turn_head_away: ["turns his head", "turned his head", "turning head", "turns head", "looks away", "looking away", "head away", "отворачива", "отвернул"],
        low_body: ["crouch", "lowered", "low to the ground", "пригну", "присел", "прижался к земле"],
        paw_lift: ["paw up", "lifts a paw", "lifted a paw", "lifting a paw", "one paw", "поднял лапу", "поднимает лапу"],
        tail_wag_right: ["wag to the right", "wags to the right", "wagging to the right", "виляет вправо", "хвост вправо"],
        tail_wag_left: ["wag to the left", "wags to the left", "wagging to the left", "виляет влево", "хвост влево"],
        relaxed_face: ["relaxed face", "soft face", "relaxed mouth", "open mouth", "спокойная морда", "расслабленная морда"],
    },
    CAT: {
        tail_up: ["tail up", "tail upright", "tail straight up", "хвост трубой", "хвост вверх"],
        approach_calmly: ["walks up", "walked up", "comes up", "came up", "approach", "подошл", "подходит"],
        flattened_ears: ["ears flat", "flattened ears", "ears back", "прижал уши", "уши прижаты"],
        slow_blink: ["slow blink", "blinks slowly", "blinked slowly", "half-closed", "медленно моргает", "медленно моргнул"],
        relaxed_body: ["relaxed", "лежит спокойно", "расслаблен"],
        orbital_tightening: ["squint", "tight eyes", "eyes tight", "щурится", "прищур"],
        ears_flattened_out: ["ears out", "ears sideways", "ears turned out", "уши в стороны"],
        muzzle_tension: ["tense muzzle", "tense mouth", "напряжённая морда", "напряженная морда"],
        hunched_posture: ["hunch", "сгорбил", "сгорблен"],
        purr: ["purr", "мурлы", "мурчит"],
        purr_high_pitch: ["high pitch", "high-pitched", "cry-like", "crying purr", "плачущ", "высоким"],
    },
    HORSE: {
        ears_forward: ["ears forward", "ears pointing forward", "ears pricked", "уши вперёд", "уши вперед"],
        head_raised: ["head up", "head raised", "head high", "поднял голову", "голова поднята"],
        ears_pinned_back: ["ears pinned", "pinned back", "ears flat back", "прижал уши", "уши прижаты"],
        tail_swishing: ["swish", "хлещет хвостом", "машет хвостом"],
        ears_stiff_backward: ["ears stiff", "stiff ears", "ears held back", "уши назад"],
        orbital_tightening: ["squint", "tight eyelids", "щурится", "прищур"],
        tension_above_eye: ["above the eye", "над глазом", "над глазами"],
        strained_chewing_muscles: ["chewing muscle", "tense jaw", "jaw tense", "жевательные мышцы", "челюсть напряжена"],
        flattened_nostrils: ["nostril", "ноздри"],
    },
}

/** Ключи сигналов, чьи фразы встречаются в тексте, в порядке списка сигналов вида. */
export function demoExtract(species: Species, text: string): string[] {
    const t = text.toLowerCase()
    const phrases = DEMO_PHRASES[species]
    return SIGNALS[species].map((s) => s.key).filter((k) => (phrases[k] ?? []).some((p) => t.includes(p)))
}
