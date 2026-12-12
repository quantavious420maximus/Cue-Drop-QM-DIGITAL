import type { Lang } from './lang'

/**
 * English for what the organigram builder answers when it refuses a change: the fixed sentences of the builder's domain and of its
 * server actions, and the few shapes that carry a name or a code (kept as they are). Anything not listed comes back unchanged.
 */
const EXACT: Readonly<Record<string, string>> = {
  'Nu ai voie să schimbi structura.': 'You may not change the structure.',
  'Schimbarea cerută nu se înțelege.': 'The requested change could not be understood.',
  'Nu înțeleg ce vrei să ștergi.': 'It is not clear what you want to delete.',
  'Nu s-a putut.': 'It could not be done.',
  'Nu s-a putut aplica.': 'It could not be applied.',
  'Asta nu se mută din arbore.': 'This cannot be moved from the tree.',
  'Ciorna e la fel cu structura activă: nu e nimic de aplicat.': 'The draft is the same as the active structure: there is nothing to apply.',
  'Ciorna nu există.': 'The draft does not exist.',
  'Ciorna sau structura s-au schimbat de la previzualizare. Privește din nou ce se schimbă, apoi confirmă.': 'The draft or the structure changed since the preview. Look again at what changes, then confirm.',
  'Clădirea de comandă nu se șterge.': 'The command building cannot be deleted.',
  'Departamentul are deja prea multe subdepartamente.': 'The department already has too many sub-departments.',
  'Direcția nu are director și structura nu are director general: nu am cui să raportez șeful departamentului.': 'The division has no director and the structure has no managing director: there is nobody for the head of the department to report to.',
  'Doar organizatorul și proprietarul aplică o ciornă pe evenimentul activ.': 'Only the organiser and the owner apply a draft to the active event.',
  'Doar organizatorul și proprietarul editează ciornele.': 'Only the organiser and the owner edit drafts.',
  'Doar organizatorul și proprietarul fac structuri pentru alte evenimente.': 'Only the organiser and the owner make structures for other events.',
  'Doar organizatorul și proprietarul pot reveni la structura anterioară.': 'Only the organiser and the owner can go back to the previous structure.',
  'Doar organizatorul și proprietarul șterg ciornele.': 'Only the organiser and the owner delete drafts.',
  'Nicio scenă nu are echipă tehnică de copiat.': 'No stage has a technical team to copy.',
  'Nu ai voie să schimbi asta.': 'You may not change this.',
  'Nu ai voie să schimbi asta: șeful unui departament editează doar sub departamentul lui, iar organizatorul și proprietarul tot.': 'You may not change this: the head of a department edits only under their own department, the organiser and the owner everything.',
  'Nu există o structură anterioară de restaurat.': 'There is no previous structure to restore.',
  'Nu mai e nimic de anulat.': 'There is nothing left to undo.',
  'Nu mai există coduri de departament libere (01 până la 99).': 'There are no free department codes left (01 to 99).',
  'Operație necunoscută.': 'Unknown operation.',
  'Postul acesta nu e într-o echipă.': 'This post is not in a team.',
  'Poți anula sau reface doar schimbările tale.': 'You can undo or redo only your own changes.',
  'Schimbarea e prea mare ca structura de dinainte să se poată păstra și restaura în demo. Fă ciorna mai mică.': 'The change is too large for the earlier structure to be kept and restored in the demo. Make the draft smaller.',
  'Sub un șef de departament sau mai sus se adaugă o echipă (un subdepartament), nu un post.': 'Under a head of department or above, a team (a sub-department) is added, not a post.',
  'Sub un șef de departament stau șefii de echipă ai departamentului lui: mută echipa într-un subdepartament.': 'Under a head of department sit the team leads of that department: move the team into a sub-department.',
  'Subdepartamentul nu există.': 'The sub-department does not exist.',
  'Un departament se adaugă sub o direcție.': 'A department is added under a division.',
  'Un departament se mută sub o direcție.': 'A department is moved under a division.',
  'Un post nu poate răspunde unui post de sub el: ar ieși un cerc.': 'A post cannot answer to a post below it: that would make a circle.',
  'Un post se adaugă sub un subdepartament sau sub un alt post.': 'A post is added under a sub-department or under another post.',
  'Un post se mută într-un subdepartament sau sub alt post.': 'A post is moved into a sub-department or under another post.',
  'Un subdepartament se adaugă sub un departament.': 'A sub-department is added under a department.',
  'Un subdepartament se mută într-un departament.': 'A sub-department is moved into a department.',
  'Șablonul nu există.': 'The template does not exist.',
  // who made a change, in the log: the two fixed names (a title of a post is data and stays)
  Proprietar: 'Owner',
  Organizator: 'Organiser',
  'Nicio schimbare.': 'No change.',
  'Nu se poate.': 'It cannot be done.',
  'Nu mai e nimic de refăcut.': 'There is nothing left to redo.',
  'Ultima schimbare a fost anulată.': 'The last change was undone.',
  'Ultima schimbare a ciornei a fost anulată.': 'The last change of the draft was undone.',
  'Niciun post nu e în vârful structurii.': 'No post is at the top of the structure.',
  'Departamentul are un buget alocat.': 'The department has an allocated budget.',
  'Are mișcări sau cereri de stoc pe registru.': 'It has stock movements or requests on the register.',
  'Șefii de departament, directorii și directorul general nu se mută: se schimbă prin structura de deasupra lor.': 'Heads of department, directors and the managing director are not moved: they change through the structure above them.',
}

