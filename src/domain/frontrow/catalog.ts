export const acts = [
  {"name": "Killa Fonic", "slug": "killa-fonic", "photo": "kf"},
  {"name": "INNA", "slug": "inna", "photo": "inna"},
  {"name": "Antonia", "slug": "antonia", "photo": "antonia"},
  {"name": "Carla's Dreams", "slug": "carlas-dreams", "photo": "carla"},
  {"name": "Irina Rimes", "slug": "irina-rimes", "photo": "irina"},
  {"name": "Roxen", "slug": "roxen", "photo": "roxen"},
  {"name": "WRS", "slug": "wrs", "photo": "wrs"},
  {"name": "Minelli", "slug": "minelli", "photo": "minelli"},
  {"name": "Florian Rus", "slug": "florian-rus", "photo": "florian"},
] as const

export const campaigns = [
  {"title": "Creează conținut folosind sound-ul noii piese", "points": 500, "category": "Conținut", "days": 3},
  {"title": "Refă mișcarea din refren cu #FrontRowINNA", "points": 400, "category": "Challenge", "days": 5},
  {"title": "10.000 de clipuri și Antonia intră live cu voi", "points": 300, "category": "Colectivă", "days": 6},
  {"title": "Pre-save la noua piesă și pune-o în playlist", "points": 200, "category": "Spotify", "days": 4},
  {"title": "Pune piesa în story și dă-i tag", "points": 250, "category": "Story IG", "days": 2},
  {"title": "Comentează în prima oră, puncte duble", "points": 150, "category": "Ora de lansare", "days": 1},
] as const

export const products = [
  {"name": "Meet & greet cu Killa Fonic", "photo": "meet", "cost": 8000, "crew": true, "stock": 3, "kind": "meet"},
  {"name": "Apel video 5 minute cu INNA", "photo": "inna", "cost": 4000, "crew": false, "stock": 4, "kind": "meet"},
  {"name": "Bilet NIBIRU · o zi", "photo": "festival", "cost": 3500, "crew": false, "stock": 4, "kind": "bilet"},
  {"name": "Tricou semnat INNA", "photo": "tshirt", "cost": 1800, "crew": false, "stock": 2, "kind": "merch"},
  {"name": "Acces backstage la concert", "photo": "backstage", "cost": 5000, "crew": true, "stock": 10, "kind": "backstage"},
  {"name": "Vinil ediție limitată", "photo": "product4", "cost": 2200, "crew": false, "stock": 5, "kind": "merch"},
  {"name": "Upgrade VIP la concert", "photo": "feed3", "cost": 2500, "crew": false, "stock": 12, "kind": "bilet"},
  {"name": "Soundcheck privat Carla's Dreams", "photo": "carla2", "cost": 3500, "crew": false, "stock": 15, "kind": "meet"},
  {"name": "Invitație la filmarea unui videoclip", "photo": "product7", "cost": 6000, "crew": true, "stock": 3, "kind": "meet"},
  {"name": "Hanorac FrontRow", "photo": "hoodie", "cost": 1200, "crew": false, "stock": 60, "kind": "merch"},
  {"name": "Abonament Beach, Please! 2027", "photo": "feed4", "cost": 9000, "crew": true, "stock": 8, "kind": "bilet"},
  {"name": "Shoutout în story de la Antonia", "photo": "antonia2", "cost": 1500, "crew": false, "stock": 20, "kind": "meet"},
  {"name": "Poster semnat WRS", "photo": "product11", "cost": 900, "crew": false, "stock": 25, "kind": "merch"},
  {"name": "Bilet concert Irina Rimes", "photo": "irina2", "cost": 2000, "crew": false, "stock": 30, "kind": "bilet"},
  {"name": "Șapcă FrontRow", "photo": "product13", "cost": 700, "crew": false, "stock": 80, "kind": "merch"},
  {"name": "Tote bag FrontRow", "photo": "product14", "cost": 500, "crew": false, "stock": 100, "kind": "merch"},
] as const

export const clips = [
  {"artist": 0, "caption": "Teaser din noul videoclip. Ce ziceți?", "network": "tiktok", "photo": "feed3"},
  {"artist": 1, "caption": "Din studio, azi.", "network": "instagram", "photo": "inna2"},
  {"artist": 2, "caption": "Mulțumim pentru seara de ieri.", "network": "tiktok", "photo": "antonia2"},
  {"artist": 0, "caption": "Videoclipul oficial e live.", "network": "youtube", "photo": "feed4"},
  {"artist": 3, "caption": "Repetiții pentru turneu.", "network": "instagram", "photo": "carla2"},
  {"artist": 4, "caption": "Refrenul ăsta e al vostru.", "network": "tiktok", "photo": "irina2"},
  {"artist": 6, "caption": "Live de pe scenă.", "network": "youtube", "photo": "wrs"},
  {"artist": 7, "caption": "Mulțumesc pentru energie!", "network": "instagram", "photo": "minelli"},
  {"artist": 8, "caption": "Ce piesă vreți la următorul live?", "network": "tiktok", "photo": "florian"},
] as const

export const community = [
  {"artist": 0, "name": "bia.pop", "caption": "Refrenul ăsta mi-a stricat ziua, în sensul bun.", "photo": "feed2", "avatar": "fBia"},
  {"artist": 1, "name": "vlad_23", "caption": "A patra încercare la mișcarea din refren. #FrontRowINNA", "photo": "feed3", "avatar": "fVlad"},
  {"artist": 2, "name": "mara.d", "caption": "Încă unul pentru cele 10.000. Hai că putem!", "photo": "feed4", "avatar": "fMara"},
  {"artist": 0, "name": "andrei.m", "caption": "Primul meu clip pe piesa nouă.", "photo": "clip1", "avatar": "fAndrei"},
] as const

export const picture = (key: string, size: 96 | 400 | 960 = 960) => '/frontrow/' + size + '/' + key + '.webp'
export const portrait = (name?: string) => acts.find(a => a.name === name)?.photo ?? 'cover'
export const campaignOf = (id: string) => id.startsWith('fr-m-') ? campaigns[Number(id.slice(5))] : undefined
export const productPhoto = (id: string) => id.startsWith('fr-w-') ? products[Number(id.slice(5))]?.photo : undefined
