"use client";

const colors = { background: "#141210", text: "#f7f5f0", muted: "#a39a8a", primary: "#ffc93c", ink: "#17140f" };

// Erreur dans la mise en page racine : cette page remplace tout le document et ne reçoit ni les
// styles ni le thème du site. Ses couleurs sont donc écrites ici.
export default function GlobalErrorPage({ error, retry }) {
  function tryAgain() {
    if (error?.digest) retry();
    else window.location.reload();
  }

  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: colors.background,
          color: colors.text,
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
          textAlign: "center",
        }}
      >
        <title>Un problème est survenu | Royal FC</title>
        <main style={{ maxWidth: 380 }}>
          <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.1 }}>Un problème est survenu</h1>
          <p style={{ margin: "16px 0", color: colors.muted, lineHeight: 1.5 }}>
            Le site n&apos;a pas pu s&apos;afficher. Vérifiez votre connexion puis réessayez.
          </p>
          {error?.digest && (
            <p style={{ margin: "16px 0", color: colors.muted, fontSize: 12, fontFamily: "monospace" }}>
              Référence : {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={tryAgain}
            style={{
              height: 48,
              padding: "0 28px",
              border: 0,
              borderRadius: 12,
              background: colors.primary,
              color: colors.ink,
              font: "inherit",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
