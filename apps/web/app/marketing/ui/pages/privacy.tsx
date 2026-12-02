import { Title } from '@workspace/ui/components/title'

import Seo from '#common/ui/components/seo'
import Container from '#marketing/ui/components/container'
import MarketingLayout from '#marketing/ui/components/marketing_layout'
import PrivacyContent from '#marketing/ui/components/privacy_content'

export default function Page() {
  return (
    <MarketingLayout>
      <Seo
        title="Politique de confidentialité · Moviess"
        description="Ce que Moviess collecte, pourquoi, et comment exercer tes droits."
      />
      <Container className="flex max-w-2xl flex-col gap-8 py-16">
        <Title as="h1" size="lg">
          Politique de <mark>confidentialité</mark>
        </Title>
        <div className="flex flex-col gap-6 text-base leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline [&_h3]:text-xs [&_h3]:font-extrabold [&_h3]:tracking-[0.14em] [&_h3]:text-foreground [&_h3]:uppercase [&_section]:flex [&_section]:flex-col [&_section]:gap-1.5">
          <PrivacyContent />
        </div>
      </Container>
    </MarketingLayout>
  )
}
