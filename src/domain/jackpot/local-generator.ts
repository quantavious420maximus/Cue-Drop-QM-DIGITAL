import { hashText } from '../studio/engine'
import { capText, checkConcept, cleanTag } from './content-check'
import { CAPS, STYLE_IDS, type Brief, type Concept, type Lang, type StyleId, type Tone } from './types'

/**
 * The deterministic generator: variants built from templates per tone, with no model and no network. It is what runs when there is no key, when the
 * model fails, times out or answers badly twice. Same brief, same variants. The UI labels them „variantă locală”.
 */
interface Ctx {
  artist: string
  song: string
  mood: string
  theme: string
}
type Line = (c: Ctx) => string
interface Template {
  hooks: [Line, Line]
  beats: [Line[], Line[]]
  captions: [Line, Line]
  note: string
  why: string
}

const RO: Record<Tone, Template> = {
  pov: {
    hooks: [(c) => `POV: auzi „${c.song}” prima dată`, (c) => `POV: ${c.artist} îți intră în playlist`],
    beats: [
      [(c) => `Dai play la „${c.song}”`, (c) => `Intră refrenul și simți ${c.mood}`, () => 'Nu mai poți sta pe loc', () => 'Trimite-l cuiva care trebuie să-l audă'],
      [(c) => `Ziua era obișnuită, apoi ${c.artist}`, (c) => `Vibe: ${c.mood}`, () => 'Dai volumul mai tare', (c) => `„${c.song}” rămâne pe repeat`],
    ],
    captions: [(c) => `${c.artist}, „${c.song}”. Tu unde erai când a intrat refrenul?`, (c) => `POV: ${c.song} pe repeat toată ziua.`],
    note: 'text pe ecran',
    why: 'POV scurt: spectatorul se vede în scenă, iar piesa apare ca moment personal.',
  },
  reactie: {
    hooks: [(c) => `Reacția mea la „${c.song}”`, () => 'Am apăsat play și asta s-a întâmplat'],
    beats: [
      [() => 'Prima ascultare, fără așteptări', (c) => `Hmm, ${c.mood}…`, () => 'Stai, ce a fost asta?', (c) => `Da, ${c.artist} a făcut-o din nou`],
      [() => 'Încă o dată, doar ca să fiu sigur', (c) => `Vibe: ${c.mood}`, () => 'Ok, e oficial pe repeat'],
    ],
    captions: [(c) => `Reacția mea la ${c.artist} · ${c.song}.`, (c) => `Prima ascultare: ${c.song}. Voi ce ziceți?`],
    note: 'duet / reacție',
    why: 'Formatul de reacție e ușor de imitat de fani și invită la comentarii.',
  },
  trend: {
    hooks: [(c) => `Provocarea „${c.song}”: ține pasul`, () => 'Încearcă asta pe refren'],
    beats: [
      [() => 'Pasul 1: așteaptă refrenul', () => 'Pasul 2: o mișcare simplă, în ritm', (c) => `Pasul 3: ${c.mood}, fără frână`, () => 'Arată-ne a ta versiune'],
      [() => 'Regula e simplă', () => 'Pe fiecare bătaie, o schimbare', (c) => `Cine ține ${c.artist} până la capăt?`],
    ],
    captions: [(c) => `Provocarea ${c.song}. Arată-ne cum o faci tu.`, (c) => `${c.artist} · ${c.song}: tu intri în joc?`],
    note: 'challenge pe ritm',
    why: 'O provocare cu reguli clare cere participare, nu doar privit.',
  },
  povestea: {
    hooks: [(c) => `Povestea din spatele piesei „${c.song}”`, (c) => (c.theme ? `Despre ce e „${c.song}”` : `Ce ascunde „${c.song}”`)],
    beats: [
      [(c) => (c.theme ? `Piesa vorbește despre ${c.theme}` : `O piesă cu ${c.mood}`), () => 'Fiecare refren are un moment al lui', (c) => `${c.artist} a vrut să sune ${c.mood}`, () => 'Tu ce auzi în ea?'],
      [() => 'Totul începe cu o idee mică', (c) => `Apoi vine ${c.mood}`, (c) => `${c.song}, așa cum o spune ${c.artist}`],
    ],
    captions: [(c) => `${c.song}, povestea ei. Tu ce auzi?`, (c) => `${c.artist} · ${c.song}. Spune-ne ce simți.`],
    note: 'text pe ecran, fundal calm',
    why: 'O poveste scurtă dă piesei un context și invită la interpretări proprii.',
  },
  behind: {
    hooks: [() => 'Din culisele piesei', (c) => `Cum sună „${c.song}” în studio`],
    beats: [
      [() => 'Intrăm în studio', (c) => `Aici prinde formă ${c.song}`, () => 'Mici detalii, mare efect', (c) => `Rezultatul: ${c.mood}`],
      [() => 'Înainte de lansare', (c) => `${c.artist} încearcă încă o variantă`, (c) => `Asta e ${c.mood}`],
    ],
    captions: [(c) => `Din culise: ${c.artist}, ${c.song}.`, (c) => `Cum se face ${c.song}. Întreabă-ne orice.`],
    note: 'green screen, text pe ecran',
    why: 'Culisele dau apropiere; textul de pe ecran ține clipul clar și fără sunet.',
  },
  fan: {
    hooks: [(c) => `Fan edit: ${c.artist} · ${c.song}`, (c) => `Pentru fanii lui ${c.artist}`],
    beats: [
      [(c) => `${c.artist}`, (c) => `„${c.song}”`, (c) => `${c.mood}, pe repeat`, () => 'Fă-ți propriul edit'],
      [() => 'Un edit făcut cu drag', (c) => `${c.song}: momentul preferat`, () => 'Pune-l pe al tău în comentarii'],
    ],
    captions: [(c) => `Fan edit pentru ${c.artist}. Al tău care e?`, (c) => `${c.song}, în stilul fanilor.`],
    note: 'edit rapid, text pe ecran',
    why: 'Un fan edit pare făcut de public și e ușor de refăcut de alții.',
  },
}

