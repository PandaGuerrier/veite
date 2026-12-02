// right: tempted (goes to the watchlist), left: not for me, up: already seen (goes to watched).
export const SWIPE_DIRECTIONS = ['right', 'left', 'up'] as const

export type SwipeDirection = (typeof SWIPE_DIRECTIONS)[number]
