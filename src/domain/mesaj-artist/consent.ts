/** The version of the consent text. A new wording is a new version, and the record keeps the one that was on the screen. */
export const CONSENT_VERSION = 'mesaj-artist-2026-12-03'

/**
 * The exact text next to the box, in the language the artist read it in. It is kept word for word in the record, so what was agreed to can be
 * read later without guessing which wording was shown.
 */
export const CONSENT_TEXT = {
  ro: 'Sunt de acord ca portretul și vocea mea să fie folosite de un serviciu de inteligență artificială pentru a genera scurte mesaje video către cumpărătorii de bilete. Mesajele spun doar textul de mai jos, aprobat de organizator, în care se completează numele cumpărătorului, evenimentul și data. Fiecare mesaj poartă eticheta „Mesaj generat cu AI, cu acordul artistului”. Pot retrage acordul oricând: de atunci nu se mai generează și nu se mai arată niciun mesaj.',
  en: 'I agree that my portrait and my voice are used by an artificial intelligence service to generate short video messages for ticket buyers. The messages say only the text below, approved by the organiser, in which the buyer\'s name, the event and the date are filled in. Every message carries the label "Message generated with AI, with the artist\'s consent". I can withdraw my consent at any time: from then on no message is generated or shown.',
} as const