const KIND: Readonly<Record<string, string>> = { 'Direcția': 'Division', Departamentul: 'Department', Subdepartamentul: 'Sub-department', Postul: 'Post', 'Punctul de lucru': 'Work point' }

function shaped(text: string): string | null {
  // the sentences with a shape of their own come first: the short shapes below ("... nu există.") would otherwise take their endings
  for (const [shape, say] of SHAPES) {
    const hit = shape.exec(text)
    if (hit) return say(hit)
  }
  let m = /^(Direcția|Departamentul|Subdepartamentul|Postul|Punctul de lucru) (.+) nu există\.$/.exec(text)
  if (m) return `${KIND[m[1]]} ${m[2]} does not exist.`
  m = /^(Departamentul|Postul) (.+) există deja\.$/.exec(text)
  if (m) return `${KIND[m[1]]} ${m[2]} already exists.`
  m = /^Scrie un nume de cel mult (\d+) de caractere\.$/.exec(text)
  if (m) return `Write a name of at most ${m[1]} characters.`
  m = /^Departamentul „(.+)” nu are șef\.$/.exec(text)
  if (m) return `The department "${m[1]}" has no head.`
  m = /^Departamentul „(.+)” nu are șef: adaugă întâi un șef, apoi o echipă\.$/.exec(text)
  if (m) return `The department "${m[1]}" has no head: add a head first, then a team.`
  m = /^Există deja un loc cu numele „(.+)”\.$/.exec(text)
  if (m) return `There is already a place named "${m[1]}".`
  m = /^Nu se poate (aplica|reveni): (.+)$/.exec(text)
  if (m) return `${m[1] === 'aplica' ? 'It cannot be applied' : 'It cannot be reverted'}: ${trBuilder('en', m[2])}`
  return null
}

/** `3 posts` / `1 post`: the count with the right English noun. */
const count = (n: string, one: string, many: string): string => `${n} ${Number(n) === 1 ? one : many}`
/** `Ana, Dan și încă 2` as `Ana, Dan and 2 more`: the names are data and stay. */
const listed = (names: string): string => names.replace(/ și încă (\d+)$/, ' and $1 more')
const WHAT: Readonly<Record<string, string>> = { postul: 'the post', locul: 'the place', subdepartamentul: 'the sub-department', departamentul: 'the department', 'direcția': 'the division' }
const POST = '^Postul „(.+)” \\((.+?)\\)'

/**
 * The sentences that carry a name, a code or a count: what a change did (the green line and the log), what the checks found, and what
 * keeps a post, a department or a place from being deleted or a draft from being applied. Names and codes are kept as they were written.
 */
