import Link from 'next/link'
import type { Lang } from '../../lib/i18n/lang'
import { SHOP_LANDING } from '../../lib/start'
import { campaigns, picture, products } from '../../domain/frontrow/catalog'
import { LangSwitch } from '../lang-switch'
import { OrbitBrand } from './brand'
import type { StoryData } from './data'
import { Arrow, ArtistMessage, GateStory, ScrollMotion, StudioSample, TeamTree } from './scenes'

function Intro({ ro }: { ro: boolean }) {
  return (
    <section className="orb-chapter orb-grid orb-intro" id="poveste">
      <div className="orb-print" data-reveal="">
        <div className="orb-poster" aria-hidden="true">
          <span>2013</span><span>2019</span>
        </div>
        <div className="orb-pass">
          <span className="orb-mono">All access</span>
          <strong>Andru Botezatu</strong>
          <span>{ro ? 'Organizator · QM Digital' : 'Organiser · QM Digital'}</span>
          <i aria-hidden="true" />
        </div>
      </div>
      <div data-reveal="">
        <p className="orb-kicker">01 / QM Digital</p>
        <h2>{ro ? 'Întâi organizator. Apoi AI.' : 'Organiser first. Then AI.'}</h2>
        <p className="orb-lead">{ro ? 'Sunt Andru Botezatu. Din 2013 până în 2019 am organizat peste 120 de evenimente de muzică electronică. În ultimii ani făceam două pe lună, cu aproximativ 750 de oameni la fiecare. Azi lucrez cu AI: am fondat ' : 'I’m Andru Botezatu. From 2013 to 2019 I ran over 120 electronic music events. In the last years that meant two a month, with around 750 people at each. Today I work with AI: I founded '}<a className="orb-company" href="https://apexqm.capital" target="_blank" rel="noopener noreferrer">apexqm.capital</a>{ro ? ' în Dubai Silicon Oasis, unde construim sisteme AI la comandă pentru companii mari.' : ' in Dubai Silicon Oasis, where we build custom AI systems for large companies.'}</p>
        <p>{ro ? 'Am văzut din teren cât de greu ții un eveniment în mână când informația e împrăștiată. De aici a pornit Orbit Nibiru: totul la un loc.' : 'I’ve seen on site how hard it is to hold an event together when information is scattered. That’s where Orbit Nibiru started: everything in one place.'}</p>
        <details className="orb-more">
          <summary>{ro ? 'De la Space Guild Events la Madagascar' : 'From Space Guild Events to Madagascar'}</summary>
          <p>{ro ? 'Evenimentele le-am făcut cu Space Guild Events: underground, mai ales RoMinimal, în România, Italia, Franța, Germania și Regatul Unit, cu echipe de până la 90 de oameni. Agenția lucra fără exclusivitate. În 2021, în pandemie, am pornit Space Guild Records și am semnat 21 de artiști, printre care Axel F (Crazy Frog), Dubphone, Kirik și Alia Paliant. Azi sunt rezident în Madagascar, unde am și un mic call center online pentru țări francofone.' : 'I ran those events with Space Guild Events: underground, mostly RoMinimal, in Romania, Italy, France, Germany and the UK, with crews of up to 90 people. The agency worked without exclusivity. In 2021, during the pandemic, I started Space Guild Records and signed 21 artists, including Axel F (Crazy Frog), Dubphone, Kirik and Alia Paliant. Today I’m a resident of Madagascar, where I also run a small online call centre for French-speaking countries.'}</p>
        </details>
        <details className="orb-more">
          <summary>{ro ? 'Cum am botezat QM Digital' : 'How I named QM Digital'}</summary>
          <p>{ro ? 'QM vine de la Quantavious Maximus, numele pe care i l-am dat primului meu agent, pe 30 noiembrie 2022. Folosesc ChatGPT din ziua lansării și estimez că am fost printre primii 0,1% dintre utilizatorii lui din lume. De atunci am pus în producție peste 200 de aplicații, site-uri și SaaS-uri, nu doar MVP-uri. Pentru mine, AI native înseamnă asta: pornesc de la principii de bază, pun ipotezele la îndoială și testez ce construiesc.' : 'QM stands for Quantavious Maximus, the name I gave my first agent on 30 November 2022. I’ve used ChatGPT since launch day, and I estimate I was among the first 0.1% of its users worldwide. Since then I’ve put over 200 apps, websites and SaaS products into production, not just MVPs. To me, AI native means this: I start from first principles, question assumptions and test what I build.'}</p>
        </details>
        <p className="orb-signature">QM Digital <span>/</span> Andru Botezatu &amp; Luca Georgescu</p>
      </div>
    </section>
  )
}

