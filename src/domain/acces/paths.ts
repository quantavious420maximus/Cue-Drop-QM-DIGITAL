import type { Role } from './roles'
import { eventOfLink } from '../evenimente/link'
import { linkIdOf, type RoleClaim } from './token'

/** The marketing team's pages: the team studio and its routes. */
const MARKETING_BASES = ['/consola/studio', '/api/studio']

/** Where each role lands after it enters. */
export function roleHome(claim: RoleClaim): string {
  switch (claim.role) {
    case 'client':
      return '/demo/client'
    case 'artist':
      return `/artist/${claim.sub}`
    case 'organizator':
      return '/control'
    case 'echipa':
      return '/echipa'
    case 'marketing':
      return '/consola/studio/fani'
    case 'post':
      // a link made on `/qr` opens the phone page of the post; an older code of a post opens Event Control
      // a link of an invitation to a prepared event opens that event's own page, never the demo event's phone page
      return linkIdOf(claim) ? (eventOfLink(linkIdOf(claim) as string) ? '/eu/eveniment' : '/eu') : '/control'
  }
}

const under = (pathname: string, base: string): boolean => pathname === base || pathname.startsWith(`${base}/`)

const GRAPHQL = '/api/graphql'
/** The builder of the organigram: the one console page a department head's session may open. */
export const BUILDER = '/consola/structura/constructor'
/** The people page: a post session of a department head (or of a director of a direction) opens it; the page and every action then work out how far that post reaches, and any other post gets a 404. */
export const OAMENI = '/consola/oameni'
/** The record of one person (`/consola/oameni/<post>`) and the page of one contract (`/consola/contracte/<id>`): a post session opens them, and the page then checks that the record is in its part and shows only the fields its role may know (anything else is a 404). */
const CONTRACTS = '/consola/contracte'
const isRecordPage = (path: string, base: string): boolean => path.startsWith(`${base}/`) && path.slice(base.length + 1).length > 0 && !path.slice(base.length + 1).includes('/')
/** The accreditations table: the same reach as the people page, so a department head's session opens it and the page then cuts it to the head's part. */
export const ACREDITARI = '/consola/acreditari'
/** The home of a department: a post session opens it (the page checks that the department is its own), and only the page of one department, nothing under it. */
const DEPARTAMENT = '/consola/departament'
const isDepartmentHome = (path: string): boolean => path.startsWith(`${DEPARTAMENT}/`) && path.slice(DEPARTAMENT.length + 1).length > 0 && !path.slice(DEPARTAMENT.length + 1).includes('/')
/** The gate reader: a post session at a gate opens it (the page checks that the post really stands at one); every other post gets a 404. */
export const POARTA = '/consola/poarta'
/** Studio's page: the console page that the creators and the head of Social Media open (the page decides what each of them sees). */
export const STUDIO = '/consola/studio'
/** The team studio with Creație: a post session of a department opens it (the page shows a post only Creație, without the swap tools). */
export const STUDIO_FANI = '/consola/studio/fani'
/** What Creație asks from inside its frame, and the signed files of its gallery (the routes check who may do what). */
const CREATIE_API = '/api/studio/creatie'
const BLOB_API = '/api/studio/blob'
/** The Jackpot UGC page and its route: a post session opens the page (it decides what each post sees); the route answers 403 to every role that may not make clips. */
export const JACKPOT = '/consola/studio/jackpot'
/** The montage page (a song and pictures in, a video out, made in the browser) and the page of one clip: the same posts as Jackpot, and the page checks who may see what. */
export const MONTAJ = '/consola/studio/jackpot/montaj'
const CLIP_PAGE = '/consola/studio/jackpot/clip'
const isClipPage = (path: string): boolean => path.startsWith(`${CLIP_PAGE}/`) && path.slice(CLIP_PAGE.length + 1).length > 0 && !path.slice(CLIP_PAGE.length + 1).includes('/')
/** The Loop page (from clip to order) and its exports: a post session of the department „Social și creatori” opens it; the page and the export route check the post. */
export const BUCLA = '/consola/bucla'
const JACKPOT_API = '/api/jackpot'
/** The money pages, their exports and the report's summary: a post session of a finance head opens them (each page and route then checks that it really is one). */
const MONEY = ['/consola/venituri', '/consola/parteneri', '/consola/raport', '/consola/export'] as const
/** The report summary's route: like the brief's, it passes the gate for every role session and answers 403 to any that is not a money one. */
const REPORT_API = '/api/raport'
/** QM's routes: every role session gets past the gate to them, and each route then answers 403 for the roles that may not use QM. */
const QM_API = '/api/qm'
/** The shift brief's route: like QM's, every role session gets to it and the route answers 403 to the roles that may not ask for a brief. */
const BRIEF_API = '/api/brief'
/** The demo emitter's route: the organiser's /regie page calls it. The route checks the role itself, and answers 403 to any other. */
const EMITTER_API = '/api/regie'
/** The routes of the artist's message (the portrait going up, the status of a clip): every role session gets to them and each route then checks who is asking. */
const MESAJ_API = '/api/mesaj-artist'
/** Logo and shop images: every role needs them to draw its pages. */
const ASSETS = '/brand/'
/** The three abstract test images of a Studio scan: an artist session shows them on its own page. */
const STUDIO_ASSETS = '/studio/'