const SHAPES: readonly (readonly [RegExp, (m: RegExpExecArray) => string])[] = [
  // what a change did
  [/^(Direcția|Departamentul|Subdepartamentul) „(.+)” se numește acum „(.+)”\.$/, (m) => `${KIND[m[1]]} "${m[2]}" is now called "${m[3]}".`],
  [new RegExp(`${POST} se numește acum „(.+)”\\.$`), (m) => `Post "${m[1]}" (${m[2]}) is now called "${m[3]}".`],
  [/^Locul „(.+)” se numește acum „(.+)”\.$/, (m) => `Place "${m[1]}" is now called "${m[2]}".`],
  [/^Departament nou „(.+)” \((\d+)\) sub „(.+)”, cu șeful lui\.$/, (m) => `New department "${m[1]}" (${m[2]}) under "${m[3]}", with its head.`],
  [/^Subdepartament nou „(.+)” în „(.+)”, cu un șef de echipă\.$/, (m) => `New sub-department "${m[1]}" in "${m[2]}", with a team lead.`],
  [/^Post nou „(.+)” \((.+?)\), șef de echipă în „(.+)”\.$/, (m) => `New post "${m[1]}" (${m[2]}), team lead in "${m[3]}".`],
  [/^Post nou „(.+)” \((.+?)\) sub „(.+)”\.$/, (m) => `New post "${m[1]}" (${m[2]}) under "${m[3]}".`],
  [/^Scenă nouă „(.+)”, cu echipa tehnică din „(.+)”: (\d+) posturi în (\d+) echipe\.$/, (m) => `New stage "${m[1]}", with the technical team of "${m[2]}": ${count(m[3], 'post', 'posts')} in ${count(m[4], 'team', 'teams')}.`],
  [new RegExp(`${POST}, cu titularul lui (.*), răspunde acum lui „(.+)” \\((.+?)\\)\\.$`), (m) => `Post "${m[1]}" (${m[2]}), with its holder ${m[3]}, now reports to "${m[4]}" (${m[5]}).`],
  [/^Subdepartamentul „(.+)” \((\d+) posturi\) e acum în „(.+)”\.$/, (m) => `Sub-department "${m[1]}" (${count(m[2], 'post', 'posts')}) is now in "${m[3]}".`],
  [/^Departamentul „(.+)” \((\d+) posturi\) e acum în direcția „(.+)”\.$/, (m) => `Department "${m[1]}" (${count(m[2], 'post', 'posts')}) is now in the division "${m[3]}".`],
  [/^Șters (postul|locul|subdepartamentul|departamentul|direcția) „(.+?)”(?: \(([^()]+)\))?(?: cu (\d+) (?:post|posturi))?\.$/, (m) => `Deleted ${WHAT[m[1]]} "${m[2]}"${m[3] ? ` (${m[3]})` : ''}${m[4] ? ` with ${count(m[4], 'post', 'posts')}` : ''}.`],
  [/^(Anulat|Refăcut): (.+)$/, (m) => `${m[1] === 'Anulat' ? 'Undone' : 'Redone'}: ${trBuilder('en', m[2])}`],
  [/^Ciorna „(.+)” e acum structura evenimentului activ\.$/, (m) => `The draft "${m[1]}" is now the structure of the active event.`],
  [/^Structura de dinaintea ciornei „(.+)” e din nou cea activă\.$/, (m) => `The structure from before the draft "${m[1]}" is the active one again.`],
  // what a change is refused for
  [/^Ciorna are schimbări care nu se mai aplică \((.+)\)\. Repar-o înainte\.$/, (m) => `The draft has changes that no longer apply (${trBuilder('en', m[1])}). Fix it first.`],
  [/^Structura a fost schimbată de (\d+) ori după aplicare\. Revenirea ar desface mai mult decât aplicarea; nu se poate din demo\.$/, (m) => `The structure was changed ${count(m[1], 'time', 'times')} after the apply. Reverting would undo more than the apply; it cannot be done in the demo.`],
  [/^Sunt deja (\d+) ciorne: șterge una înainte să faci alta\.$/, (m) => `There are already ${m[1]} drafts: delete one before making another.`],
  [/^O ciornă ține cel mult (\d+) de schimbări; fă una nouă din șablon\.$/, (m) => `A draft holds at most ${m[1]} changes; make a new one from the template.`],
  [/^Postul (.+) există deja: alege alt număr pentru scenă\.$/, (m) => `Post ${m[1]} already exists: choose another number for the stage.`],
  [/^Postul (.+) nu se leagă de un șef de echipă al scenei model\.$/, (m) => `Post ${m[1]} is not tied to a team lead of the model stage.`],
  [/^Departamentul „(.+)” nu are șef căruia să-i raporteze (echipa|echipele)\.$/, (m) => `The department "${m[1]}" has no head for the ${m[2] === 'echipa' ? 'team' : 'teams'} to report to.`],
  [/^Subdepartamentul „(.+)” nu are șef de echipă: adaugă unul, apoi mută postul\.$/, (m) => `The sub-department "${m[1]}" has no team lead: add one, then move the post.`],
  [/^„(.+)” nu e de nivel mai înalt decât „(.+)”\.$/, (m) => `"${m[1]}" is not of a higher level than "${m[2]}".`],
  [/^Direcția „(.+)” nu are director\.$/, (m) => `The division "${m[1]}" has no director.`],
  [/^„(.+)” \((.+?)\) are (\d+) (?:subordonat|subordonați): mută-i sau șterge-i întâi\.$/, (m) => `"${m[1]}" (${m[2]}) has ${count(m[3], 'report', 'reports')}: move or delete them first.`],
  [/^(?:Un post de|(\d+) posturi de) în afara grupului răspund unor posturi care s-ar șterge \(de exemplu „(.+)”, (.+?)\): mută-le întâi\.$/, (m) => `${m[1] ? `${m[1]} posts outside the group report` : 'One post outside the group reports'} to posts that would be deleted (for example "${m[2]}", ${m[3]}): move them first.`],
  [/^Schimbarea lasă structura nevalidă: (.+)$/, (m) => `The change leaves the structure invalid: ${trBuilder('en', m[1])}`],
  [/^Nu se poate șterge: (.+)$/, (m) => `It cannot be deleted: ${sentences(m[1])}`],
  // what the checks found
  [new RegExp(`${POST} răspunde unui post care nu mai există\\.$`), (m) => `Post "${m[1]}" (${m[2]}) reports to a post that no longer exists.`],
  [new RegExp(`${POST} are șef „(.+)”, care nu e de nivel mai înalt\\.$`), (m) => `Post "${m[1]}" (${m[2]}) has the boss "${m[3]}", who is not of a higher level.`],
  [new RegExp(`${POST} nu are direcție\\.$`), (m) => `Post "${m[1]}" (${m[2]}) has no division.`],
  [new RegExp(`${POST} e într-un departament care nu există\\.$`), (m) => `Post "${m[1]}" (${m[2]}) is in a department that does not exist.`],
  [new RegExp(`${POST} e într-un subdepartament care nu există\\.$`), (m) => `Post "${m[1]}" (${m[2]}) is in a sub-department that does not exist.`],
  [new RegExp(`${POST} e într-un alt departament decât echipa lui\\.$`), (m) => `Post "${m[1]}" (${m[2]}) is in a different department from its team.`],
  [new RegExp(`${POST} stă la un punct de lucru care nu există\\.$`), (m) => `Post "${m[1]}" (${m[2]}) stands at a work point that does not exist.`],
  [/^(\d+) posturi nu răspund nimănui; trebuie să fie unul singur\.$/, (m) => `${m[1]} posts report to nobody; there must be exactly one.`],
  [/^Lanțul de șefi se închide în cerc la postul (.+)\.$/, (m) => `The chain of bosses closes in a circle at post ${m[1]}.`],
  [/^Subdepartamentul „(.+)” nu are departament\.$/, (m) => `The sub-department "${m[1]}" has no department.`],
  [/^Departamentul „(.+)” nu are direcție\.$/, (m) => `The department "${m[1]}" has no division.`],
  [/^Șeful departamentului „(.+)” nu are titular\.$/, (m) => `The head of the department "${m[1]}" has no holder.`],
  [/^Subdepartamentul „(.+)” nu are niciun post\.$/, (m) => `The sub-department "${m[1]}" has no post.`],
  // what keeps something from being deleted
  [/^(\d+) (?:titular e|titulari sunt) de tură acum \((.+)\)\. Așteaptă sfârșitul turei sau mută postul\.$/, (m) => `${count(m[1], 'holder is', 'holders are')} on shift now (${listed(m[2])}). Wait for the end of the shift or move the post.`],
  [/^(\d+) (?:post e|posturi sunt) trimise acum de Event Control în altă parte \((.+)\)\.$/, (m) => `${count(m[1], 'post is', 'posts are')} sent elsewhere by Event Control now (${listed(m[2])}).`],
  [/^Apare în lanțul a (\d+) (?:problemă deschisă|probleme deschise) din Event Control\.$/, (m) => `It appears in the chain of ${count(m[1], 'open issue', 'open issues')} in Event Control.`],
  [/^(\d+) (?:predare deschisă îl|predări deschise îl) are ca expeditor sau destinatar\.$/, (m) => `${count(m[1], 'open handover has', 'open handovers have')} it as sender or recipient.`],
  [/^(\d+) (?:factură neplătită|facturi neplătite) (?:are|au) aprobarea lui\.$/, (m) => `${count(m[1], 'unpaid invoice carries', 'unpaid invoices carry')} its approval.`],
  [/^Răspunde de (\d+) (?:contract activ|contracte active)\.$/, (m) => `It is responsible for ${count(m[1], 'active contract', 'active contracts')}.`],
  [/^(\d+) (?:cerere de marfă|cereri de marfă) făcute de el așteaptă un răspuns\.$/, (m) => `${count(m[1], 'goods request it made is', 'goods requests it made are')} waiting for an answer.`],
  [/^Apare în (\d+) (?:decizie înregistrată|decizii înregistrate); registrul nu se șterge, deci postul rămâne\.$/, (m) => `It appears in ${count(m[1], 'recorded decision', 'recorded decisions')}; the register is not deleted, so the post stays.`],
  [/^Apare în istoricul mesajelor \((\d+) (?:mesaj|mesaje), (\d+) (?:fir|fire)\); istoricul nu se rescrie\.$/, (m) => `It appears in the message history (${count(m[1], 'message', 'messages')}, ${count(m[2], 'thread', 'threads')}); the history is not rewritten.`],
  [/^Apare în (\d+) (?:predare închisă|predări închise) din istoric\.$/, (m) => `It appears in ${count(m[1], 'closed handover', 'closed handovers')} in the history.`],
  [/^A făcut (\d+) (?:mișcare de stoc|mișcări de stoc) pe registru\.$/, (m) => `It made ${count(m[1], 'stock movement', 'stock movements')} on the register.`],
  [/^(\d+) (?:contract|contracte) (?:aparține|aparțin) departamentului\.$/, (m) => `${count(m[1], 'contract belongs', 'contracts belong')} to the department.`],
  [/^(\d+) (?:firmă e administrată|firme sunt administrate) de departament\.$/, (m) => `${count(m[1], 'company is', 'companies are')} managed by the department.`],
  [/^(\d+) (?:predare deschisă|predări deschise) (?:privește|privesc) departamentul\.$/, (m) => `${count(m[1], 'open handover concerns', 'open handovers concern')} the department.`],
  [/^(\d+) (?:fir de mesaje|fire de mesaje) îl are ca participant\.$/, (m) => `${count(m[1], 'message thread has', 'message threads have')} it as a participant.`],
  [/^(\d+) (?:act|acte) din program cântă pe această scenă\.$/, (m) => `${count(m[1], 'act of the programme plays', 'acts of the programme play')} on this stage.`],
  [/^Apare în (\d+) (?:decizie înregistrată|decizii înregistrate)\.$/, (m) => `It appears in ${count(m[1], 'recorded decision', 'recorded decisions')}.`],
  [/^(\d+) (?:firmă lucrează|firme lucrează) acolo\.$/, (m) => `${count(m[1], 'company works', 'companies work')} there.`],
  [/^(\d+) (?:contract activ e legat|contracte active sunt legate) de loc\.$/, (m) => `${count(m[1], 'active contract is', 'active contracts are')} tied to the place.`],
  // what keeps a draft from being applied
  [/^(?:O cerere de trimitere e încă deschisă|(\d+) cereri de trimitere sunt încă deschise) spre sau dinspre ce dispare \(cerută de Event Control, cu răspunsul încă în așteptare sau omul pe drum\)\.$/, (m) => `${m[1] ? `${m[1]} dispatch requests are` : 'One dispatch request is'} still open to or from what disappears (asked by Event Control, with the answer still awaited or the person on the way).`],
  [/^(?:Un link de telefon|(\d+) linkuri de telefon) \(\/eu\) al unor posturi care dispar (?:mai deschide|mai deschid) pagina\. Revocă-l în „Coduri QR”\.$/, (m) => `${m[1] ? `${m[1]} phone links (/eu) of posts that disappear still open` : 'One phone link (/eu) of posts that disappear still opens'} the page. Revoke it under "QR codes".`],
  [/^(?:… )?și încă (\d+)$/, (m) => `and ${m[1]} more`],
]

/** Several sentences in a row (the reasons something cannot be deleted): each is turned on its own, the longest known one first. */
function sentences(text: string): string {
  const parts = text.split(/(?<=\.) /)
  const out: string[] = []
  for (let i = 0; i < parts.length; ) {
    let done = false
    for (let j = parts.length; j > i; j--) {
      const piece = parts.slice(i, j).join(' ')
      const en = EXACT[piece] ?? shaped(piece)
      if (en !== undefined && en !== null) {
        out.push(en)
        i = j
        done = true
        break
      }
    }
    if (!done) out.push(parts[i++])
  }
  return out.join(' ')
}

/** What the builder said, in the reader's language. */
export const trBuilder = (lang: Lang, text: string): string => (lang === 'ro' ? text : (EXACT[text] ?? shaped(text) ?? text))
