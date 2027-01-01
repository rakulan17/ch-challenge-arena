// ============================================
// KONFIGURATION – HIER EINFACH ANPASSEN
// ============================================
// Alle Links sind optional. Wenn ein Link leer ("") bleibt,
// wird der entsprechende Bereich automatisch ausgeblendet.

window.APP_CONFIG = {
  siteTitle: "CH-Challenge Arena",
  siteTagline: "Teste dich. Schlag deinen Highscore. Fordere Freunde heraus.",
  // Öffentliche URL nach dem kostenlosen Deployment (GitHub Pages)
  // Wird für WhatsApp-/Teilen-Links und das Ergebnisbild genutzt.
  shareUrl: "https://rakulan17.github.io/ch-challenge-arena/",

  // Optional: Affiliate- oder Produkt-Empfehlung auf der Ergebnisseite
  // (0 CHF Einstieg: z. B. dein Payhip-Link, Amazon PartnerNet oder Digistore24)
  promo: {
    enabled: true,
    badge: "Tipp",
    title: "Willst du mehr aus deinem Alltag & Geld rausholen?",
    text: "Hol dir unsere kostenlosen & günstigen Spar- und Alltagsvorlagen – ohne Abo.",
    buttonText: "Jetzt ansehen",
    url: "" // <-- Hier deinen Payhip- oder Affiliate-Link eintragen (z. B. "https://payhip.com/...")
  },

  // Optional: Später Google AdSense oder ähnlichen Anbieter eintragen
  ads: {
    enabled: false,
    noteText: "Werbefläche bereit (in config.js aktivierbar)"
  }
};