/** The tracked link of a clip: a buyer's session follows it to the shop. */
const TRACKED = '/c'
/** The fan's area of Frontrow: a fan is a `client` session (see `domain/frontrow/actor.ts`), so the client's bases include it. */
export const FRONTROW = '/frontrow'
const CLIENT_BASES = [TRACKED, '/demo/client', '/magazin', '/cos', '/plata-simulata', '/comanda', '/bilet', '/campanii', '/program', '/lansare', FRONTROW, '/api/studio']
const ORGANIZER_BASES = [TRACKED, '/control', '/consola', '/echipa', '/regie', '/qr', '/program', '/api/studio']

function normalise(pathname: string): string {
  try {
    return decodeURIComponent(pathname).replace(/\/+$/, '') || '/'
  } catch {
    return '\u0000'
  }
}

/**
 * Whether a role may open a path. A role session is not the password: it opens its own pages and the GraphQL route
 * (which then checks each operation), nothing else. Dot segments are refused outright.
 */
export function roleAllowsPath(claim: RoleClaim, pathname: string): boolean {
  const path = normalise(pathname)
  if (path.split('/').some((p) => p === '.' || p === '..') || path.includes('\u0000')) return false
  if (path === GRAPHQL || under(path, EMITTER_API) || path.startsWith(ASSETS) || path.startsWith(STUDIO_ASSETS) || under(path, QM_API) || under(path, BRIEF_API) || under(path, REPORT_API) || under(path, JACKPOT_API) || under(path, MESAJ_API)) return true
  const role: Role = claim.role
  switch (role) {
    case 'client':
      return CLIENT_BASES.some((b) => under(path, b))
    case 'artist':
      return claim.sub !== '-' && under(path, `/artist/${claim.sub}`)
    case 'echipa':
      return under(path, '/echipa')
    case 'marketing':
      return MARKETING_BASES.some((b) => under(path, b))
    case 'organizator':
      return ORGANIZER_BASES.some((b) => under(path, b))
    case 'post':
      // a post session opens its department's Event Control, the builder of the organigram and Studio (each page decides what this post may do there)
      return claim.sub !== '-' && (under(path, '/control') || under(path, '/eu') || path === BUILDER || path === OAMENI || isRecordPage(path, OAMENI) || isRecordPage(path, CONTRACTS) || path === ACREDITARI || path === POARTA || isDepartmentHome(path) || path === STUDIO || path === STUDIO_FANI || under(path, CREATIE_API) || under(path, BLOB_API) || path === BUCLA || path === JACKPOT || path === MONTAJ || isClipPage(path) || MONEY.some((b) => under(path, b)))
  }
}
