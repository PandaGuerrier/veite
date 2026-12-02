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
      description="Qui édite et héberge Moviess."
    >
      <section>
        <h3>Éditeur</h3>
        <p>
          Moviess est édité et développé à titre personnel par{' '}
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
        <h3>Données films et séries</h3>
        <p>
          Ce produit utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB.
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