const EN: Record<Tone, Template> = {
  pov: {
    hooks: [(c) => `POV: you hear "${c.song}" for the first time`, (c) => `POV: ${c.artist} just joined your playlist`],
    beats: [
      [(c) => `You press play on "${c.song}"`, (c) => `The chorus hits and it feels ${c.mood}`, () => "You can't stand still", () => 'Send it to someone who needs it'],
      [(c) => `Just a normal day, then ${c.artist}`, (c) => `The vibe: ${c.mood}`, () => 'You turn it up', (c) => `"${c.song}" stays on repeat`],
    ],
    captions: [(c) => `${c.artist}, "${c.song}". Where were you when the chorus hit?`, (c) => `POV: ${c.song} on repeat all day.`],
    note: 'text on screen',
    why: 'A short POV puts the viewer in the scene and makes the song a personal moment.',
  },
  reactie: {
    hooks: [(c) => `My reaction to "${c.song}"`, () => 'I pressed play and this happened'],
    beats: [
      [() => 'First listen, no expectations', (c) => `Hmm, ${c.mood}...`, () => 'Wait, what was that?', (c) => `Yes, ${c.artist} did it again`],
      [() => 'One more time, just to be sure', (c) => `The vibe: ${c.mood}`, () => "Okay, it's officially on repeat"],
    ],
    captions: [(c) => `My reaction to ${c.artist} · ${c.song}.`, (c) => `First listen: ${c.song}. What do you think?`],
    note: 'duet / reaction',
    why: 'Reaction clips are easy for fans to copy and invite comments.',
  },
  trend: {
    hooks: [(c) => `The "${c.song}" challenge: keep up`, () => 'Try this on the chorus'],
    beats: [
      [() => 'Step 1: wait for the chorus', () => 'Step 2: one simple move, on the beat', (c) => `Step 3: ${c.mood}, no brakes`, () => 'Show us your version'],
      [() => "The rule is simple", () => 'Every beat, one change', (c) => `Who can follow ${c.artist} to the end?`],
    ],
    captions: [(c) => `The ${c.song} challenge. Show us how you do it.`, (c) => `${c.artist} · ${c.song}: are you in?`],
    note: 'challenge on the beat',
    why: 'A challenge with clear rules asks for participation, not just watching.',
  },
  povestea: {
    hooks: [(c) => `The story behind "${c.song}"`, (c) => (c.theme ? `What "${c.song}" is about` : `What "${c.song}" hides`)],
    beats: [
      [(c) => (c.theme ? `The song is about ${c.theme}` : `A song full of ${c.mood}`), () => 'Every chorus has its own moment', (c) => `${c.artist} wanted it to sound ${c.mood}`, () => 'What do you hear in it?'],
      [() => 'It all starts with a small idea', (c) => `Then comes ${c.mood}`, (c) => `${c.song}, as ${c.artist} tells it`],
    ],
    captions: [(c) => `${c.song}, its story. What do you hear?`, (c) => `${c.artist} · ${c.song}. Tell us how it feels.`],
    note: 'text on screen, calm background',
    why: 'A short story gives the song context and invites personal readings.',
  },
  behind: {
    hooks: [() => 'Behind the scenes of the song', (c) => `How "${c.song}" sounds in the studio`],
    beats: [
      [() => "We're stepping into the studio", (c) => `This is where ${c.song} takes shape`, () => 'Small details, big effect', (c) => `The result: ${c.mood}`],
      [() => 'Before the release', (c) => `${c.artist} tries one more take`, (c) => `This is ${c.mood}`],
    ],
    captions: [(c) => `Behind the scenes: ${c.artist}, ${c.song}.`, (c) => `How ${c.song} is made. Ask us anything.`],
    note: 'green screen, text on screen',
    why: 'Behind the scenes feels close, and on-screen text keeps the clip clear without sound.',
  },
  fan: {
    hooks: [(c) => `Fan edit: ${c.artist} · ${c.song}`, (c) => `For the fans of ${c.artist}`],
    beats: [
      [(c) => `${c.artist}`, (c) => `"${c.song}"`, (c) => `${c.mood}, on repeat`, () => 'Make your own edit'],
      [() => 'An edit made with love', (c) => `${c.song}: favourite moment`, () => 'Drop yours in the comments'],
    ],
    captions: [(c) => `Fan edit for ${c.artist}. What's yours?`, (c) => `${c.song}, the fan way.`],
    note: 'fast edit, text on screen',
    why: 'A fan edit feels made by the audience and is easy for others to remake.',
  },
}

