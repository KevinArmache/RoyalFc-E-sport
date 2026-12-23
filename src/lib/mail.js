import "server-only";

import { Resend } from "resend";
import { siteUrl } from "@/lib/site-url";

const from = process.env.EMAIL_FROM;
const resend = process.env.RESEND_API_KEY && from ? new Resend(process.env.RESEND_API_KEY) : null;

// Faux tant que Resend n'est pas configuré : le dashboard affiche alors les liens à copier.
export const canSendMail = Boolean(resend);

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

// Mise en page commune : tableaux et styles en ligne, seuls compris par toutes les messageries.
function layout({ title, paragraphs, button, footnote }) {
  const body = paragraphs
    .map((text) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#17140f">${escapeHtml(text)}</p>`)
    .join("");

  return `<!doctype html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f5f1e8;font-family:Arial,Helvetica,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fffdf8;border:1px solid #e2dbcb;border-radius:20px">
            <tr>
              <td style="padding:32px">
                <img src="${siteUrl}/icons/icon-192.png" width="56" height="56" alt="" style="display:block;border:0;margin:0 0 24px">
                <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#17140f">${escapeHtml(title)}</h1>
                ${body}
                <p style="margin:24px 0">
                  <a href="${escapeHtml(button.url)}" style="display:inline-block;padding:14px 24px;background:#ffc93c;color:#17140f;border-radius:12px;font-weight:bold;font-size:16px;text-decoration:none">${escapeHtml(button.label)}</a>
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6f675a">${escapeHtml(footnote)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

// Renvoie vrai si Resend a accepté l'e-mail. Un échec ne bloque jamais l'action en cours :
// l'écran propose alors le lien à copier.
async function send({ to, subject, ...content }) {
  if (!resend) return false;

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject,
      html: layout(content),
      text: [...content.paragraphs, `${content.button.label} : ${content.button.url}`, content.footnote].join("\n\n"),
    });
    if (error) console.error("[e-mail] Refusé par Resend", error);
    return !error;
  } catch (error) {
    console.error("[e-mail] Envoi impossible", error);
    return false;
  }
}

export function sendInvitation({ email, url, days }) {
  return send({
    to: email,
    subject: "Votre invitation au dashboard de Royal FC",
    title: "Vous êtes invité à gérer le site",
    paragraphs: [
      "Royal FC vous ouvre un accès administrateur au dashboard de son site, pour le football et l'e-sport.",
      "Il vous reste à choisir votre nom et votre mot de passe.",
    ],
    button: { label: "Créer mon accès", url },
    footnote: `Ce lien est personnel et valable ${days} jours. Si vous n'attendiez pas cette invitation, ignorez cet e-mail.`,
  });
}

export function sendPasswordReset({ email, url }) {
  return send({
    to: email,
    subject: "Votre nouveau mot de passe Royal FC",
    title: "Choisissez un nouveau mot de passe",
    paragraphs: ["Une demande de nouveau mot de passe a été faite pour votre accès au dashboard de Royal FC."],
    button: { label: "Choisir un mot de passe", url },
    footnote:
      "Ce lien est valable une heure et ne sert qu'une fois. Si la demande ne vient pas de vous, ignorez cet e-mail : votre mot de passe ne change pas.",
  });
}
