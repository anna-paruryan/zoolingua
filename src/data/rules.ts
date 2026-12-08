import type {RuleDTO, Species, SourceDTO} from "@/types"

// Версию повышать при ЛЮБОМ изменении правил или источников: она пишется в каждый AnalysisLog,
// и по ней проверяющий понимает, на каких данных был сделан старый анализ.
export const RULESET_VERSION = "2026-12-09.1"
export const SPECIES: Species[] = ["DOG", "CAT", "HORSE"]
export const SPECIES_LABEL: Record<Species, string> = {DOG: "Dog", CAT: "Cat", HORSE: "Horse"}

export const CONTEXTS = [
    {key: "greeting", label: "Greeting a person"},
    {key: "play", label: "Playing"},
    {key: "vet", label: "At the vet / handling"},
    {key: "unfamiliar_person", label: "Unfamiliar person nearby"},
    {key: "food", label: "Around food"},
    {key: "resting", label: "Resting"},
]

type Sig = { key: string; label: string }
export const SIGNALS: Record<Species, Sig[]> = {
    DOG: [
        {key: "play_bow", label: "Play bow (front down, rear up)"},
        {key: "bouncy_movement", label: "Bouncy, exaggerated movement"},
        {key: "loose_body", label: "Loose, wiggly body"},
        {key: "stiff_body", label: "Stiff, frozen body"},
        {key: "lip_lick", label: "Licking lips (no food)"},
        {key: "yawn", label: "Yawning (not tired)"},
        {key: "turn_head_away", label: "Turning head away"},
        {key: "low_body", label: "Body lowered / crouched"},
        {key: "paw_lift", label: "Lifting one paw"},
        {key: "tail_wag_right", label: "Tail wag biased to the right"},
        {key: "tail_wag_left", label: "Tail wag biased to the left"},
        {key: "relaxed_face", label: "Relaxed face and mouth"},
    ],
    CAT: [
        {key: "tail_up", label: "Tail held upright"},
        {key: "approach_calmly", label: "Walks up calmly"},
        {key: "flattened_ears", label: "Ears flattened"},
        {key: "slow_blink", label: "Slow blink / half-closed eyes"},
        {key: "relaxed_body", label: "Relaxed body"},
        {key: "orbital_tightening", label: "Squinting, tight eyes"},
        {key: "ears_flattened_out", label: "Ears flattened and turned outward"},
        {key: "muzzle_tension", label: "Tense muzzle"},
        {key: "hunched_posture", label: "Hunched posture"},
        {key: "purr", label: "Purring"},
        {key: "purr_high_pitch", label: "Purr with a high, cry-like pitch"},
    ],
    HORSE: [
        {key: "ears_forward", label: "Ears pointing forward"},
        {key: "head_raised", label: "Head raised, alert"},
        {key: "ears_pinned_back", label: "Ears pinned flat back"},
        {key: "tail_swishing", label: "Tail swishing sharply"},
        {key: "ears_stiff_backward", label: "Ears stiff, held backward"},
        {key: "orbital_tightening", label: "Tight eyelids / squinting"},
        {key: "tension_above_eye", label: "Tension above the eye"},
        {key: "strained_chewing_muscles", label: "Strained chewing muscles"},
        {key: "flattened_nostrils", label: "Strained, flattened nostrils"},
    ],
}
export const signalLabel = (sp: Species, key: string) =>
    SIGNALS[sp].find((s) => s.key === key)?.label ?? key

const src = (id: string, citation: string, level: SourceDTO["level"], url?: string, note?: string): SourceDTO =>
    ({id, citation, level, url, note, extrapolated: false})

/** Источник применён шире, чем было изучено (другой адресат, другая причина). Движок снижает потолок уверенности. */
const extrapolated = (s: SourceDTO, note: string): SourceDTO => ({...s, extrapolated: true, note})