const DURATIONS: number[][] = [
  [2.5, 3, 3, 2.5],
  [3, 2.5, 3.5, 3],
  [2, 3, 3, 2],
  [3, 3, 2.5, 3.5],
  [2.5, 2.5, 3, 3],
  [3.5, 3, 2.5, 2.5],
]

const slug = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24)

/** The style a variant gets by default: the five looks in turn, so six variants never all look the same. */
export const styleFor = (index: number): StyleId => STYLE_IDS[index % STYLE_IDS.length]

/** One variant, from the brief and its place in the batch. Throws only if a template breaks the content check (a test runs every one). */
export function localVariant(brief: Pick<Brief, 'song' | 'mood' | 'theme' | 'lang' | 'tones'>, artist: string, index: number): Concept {
  const tones: Tone[] = brief.tones.length > 0 ? brief.tones : ['pov']
  const tone = tones[index % tones.length]
  const alt = Math.floor(index / tones.length) % 2
  const t = (brief.lang === 'en' ? EN : RO)[tone]
  const c: Ctx = { artist, song: brief.song, mood: (brief.mood || (brief.lang === 'en' ? 'the vibe' : 'energia')).toLowerCase(), theme: brief.theme }
  const durations = DURATIONS[(index + hashText(`${brief.song}|${tone}`)) % DURATIONS.length]
  const texts = t.beats[alt].map((l) => capText(l(c), CAPS.beat))
  const beats = texts.map((text, i) => ({ text, seconds: durations[i % durations.length] }))
  const tags = [slug(artist), slug(brief.song), brief.lang === 'en' ? 'newmusic' : 'muzicanoua', brief.lang === 'en' ? 'fyp' : 'pentrutine', tone === 'trend' ? 'challenge' : slug(tone)]
    .map(cleanTag)
    .filter((x): x is string => x !== null)
  const raw = { tone, hook: capText(t.hooks[alt](c), CAPS.hook), beats, caption: capText(t.captions[alt](c), CAPS.caption), hashtags: tags, format_note: t.note, rationale: t.why }
  const checked = checkConcept(raw, { artist, mode: 'cap' })
  if (!checked.ok) throw new Error(`Șablonul local nu trece verificarea: ${checked.errors[0].message}`)
  return checked.value
}

export const localVariants = (brief: Pick<Brief, 'song' | 'mood' | 'theme' | 'lang' | 'tones' | 'count'>, artist: string): Concept[] => Array.from({ length: brief.count }, (_, i) => localVariant(brief, artist, i))

export type { Lang }
