/** The admin's numbers on the subscription: plain data, shared with the UI. */
export type SubscriptionOverview = {
  active: number
  canceling: number
  pastDue: number
  canceledLast30Days: number
  mrrCents: number
}
