import FooterDialog from '#marketing/ui/components/footer_dialog'

export default function LegalNotice() {
  return (
    <FooterDialog
      label="Mentions légales"
      title={
        <>
          Mentions <mark>légales</mark>
        </>
      }
      description="Qui édite et héberge Veite."
    >
      <section>
        <h3>Éditeur</h3>
        <p>
          Veite est édité et développé à titre personnel par{' '}
          <a href="https://juleslofficial.fr" target="_blank" rel="noopener noreferrer">
            Jules Lofficial
          </a>
          .
        </p>
      </section>

      <section>
        <h3>Hébergement</h3>
        <p>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.</p>
      </section>

      <section>
        <h3>Sources des articles</h3>
        <p>
          Veite référence des articles publiés par des tiers (flux RSS, NVD, GitHub, Hacker News,
          DEV…). Chaque article renvoie vers sa source, qui en reste l'auteur et l'éditeur.
        </p>
      </section>

      <section>
        <h3>Contact</h3>
        <p>
          <a href="mailto:contact@juleslofficial.fr">contact@juleslofficial.fr</a>
        </p>
      </section>
    </FooterDialog>
  )
}
