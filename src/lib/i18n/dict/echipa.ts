import { defineDict } from '../define'

/** The page of the teams (`/echipa`): the tasks the organiser's decision gives to transport, technical, communication and support. Task titles are built by the code of the decision and go through `glossary-programme`. */
export const echipa = defineDict({
  ro: {
    'ec.title': 'Echipa',
    'ec.sub': 'Sarcinile de la organizator, pe echipe. Se actualizează singure. Date de test.',
    'ec.programme': 'Programul',
    'ec.none': 'Nicio sarcină acum.',
    'ec.none.text': 'Când organizatorul hotărăște ce se întâmplă cu un concert, sarcinile apar aici singure.',
    'ec.team.transport': 'Transport',
    'ec.team.tehnic': 'Tehnic',
    'ec.team.comunicare': 'Comunicare',
    'ec.team.suport': 'Suport',
    'ec.count': '{done} din {n} gata',
    'ec.status.de_facut': 'de făcut',
    'ec.status.preluat': 'preluat',
    'ec.status.gata': 'gata',
    'ec.take': 'Am preluat',
    'ec.finish': 'Gata',
  },
  en: {
    'ec.title': 'The team',
    'ec.sub': "The organiser's tasks, by team. They update by themselves. Test data.",
    'ec.programme': 'The programme',
    'ec.none': 'No task right now.',
    'ec.none.text': 'When the organiser decides what happens to a concert, the tasks show up here by themselves.',
    'ec.team.transport': 'Transport',
    'ec.team.tehnic': 'Technical',
    'ec.team.comunicare': 'Communication',
    'ec.team.suport': 'Support',
    'ec.count': '{done} of {n} done',
    'ec.status.de_facut': 'to do',
    'ec.status.preluat': 'taken',
    'ec.status.gata': 'done',
    'ec.take': 'I took it',
    'ec.finish': 'Done',
  },
})
