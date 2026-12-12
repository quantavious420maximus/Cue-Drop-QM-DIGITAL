import { CONSENT_NOTE } from './types'

/** The version of the consent text. A new wording is a new version, and the record keeps the one that was on the screen. */
export const CONSENT_VERSION = 'studio-demo-2026-11-26'

export const CONSENT_PURPOSE = 'Un model de demo al imaginii mele, folosit numai pentru clipuri-machetă aprobate de organizator și de șeful Social Media, marcate „conținut generat cu AI”.'

/** The exact text on the consent screen. It is stored word for word in the record. */
export const CONSENT_TEXT = [
  'Sunt de acord să se facă un model de demo al imaginii mele din cele trei imagini trimise.',
  'Modelul se folosește doar pentru clipuri-machetă care poartă mereu eticheta „conținut generat cu AI”. Echipa de conținut vede doar numele meu, nu imaginile.',
  'Fiecare clip e aprobat de șeful Social Media înainte să fie programat. Nimic nu se publică pe conturi reale în demo.',
  'Pot retrage acordul oricând. Atunci modelul se marchează retras, clipurile care nu sunt aprobate se opresc, iar clipurile programate nu se mai publică.',
  `(${CONSENT_NOTE})`,
].join('\n')