function FanStory({ lang }: { lang: Lang }) {
  const ro = lang === 'ro'
  const rewards = [
    { item: products[9], en: 'FrontRow hoodie' },
    { item: products[6], en: 'VIP concert upgrade' },
    { item: products[2], en: 'One day at NIBIRU' },
    { item: products[4], en: 'Concert backstage access' },
  ]
  return (
    <section className="orb-chapter" id="frontrow">
      <div className="orb-grid">
        <div data-reveal="">
          <p className="orb-kicker">06 / FrontRow · Jackpot UGC</p>
          <h2>Free Marketing Machine</h2>
          <p className="orb-lead">{ro ? 'În loc să plătești oameni pentru clipping, le dai fanilor misiuni. În FrontRow alegi ce filmează și ce postează. Cu Jackpot UGC, o piesă devine material pentru clipurile lor, pe canalele lor.' : 'Instead of paying people for clipping, you give fans missions. In FrontRow you decide what they film and post. With Jackpot UGC, a track becomes material for their clips, on their own channels.'}</p>
          <p>{ro ? 'Postarea e verificată, apoi fanul primește puncte și urcă în clasament. Punctele se schimbă pe premii și acces la festival.' : 'Each post is verified, then the fan earns points and climbs the leaderboard. Points are traded for rewards and festival access.'}</p>
        </div>
        <Link prefetch={false} href="/frontrow/misiuni" className="orb-mission" data-reveal="">
          <div className="orb-clip orb-clip-left" aria-hidden="true" />
          <div className="orb-clip orb-clip-right" aria-hidden="true" />
          <div className="orb-clip orb-clip-main">
            <span className="orb-mono">FrontRow / {ro ? 'Misiune' : 'Mission'}</span>
            <div>
              <strong>{ro ? 'Folosește piesa nouă în clipul tău.' : 'Use the new track in your video.'}</strong>
              <span>+{campaigns[0].points} {ro ? 'puncte de bază' : 'base points'} <Arrow /></span>
            </div>
          </div>
        </Link>
      </div>
      <div className="orb-shop-title">
        <h3>{ro ? 'Ce iei cu punctele' : 'What your points get you'}</h3>
        <Link className="orb-link" prefetch={false} href="/frontrow/shop">FrontRow Shop <Arrow /></Link>
      </div>
      <ul className="orb-rewards" data-reveal="">
        {rewards.map(({ item, en }) => (
          <li key={item.photo}>
            <div style={{ backgroundImage: 'url(' + picture(item.photo, 400) + ')' }} />
            <strong>{ro ? item.name : en}</strong>
            <span>{item.cost.toLocaleString(ro ? 'ro-RO' : 'en-GB')} {ro ? 'puncte' : 'points'}{item.crew ? ' · Crew' : ''}</span>
          </li>
        ))}
      </ul>
      <div className="orb-links">
        <Link prefetch={false} href="/consola/studio/jackpot/montaj">{ro ? 'Montaj UGC' : 'UGC editor'} <Arrow /></Link>
        <Link prefetch={false} href="/frontrow/clasament">{ro ? 'Clasament' : 'Leaderboard'} <Arrow /></Link>
      </div>
    </section>
  )
}

function Challenges({ ro }: { ro: boolean }) {
  const challenges = [
    ['Fans & Audience', ro ? 'Cu FrontRow și Jackpot UGC, fanii filmează și postează pentru festival.' : 'With FrontRow and Jackpot UGC, fans film and post for the festival.', '/frontrow'],
    ['Tools for Artists & Talents', ro ? 'Artistul aprobă cum apar imaginea și mesajul lui.' : 'The artist approves how their image and message are used.', '/consola/mesaj-artist'],
    ['Brand Partnerships', ro ? 'Partenerii își văd activările și veniturile pe care le aduc.' : 'Partners see their activations and the revenue they bring in.', '/consola/parteneri'],
    ['Live & Festivals', ro ? 'Event Control arată cine se ocupă de fiecare problemă din teren.' : 'Event Control shows who’s handling each issue on site.', '/control'],
    ['Content & Production', ro ? 'Echipa face imagini, video și audio în Studio.' : 'The team makes images, video and audio in Studio.', '/consola/studio/fani'],
  ]
  return (
    <section id="hackstage" className="orb-chapter orb-challenges">
      <div data-reveal="">
        <p className="orb-kicker">07 / Backstage AI</p>
        <h2>{ro ? 'Cinci challenge-uri. Le-am luat pe toate.' : 'Five challenges. We took all five.'}</h2>
        <p>{ro ? 'Puteam alege un singur challenge. Am construit câte un modul pentru fiecare dintre cele cinci, plus Jackpot UGC, toate pe același layer.' : 'We could have picked one challenge. We built a module for each of the five, plus Jackpot UGC, all on the same layer.'}</p>
      </div>
      <ol data-reveal="">
        {challenges.map(([name, text, href], i) => (
          <li key={name}><Link prefetch={false} href={href}>
            <span className="orb-mono">{String(i + 1).padStart(2, '0')}</span>
            <span><strong>{name}</strong><small>{text}</small></span><Arrow />
          </Link></li>
        ))}
      </ol>
    </section>
  )
}

