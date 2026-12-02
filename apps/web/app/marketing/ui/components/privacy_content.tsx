/** Moviess privacy policy, shown in the footer dialog and at /privacy (linked from the App Store). */
export default function PrivacyContent() {
  return (
    <>
      <section>
        <h3>Ton compte</h3>
        <p>
          Pour créer un compte, Moviess enregistre ton adresse e-mail (ou l'identifiant fourni par
          « Se connecter avec Apple »), le pseudo que tu choisis et, si tu en ajoutes une, ta photo
          de profil. La connexion se fait par lien magique envoyé par e-mail : aucun mot de passe
          n'est stocké.
        </p>
      </section>

      <section>
        <h3>Ton activité</h3>
        <p>
          Moviess conserve les films et séries que tu swipes, ceux que tu marques comme vus, tes
          notes et avis, tes humeurs choisies et ta liste d'amis. Ces données servent uniquement à te
          proposer des titres et à les partager avec les amis que tu as ajoutés. Elles ne sont ni
          vendues, ni utilisées à des fins publicitaires.
        </p>
      </section>

      <section>
        <h3>Notifications</h3>
        <p>
          Si tu les autorises, l'app enregistre le jeton de notification de ton appareil pour te
          prévenir quand un ami te partage un titre. Tu peux les désactiver à tout moment dans les
          réglages de ton téléphone.
        </p>
      </section>

      <section>
        <h3>Services tiers</h3>
        <p>
          Les informations sur les films et séries proviennent de TMDB (The Movie Database), qui ne
          reçoit aucune donnée te concernant. Les e-mails de connexion sont envoyés via Resend. Les
          données sont hébergées sur un serveur situé dans l'Union européenne.
        </p>
      </section>

      <section>
        <h3>Cookies</h3>
        <p>
          Le site n'utilise ni mesure d'audience, ni cookie publicitaire. Seuls des cookies
          techniques sont déposés : la session de connexion et la protection des formulaires.
        </p>
      </section>

      <section>
        <h3>Tes droits</h3>
        <p>
          Tu peux supprimer ton compte et toutes tes données à tout moment depuis l'app (Mon compte →
          Supprimer mon compte). Pour toute demande d'accès, de rectification ou de suppression,
          écris à <a href="mailto:contact@juleslofficial.fr">contact@juleslofficial.fr</a>. Tu peux
          aussi saisir la{' '}
          <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">
            CNIL ↗
          </a>
          .
        </p>
      </section>
    </>
  )
}
