// The public pages: the landing, sign-in and the title pages people share.
export const SSR_ROUTES = ['marketing', 'auth', 'movies/titles/show']

export const isSSREnableForPage = (page: string) =>
  SSR_ROUTES.some((prefix) => page.startsWith(prefix))
