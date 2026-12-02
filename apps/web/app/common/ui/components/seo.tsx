import { Head, usePage } from '@inertiajs/react'

import ogImage from '../images/og_image.png'

interface SeoProps {
  title: string
  description: string
  image?: string | null
}

// Search engines cut snippets around 155–160 characters.
const DESCRIPTION_MAX_LENGTH = 160

function truncate(text: string) {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= DESCRIPTION_MAX_LENGTH) return flat

  return `${flat.slice(0, DESCRIPTION_MAX_LENGTH - 1).replace(/\s+\S*$/, '')}…`
}

export default function Seo({ title, description, image }: SeoProps) {
  const { url, props } = usePage<{ appUrl: string }>()

  // Crawlers need absolute URLs; the query string is dropped so filters don't spawn duplicates.
  const absolute = (path: string) => new URL(path, props.appUrl).toString()
  const canonical = absolute(url.split('?')[0])
  const imageUrl = absolute(image ?? ogImage)
  const text = truncate(description)

  return (
    <Head title={title}>
      <meta head-key="description" name="description" content={text} />
      <link head-key="canonical" rel="canonical" href={canonical} />

      <meta head-key="og:url" property="og:url" content={canonical} />
      <meta head-key="og:title" property="og:title" content={title} />
      <meta head-key="og:description" property="og:description" content={text} />
      <meta head-key="og:image" property="og:image" content={imageUrl} />

      <meta head-key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta head-key="twitter:title" name="twitter:title" content={title} />
      <meta head-key="twitter:description" name="twitter:description" content={text} />
      <meta head-key="twitter:image" name="twitter:image" content={imageUrl} />
    </Head>
  )
}
