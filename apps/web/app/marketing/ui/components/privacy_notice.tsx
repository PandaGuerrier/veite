import FooterDialog from '#marketing/ui/components/footer_dialog'
import PrivacyContent from '#marketing/ui/components/privacy_content'

export default function PrivacyNotice() {
  return (
    <FooterDialog
      label="Données personnelles"
      title={
        <>
          Tes <mark>données</mark>
        </>
      }
      description="Ce que Moviess collecte, pourquoi, et comment exercer tes droits."
    >
      <PrivacyContent />
    </FooterDialog>
  )
}
