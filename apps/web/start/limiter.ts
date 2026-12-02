/*
|--------------------------------------------------------------------------
| Define HTTP limiters
|--------------------------------------------------------------------------
|
| The "limiter.define" method creates an HTTP middleware to apply rate
| limits on a route or a group of routes. Feel free to define as many
| throttle middleware as needed.
|
*/

import limiter from '@adonisjs/limiter/services/main'

export const throttle = limiter.define('global', () => {
  return limiter
    .allowRequests(10)
    .every('1 minute')
    .blockFor('10 mins')
    .limitExceeded((error) => {
      error.t('errors.rate_limited', {
        limit: error.response.limit,
        remaining: error.response.remaining,
      })
    })
})

// The questionnaire reports each step it shows, so a single visit sends a burst of requests.
export const trackingThrottle = limiter.define('tracking', () => {
  return limiter.allowRequests(120).every('1 minute')
})
