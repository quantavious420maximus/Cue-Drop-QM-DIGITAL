import type { Lang } from './lang'

/**
 * English for the invented missions, rewards and artist posts of the Frontrow demo seed (titles, descriptions, names) and the one rejection reason it carries. Song names are
 * proper names and stay as they are. Anything an organiser, an artist or a fan typed is not listed and comes back unchanged.
 */
const EXACT: Readonly<Record<string, string>> = {
  'Fă un TikTok pe sound-ul piesei „Lumini de neon”': 'Make a TikTok on the sound of the song “Lumini de neon”',
  'Filmează-te cum vrei, cu piesa în fundal, și lipește linkul postării. Postezi tu, pe contul tău, în afara aplicației.':
    'Film yourself however you like, with the song in the background, and paste the link of the post. You post it yourself, on your own account, outside the app.',
  'Fă un reel cu refrenul din „Lumini de neon”': 'Make a reel with the chorus of “Lumini de neon”',
  'Un reel scurt pe Instagram, cu refrenul în fundal. Postezi tu, pe contul tău, în afara aplicației, și lipești aici linkul.':
    'A short reel on Instagram, with the chorus in the background. You post it yourself, on your own account, outside the app, and paste the link here.',
  'Adu un prieten la „Ultimul tren”': 'Bring a friend to “Ultimul tren”',
  'Trimite piesa unui prieten care nu o știe și pune linkul postării în care o recomanzi.': 'Send the song to a friend who does not know it and put in the link of the post where you recommend it.',
  'Cântă refrenul din „Ultimul tren” pe scenă': 'Sing the chorus of “Ultimul tren” on stage',
  'Propunere a artistului: un clip scurt în care fanii cântă refrenul, filmat la un concert sau acasă.': 'Proposed by the artist: a short clip of fans singing the chorus, filmed at a concert or at home.',
  'Linkul nu duce la o postare publică.': 'The link does not lead to a public post.',
  'Tricou Frontrow (demo)': 'Frontrow T-shirt (demo)',
  'Un tricou cu sigla Frontrow. Se dă pe loc, dacă mai e pe stoc și ai punctele.': 'A T-shirt with the Frontrow logo. It is given on the spot, if it is in stock and you have the points.',
  'Bilet la festival (demo)': 'Festival ticket (demo)',
  'Un loc la un festival al labelului. În demo nu se emite niciun bilet real: apare o acreditare de demo.': 'A place at one of the label\'s festivals. No real ticket is issued in the demo: a demo accreditation appears.',
  'Meet and greet (demo)': 'Meet and greet (demo)',
  'Zece minute cu artistul, după concert. Îl aprobă un om de la label.': 'Ten minutes with the artist, after the concert. A person at the label approves it.',
  'Zece minute cu artistul, după concert. În demo nu se emite acces real: apare o acreditare de demo.': 'Ten minutes with the artist, after the concert. No real access is issued in the demo: a demo accreditation appears.',
  'Acces backstage (demo)': 'Backstage access (demo)',
  'Acces în culise la un concert. În demo nu se emite acces real: apare o acreditare de demo.': 'Access backstage at a concert. No real access is issued in the demo: a demo accreditation appears.',
  'Teaser pentru „Lumini de neon”: ce zici de refren?': 'Teaser for “Lumini de neon”: what do you think of the chorus?',
  'Din culise, la repetițiile pentru turneu.': 'Backstage, at the tour rehearsals.',
  '„Ultimul tren” cântat live, într-o sală mică.': '“Ultimul tren” played live, in a small hall.',
  'Videoclipul pentru „Ultimul tren”. Vezi-l până la capăt.': 'The video for “Ultimul tren”. Watch it to the end.',
}

export const lookupFrontrow = (text: string): string | null => EXACT[text] ?? null
export const knownFrontrow = (text: string): boolean => EXACT[text] !== undefined

/** The text of a seed record in the language of the page; the Romanian is the text itself. */
export const trFrontrow = (lang: Lang, text: string): string => (lang === 'ro' ? text : (lookupFrontrow(text) ?? text))