// Все DOI сверены с Crossref 2026-12-09
const S = {
    quaranta: src("quaranta2007", "Quaranta, Siniscalchi & Vallortigara (2007). Asymmetric tail-wagging responses by dogs to different emotive stimuli. Current Biology 17(6), R199–R201.", "MODERATE", "https://doi.org/10.1016/j.cub.2007.02.008", "Small experimental sample."),
    siniscalchi: src("siniscalchi2013", "Siniscalchi, Lusito, Vallortigara & Quaranta (2013). Seeing left- or right-asymmetric tail wagging produces different emotional responses in dogs. Current Biology 23(22), 2279–2282.", "MODERATE", "https://doi.org/10.1016/j.cub.2013.09.027"),
    beerda: src("beerda1997", "Beerda et al. (1997). Manifestations of chronic and acute stress in dogs. Applied Animal Behaviour Science 52(3–4), 307–319.", "MODERATE", "https://doi.org/10.1016/S0168-1591(96)01131-8"),
    mariti: src("mariti2017", "Mariti et al. (2017). Analysis of the intraspecific visual communication in the domestic dog (Canis familiaris): a pilot study on the case of calming signals. Journal of Veterinary Behavior 18, 49–55.", "WEAK", "https://doi.org/10.1016/j.jveb.2016.12.009", "Pilot study. A corrigendum was published: doi.org/10.1016/j.jveb.2017.10.001"),
    bekoff: src("bekoff1995", "Bekoff (1995). Play signals as punctuation: the structure of social play in canids. Behaviour 132(5–6), 419–429.", "MODERATE", "https://doi.org/10.1163/156853995X00649"),
    cafazzo: src("cafazzo2009", "Cafazzo & Natoli (2009). The social function of tail up in the domestic cat (Felis silvestris catus). Behavioural Processes 80(1), 60–66.", "MODERATE", "https://doi.org/10.1016/j.beproc.2008.09.008"),
    humphrey: src("humphrey2020", "Humphrey, Proops, Forman, Spooner & McComb (2020). The role of cat eye narrowing movements in cat–human communication. Scientific Reports 10, 16503.", "MODERATE", "https://doi.org/10.1038/s41598-020-73426-0"),
    evangelista: src("evangelista2019", "Evangelista et al. (2019). Facial expressions of pain in cats: the development and validation of a Feline Grimace Scale. Scientific Reports 9, 19128.", "MODERATE", "https://doi.org/10.1038/s41598-019-55693-8"),
    mccomb: src("mccomb2009", "McComb, Taylor, Wilson & Charlton (2009). The cry embedded within the purr. Current Biology 19(13), R507–R508.", "MODERATE", "https://doi.org/10.1016/j.cub.2009.05.033"),
    dallacosta: src("dallacosta2014", "Dalla Costa et al. (2014). Development of the Horse Grimace Scale (HGS) as a pain assessment tool in horses undergoing routine castration. PLoS ONE 9(3), e92281.", "MODERATE", "https://doi.org/10.1371/journal.pone.0092281"),
    wathan: src("wathan2014", "Wathan & McComb (2014). The eyes and ears are visual indicators of attention in domestic horses. Current Biology 24(15), R677–R679.", "MODERATE", "https://doi.org/10.1016/j.cub.2014.06.023"),
    waring: src("waring2003", "Waring (2003). Horse Behavior, 2nd ed. Noyes Publications / William Andrew.", "WEAK", undefined, "Textbook description, not an experiment. A book, so no DOI."),
}

const ctx = (context: string, multiplier: number) => ({context, multiplier})

