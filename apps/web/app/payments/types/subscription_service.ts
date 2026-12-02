import type Plan from '#payments/models/plan'
import type Subscription from '#payments/models/subscription'
import type User from '#users/models/user'

export interface StartCheckoutInput {
  user: User
  plan: Plan
  /**
   * Where payment methods that leave the page (3-D Secure, bank apps) bring the payer back;
   * Stripe fills in `{CHECKOUT_SESSION_ID}`.
   */
  returnUrl: string
}

export type ResumedCheckout =
  | { status: 'open'; planUuid: string | null; clientSecret: string; publishableKey: string }
  | { status: 'complete' | 'expired' }

export interface SetCancellationInput {
  target: Subscription
  cancelAtPeriodEnd: boolean
}

export interface ChangePlanInput {
  target: Subscription
  plan: Plan
}

// Types rather than interfaces: they are Inertia props, which must be JSON-shaped.

/** What the subscription is charged on, enough to recognize it. */
export type PaymentMethodSummary = {
  type: string
  // Card brand (`visa`), or null for a method without one.
  brand: string | null
  last4: string | null
  // "MM/YY", cards only.
  expiry: string | null
}

export type InvoiceSummary = {
  id: string
  number: string | null
  createdAt: string
  amountCents: number
  currency: string
  status: string | null
  // Stripe's hosted page, to pay an open invoice or download a paid one.
  url: string | null
  pdfUrl: string | null
}

export interface StartedSetup {
  clientSecret: string
  publishableKey: string
}

export type PaymentMethodUpdate = 'updated' | 'failed'
