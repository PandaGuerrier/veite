import Container from '#marketing/ui/components/container'
import { AppLogo } from '#common/ui/components/app_logo'
import LegalNotice from '#marketing/ui/components/legal_notice'
import PrivacyNotice from '#marketing/ui/components/privacy_notice'

export default function FooterSection() {
  return (
    <footer className="mt-12 border-t border-border bg-background">
      <Container className="flex flex-col gap-4 py-8 text-sm text-muted-foreground lg:flex-row lg:items-center lg:justify-between">
        <AppLogo />
        <div className="flex flex-wrap gap-2">
          <LegalNotice />
          <PrivacyNotice />
        </div>
        <p>© {new Date().getFullYear()} Moviess.</p>
      </Container>
    </footer>
  )
}
