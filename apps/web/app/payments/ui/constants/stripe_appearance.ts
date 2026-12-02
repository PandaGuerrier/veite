import type { StripeCheckoutElementsOptions, StripeElementsOptions } from '@stripe/stripe-js'

// The Payment Element in the site's tokens (packages/ui globals.css), dark only like the site.
export const STRIPE_ELEMENTS_OPTIONS: StripeCheckoutElementsOptions = {
  // The iframe can't see the page's self-hosted Geist: it loads its own copy.
  fonts: [
    { cssSrc: 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap' },
  ],
  appearance: {
    theme: 'night',
    variables: {
      fontFamily: 'Geist, sans-serif',
      colorPrimary: '#2563eb',
      colorBackground: '#0d0d0d',
      colorText: '#ffffff',
      colorTextSecondary: '#9e9e9e',
      colorDanger: '#ff6467',
      borderRadius: '10px',
      spacingUnit: '4px',
    },
    rules: {
      '.Input': { border: '1px solid rgba(255, 255, 255, 0.18)', boxShadow: 'none' },
      '.Input:focus': { border: '1px solid #2563eb', boxShadow: 'none' },
      '.Tab, .AccordionItem': {
        border: '1px solid rgba(255, 255, 255, 0.14)',
        boxShadow: 'none',
      },
    },
  },
}

// The same look for the plain Elements (the card replaced outside a checkout).
export const STRIPE_APPEARANCE_OPTIONS: Pick<StripeElementsOptions, 'fonts' | 'appearance'> = {
  fonts: STRIPE_ELEMENTS_OPTIONS.fonts,
  appearance: STRIPE_ELEMENTS_OPTIONS.appearance,
}
