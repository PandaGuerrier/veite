// `watched` titles are never proposed again; `watchlist` ones are kept aside to watch later.
export const LIBRARY_STATUSES = ['watched', 'watchlist'] as const

export type LibraryStatus = (typeof LIBRARY_STATUSES)[number]
