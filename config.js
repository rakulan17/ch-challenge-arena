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

  // Payhip-Shop (KlarPlan Schweiz) auf der Ergebnisseite
  promo: {
    enabled: true,
    badge: "Tipp für die Schweiz",
    title: "Geld sparen ohne Abo – KlarPlan Schweiz",
    text: "Praktische Sparpläne & digitale Vorlagen für die Schweiz – einmal holen und sofort loslegen.",
    buttonText: "KlarPlan Schweiz ansehen →",
    url: "https://payhip.com/KlarPlanSchweiz"
  },

  // Optional: Später Google AdSense oder ähnlichen Anbieter eintragen
  ads: {
    enabled: false,
    noteText: "Werbefläche bereit (in config.js aktivierbar)"
  }
};