export const RULES: RuleDTO[] = [
    // ---- DOG
    {
        id: "dog-play-invitation", species: "DOG", label: "Invitation to play", urgency: "CALM",
        description: "A play bow with loose, bouncy movement usually signals that what follows is play.",
        limitations: "Applies to dog–dog play; with people and in tense settings it is less certain.",
        signals: [
            {key: "play_bow", role: "REQUIRED", weight: 0.5},
            {key: "bouncy_movement", role: "SUPPORTING", weight: 0.3},
            {key: "loose_body", role: "SUPPORTING", weight: 0.2},
            {key: "stiff_body", role: "CONTRADICTING", weight: 0.4},
        ],
        contexts: [ctx("play", 1.1), ctx("vet", 0.8)], sources: [S.bekoff],
    },
    {
        id: "dog-stress-appeasement", species: "DOG", label: "Stress or appeasement", urgency: "WATCH",
        description: "Lip licking, yawning, head turning and a lowered body, together, are linked to stress or to calming a tense situation.",
        limitations: "Each cue alone also occurs with thirst, tiredness or itching. Needs several cues.",
        signals: [
            {key: "lip_lick", role: "SUPPORTING", weight: 0.3},
            {key: "yawn", role: "SUPPORTING", weight: 0.2},
            {key: "turn_head_away", role: "SUPPORTING", weight: 0.25},
            {key: "low_body", role: "SUPPORTING", weight: 0.15},
            {key: "paw_lift", role: "SUPPORTING", weight: 0.1},
            {key: "play_bow", role: "CONTRADICTING", weight: 0.3},
        ],
        contexts: [ctx("vet", 1.1), ctx("unfamiliar_person", 1.1), ctx("play", 0.7)], sources: [S.beerda, S.mariti],
    },
    {
        id: "dog-wag-right", species: "DOG", label: "Wag biased right: approach, positive arousal", urgency: "CALM",
        description: "Wagging weighted to the right side of the body accompanied approach-type stimuli in experiments.",
        limitations: "Describes emotional lean, not what the dog will do. Hard to see without video.",
        signals: [
            {key: "tail_wag_right", role: "REQUIRED", weight: 0.6},
            {key: "relaxed_face", role: "SUPPORTING", weight: 0.4},
        ],
        contexts: [ctx("greeting", 1.1)], sources: [S.quaranta, S.siniscalchi],
    },
    {
        id: "dog-wag-left", species: "DOG", label: "Wag biased left: wariness, withdrawal", urgency: "WATCH",
        description: "Wagging weighted to the left side appeared with stimuli the dogs tended to avoid.",
        limitations: "A wagging tail does not mean a friendly dog. Judge the whole body.",
        signals: [
            {key: "tail_wag_left", role: "REQUIRED", weight: 0.6},
            {key: "turn_head_away", role: "SUPPORTING", weight: 0.2},
            {key: "low_body", role: "SUPPORTING", weight: 0.2},
        ],
        contexts: [ctx("unfamiliar_person", 1.1)], sources: [S.quaranta, S.siniscalchi],
    },
    // ---- CAT
    {
        id: "cat-tail-up", species: "CAT", label: "Friendly approach", urgency: "CALM",
        description: "An upright tail is used when approaching familiar, friendly cats and people.",
        limitations: "Studied in colony cats toward other cats; applies to people by analogy only.",
        signals: [
            {key: "tail_up", role: "REQUIRED", weight: 0.6},
            {key: "approach_calmly", role: "SUPPORTING", weight: 0.4},
            {key: "flattened_ears", role: "CONTRADICTING", weight: 0.4},
        ],
        contexts: [ctx("greeting", 1.1)],
        sources: [extrapolated(S.cafazzo, "Studied cat-to-cat in a colony; applied to people by analogy.")],
    },
    {
        id: "cat-slow-blink", species: "CAT", label: "Relaxed, positive signal toward you", urgency: "CALM",
        description: "Slow blinks were associated with positive interaction between cats and humans.",
        limitations: "Small study; a slow blink is not a guarantee the cat wants contact.",
        signals: [
            {key: "slow_blink", role: "REQUIRED", weight: 0.7},
            {key: "relaxed_body", role: "SUPPORTING", weight: 0.3},
        ],
        contexts: [ctx("resting", 1.1)], sources: [S.humphrey],
    },
    {
        id: "cat-pain", species: "CAT", label: "Possible pain", urgency: "WARNING",
        description: "Tight eyes, flattened outward ears, tense muzzle and a hunched posture match the Feline Grimace Scale for pain.",
        limitations: "Not a diagnosis. If you see this, contact a vet.",
        signals: [
            {key: "orbital_tightening", role: "SUPPORTING", weight: 0.3},
            {key: "ears_flattened_out", role: "SUPPORTING", weight: 0.25},
            {key: "muzzle_tension", role: "SUPPORTING", weight: 0.25},
            {key: "hunched_posture", role: "SUPPORTING", weight: 0.2},
        ],
        contexts: [ctx("vet", 1.1), ctx("resting", 1.1)], sources: [S.evangelista],
    },
    {
        id: "cat-solicitation-purr", species: "CAT", label: "Purring to ask for something", urgency: "CALM",
        description: "A purr with a higher, cry-like element was rated more urgent and was used to solicit food.",
        limitations: "Purring also occurs when content or in pain. The high-pitched element is what points to a request.",
        signals: [
            {key: "purr", role: "REQUIRED", weight: 0.4},
            {key: "purr_high_pitch", role: "SUPPORTING", weight: 0.6},
        ],
        contexts: [ctx("food", 1.15)], sources: [S.mccomb],
    },
    // ---- HORSE
    {
        id: "horse-attention", species: "HORSE", label: "Attention directed forward", urgency: "CALM",
        description: "Ear and eye direction shows where the horse is focusing its attention.",
        limitations: "Shows where attention is, not whether the horse likes it.",
        signals: [
            {key: "ears_forward", role: "REQUIRED", weight: 0.6},
            {key: "head_raised", role: "SUPPORTING", weight: 0.4},
            {key: "ears_pinned_back", role: "CONTRADICTING", weight: 0.5},
        ],
        contexts: [], sources: [S.wathan],
    },
    {
        id: "horse-pain", species: "HORSE", label: "Possible pain", urgency: "WARNING",
        description: "Stiff backward ears, tight eyes, tension above the eye, strained chewing muscles and nostrils match the Horse Grimace Scale.",
        limitations: "Validated for castration pain; other causes and long-term pain may look different. Not a diagnosis.",
        signals: [
            {key: "ears_stiff_backward", role: "SUPPORTING", weight: 0.2},
            {key: "orbital_tightening", role: "SUPPORTING", weight: 0.2},
            {key: "tension_above_eye", role: "SUPPORTING", weight: 0.2},
            {key: "strained_chewing_muscles", role: "SUPPORTING", weight: 0.2},
            {key: "flattened_nostrils", role: "SUPPORTING", weight: 0.2},
        ],
        contexts: [ctx("vet", 1.1)],
        sources: [extrapolated(S.dallacosta, "Validated for post-castration pain; applied here to pain in general.")],
    },
    {
        id: "horse-irritation", species: "HORSE", label: "Irritation or threat: give space", urgency: "STOP",
        description: "Ears pinned flat back with sharp tail swishing is a common warning of irritation.",
        limitations: "Based on a textbook description. Treat it as a reason to keep distance, not as a precise reading.",
        signals: [
            {key: "ears_pinned_back", role: "REQUIRED", weight: 0.6},
            {key: "tail_swishing", role: "SUPPORTING", weight: 0.4},
            {key: "ears_forward", role: "CONTRADICTING", weight: 0.5},
        ],
        contexts: [ctx("food", 1.1)], sources: [S.waring],
    },
]
export const RULE_BY_ID = Object.fromEntries(RULES.map((r) => [r.id, r]))