export function OrbitStory({ lang, data, controlHref }: { lang: Lang; data: StoryData; controlHref: string }) {
  const ro = lang === 'ro'
  return (
    <main className="orb" id="orbit" lang={lang} data-testid="orbit-story">
      <ScrollMotion />
      <header className="orb-header">
        <a className="orb-brand" href="#orbit"><OrbitBrand /></a>
        <nav aria-label={ro ? 'Capitole' : 'Chapters'}>
          <a href="#poveste">{ro ? 'Despre noi' : 'About us'}</a>
          <a href="#control">Event Control</a>
          <a href="#studio">Studio AI</a>
          <a href="#frontrow">FrontRow</a>
        </nav>
        <div className="orb-actions">
          <LangSwitch className="orb-lang" />
          <Link className="orb-shortcut" href={SHOP_LANDING} data-testid="orbit-skip">{ro ? 'Bilete' : 'Tickets'} <Arrow /></Link>
        </div>
        <div className="orb-progress" aria-hidden="true" />
      </header>

      <section className="orb-hero">
        <div className="orb-sky" aria-hidden="true" />
        <div className="orb-hero-body">
          <p className="orb-kicker orb-tagline" lang="en">THE CROSSING POINT</p>
          <h1>{ro ? 'Ai vândut biletul.' : 'Ticket sold.'}<br /><em>{ro ? 'Ce urmează?' : 'What’s next?'}</em></h1>
          <p>{ro ? 'Cu Orbit Nibiru coordonezi echipa din teren, vinzi bilete și conectezi artiștii cu fanii. Totul într-un singur sistem, asistat de AI.' : 'Run your crew, sell tickets and connect artists with fans in Orbit Nibiru. One AI-powered operating system for live events.'}</p>
          <div className="orb-entry">
            <a className="orb-cta" href="#poveste">{ro ? 'Vezi cum merge' : 'See how it works'} <Arrow down /></a>
            <Link prefetch={false} className="orb-control" href={controlHref}>Event Control <Arrow /></Link>
          </div>
        </div>
        <div className="orb-stats">
          <a href="#echipa"><b>{data.departmentCount}</b>{ro ? 'departamente' : 'departments'}</a>
          <a href="#studio"><b>{data.workflows}</b>{ro ? 'workflows AI' : 'AI workflows'}</a>
          <a href="#hackstage"><b>5<span>+1</span></b>{ro ? 'challenges + Jackpot' : 'challenges + Jackpot'}</a>
          <a className="orb-scroll" href="#poveste"><span className="orb-mono">{ro ? 'Derulează' : 'Scroll'}</span><Arrow down /></a>
        </div>
      </section>
      <Intro ro={ro} />
      <GateStory ro={ro} />
      <StudioSample ro={ro} data={data} />
      <TeamTree ro={ro} data={data} />
      <ArtistMessage ro={ro} />
      <FanStory lang={lang} />
      <Challenges ro={ro} />
      <section className="orb-future" id="viitor">
        <div data-reveal="">
          <p className="orb-kicker">08 / <span className="orb-soon">Coming Soon</span></p>
          <h2>{ro ? 'După sold out, bilete VR.' : 'After sold out, VR tickets.'}</h2>
          <p>{ro ? 'Cine nu ajunge la festival va putea cumpăra un bilet virtual, mai ieftin, și va vedea concertul din dormitor, cu o cască VR. Pentru organizator, asta înseamnă locuri vândute și după ce capacitatea fizică s-a umplut.' : 'Fans who can’t make it will be able to buy a cheaper virtual ticket and watch the show from their bedroom with a VR headset. For the organiser, that means seats sold even after the venue is full.'}</p>
          <p>{ro ? 'Tot în plan: alegerea scenei în 360° și asistentul Studio AI, care va face dintr-un interviu scurt un workflow pe măsura ta.' : 'Also planned: 360° stage selection and the Studio AI assistant, which will build a custom workflow from a short interview.'}</p>
        </div>
      </section>
      <section className="orb-finish" id="bilete" data-reveal="">
        <p className="orb-kicker">{ro ? '09 / Demonstrație · Date de test' : '09 / Demo · Sample data'}</p>
        <h2>{ro ? 'Totul începe cu un bilet.' : 'It all starts with a ticket.'}</h2>
        <p>{ro ? 'Intră în magazinul de bilete și apasă „Intră în cont”. Pentru Event Control, alege „Organizator”.' : 'Open the ticket shop and tap “Log in”. For Event Control, choose “Organiser”.'}</p>
        <Link className="orb-cta" href={SHOP_LANDING} data-testid="orbit-tickets">{ro ? 'Intră în platformă' : 'Enter the platform'} <Arrow /></Link>
      </section>
      <footer className="orb-footer">
        <a className="orb-brand" href="#orbit"><OrbitBrand /></a>
        <small>QM Digital · Hackstage AI 2026</small>
        <Link href="/ghid" prefetch={false}>{ro ? 'Ghid de testare' : 'Testing guide'}</Link>
        <Link href="/start" prefetch={false}>{ro ? 'Tur ghidat' : 'Guided tour'}</Link>
        <a href="#orbit">{ro ? 'Sus ↑' : 'Top ↑'}</a>
      </footer>
    </main>
  )
}
