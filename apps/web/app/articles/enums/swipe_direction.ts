// right: "j'adore" (kept in the user's list), left: "je m'en fous".
export const SWIPE_DIRECTIONS = ['right', 'left'] as const

export type SwipeDirection = (typeof SWIPE_DIRECTIONS)[number]
