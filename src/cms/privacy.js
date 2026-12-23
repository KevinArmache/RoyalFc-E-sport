// Texte de départ de la page Confidentialité. Il décrit ce que le site fait vraiment : à relire si
// un service ou un formulaire change.

import { doc, heading, list, paragraph } from "@/cms/document";

export const PRIVACY_DOCUMENT = doc(
  heading("Quand vous visitez le site"),
  paragraph("Le site ne pose aucun cookie de publicité ou de mesure d'audience. Votre choix entre le mode clair et le mode sombre reste dans votre navigateur, il ne nous est pas envoyé."),
  paragraph("Un cookie de connexion existe pour les administrateurs du club, et pour eux seulement."),
  paragraph("Les vidéos et les directs hébergés par YouTube, Twitch, Kick, TikTok ou Facebook ne se chargent que si vous appuyez sur lecture. À partir de là, le service choisi reçoit votre visite et applique ses propres règles."),
  heading("Quand vous nous écrivez"),
  paragraph("Le formulaire de contact enregistre votre nom, votre adresse e-mail et votre message. Ils servent à vous répondre."),
  heading("Quand vous postulez"),
  paragraph("Une candidature enregistre :"),
  list(
    "votre nom, votre adresse e-mail et, si vous le donnez, votre numéro de téléphone ;",
    "le poste visé, votre message et les liens que vous ajoutez ;",
    "pour un candidat de moins de 18 ans, le nom et les coordonnées de son représentant légal ;",
    "la date de votre accord.",
  ),
  paragraph("Ces informations servent uniquement à étudier votre candidature et à vous contacter."),
  heading("Qui y a accès"),
  paragraph("Seuls les administrateurs du club lisent les messages et les candidatures. Nous ne vendons ni ne prêtons ces données. Le site est hébergé par Vercel et sa base de données par Neon, qui les stockent pour nous."),
  paragraph("Pour bloquer les envois en série, le site garde quelque temps une empreinte de votre adresse e-mail et de votre adresse IP, calculée avec une clé secrète. Les adresses elles-mêmes ne sont pas gardées pour cela."),
  heading("Vos droits"),
  paragraph("Vous pouvez demander à voir, à corriger ou à supprimer vos données à tout moment, avec le formulaire de contact. Pour un mineur, la demande vient de son représentant légal."),
);
