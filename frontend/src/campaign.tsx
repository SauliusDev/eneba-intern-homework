import { ArrowRight, Gift, LockKeyhole, Play, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResource, type Catalog } from './api'
import { LoadState, ProductGrid } from './ui'
import './campaign.css'

const underTen = '/store/games?maxPrice=1000&sort=price'
const dawnTitle = 'Warhammer 40,000: Dawn of War IV'
const dawnQuery = `type=game&q=${encodeURIComponent(dawnTitle)}`
const gtaQuery = 'type=game&q=Grand+Theft+Auto+VI&platform=PlayStation'
const demoDay = 7

function shelfItems(items: Catalog['items'], mixPlatforms: boolean) {
  if (!mixPlatforms) return items.slice(0, 5)

  // Give each platform a slot before repeating it, in the API's order within each platform.
  const byPlatform = new Map<string, number>()
  return items.map(item => {
    const position = byPlatform.get(item.platform) ?? 0
    byPlatform.set(item.platform, position + 1)
    return { item, position }
  }).sort((a, b) => a.position - b.position).slice(0, 5).map(({ item }) => item)
}

function CampaignShelf({ heading, query, link, id, note, mixPlatforms = false }: {
  heading: string; query: string; link?: string; id?: string; note?: string; mixPlatforms?: boolean
}) {
  const content = useResource<Catalog>(`/products?${query}`)
  return <section className="campaign-shelf" id={id} tabIndex={id ? -1 : undefined}>
    <h2>{heading}</h2>
    {note && <p className="campaign-sample-note">{note}</p>}
    {!content.data ? <LoadState {...content} label="Loading offers…" />
      : content.data.items.length ? <ProductGrid items={shelfItems(content.data.items, mixPlatforms)} quickActions />
      : <p>No matching offers right now.</p>}
    {link && <div className="home-show-all"><Link className="button outline" to={link}>Show all <ArrowRight size={17} /></Link></div>}
  </section>
}

export function CheapGames() {
  return <div className="cheap-games">
    <section className="cheap-campaign">
      <div className="container cheap-campaign-content">
        <div><h1>Games up to 90% off!*</h1><p>Discover cheap game keys for PC and console. Compare sellers and find your next game.</p>
          <a className="button yellow" href="#cheap-game-picks">Shop cheap games <ArrowRight size={18} /></a>
          <small>*Official campaign artwork. Demo catalog prices are shown below.</small>
        </div>
        <img src="/eneba-home/cheap-games-campaign.png" alt="" width="600" height="417" />
      </div>
    </section>
    <div className="container campaign-body">
      <CampaignShelf id="cheap-game-picks" heading="Cheap games everyone's playing" query="type=game&sort=deals" link="/store/games?sort=deals" mixPlatforms />
      <CampaignShelf heading="Games Under €10" query="type=game&maxPrice=1000&sort=price" link={underTen} mixPlatforms />
      <CampaignShelf heading="Xbox Games Under €10" query="type=game&platform=Xbox&maxPrice=1000&sort=price"
        link={`${underTen}&platform=Xbox`} note="Global region labels on this shelf are illustrative demo values." />
      <CampaignShelf heading="Game Points Under €10" query="type=top-up&maxPrice=1000&sort=price" link="/store?type=top-up&maxPrice=1000&sort=price" />
      <CampaignShelf heading="Nintendo Games Under €10" query="type=game&platform=Nintendo&maxPrice=1000&sort=price" link={`${underTen}&platform=Nintendo`} />
    </div>
  </div>
}

export function MobileTopUps() {
  return <div className="container campaign-body topup-campaign">
    <section className="topup-campaign-intro">
      <h1>Top Up PUBG UC, Free Fire Diamonds, and more Mobile Games!</h1>
      <p>Compare demo top-up offers for your favorite games.</p>
      <a className="button yellow" href="#top-up-picks">Browse top ups <ArrowRight size={18} /></a>
    </section>
    <CampaignShelf heading="Direct Top Ups" query="type=top-up&sort=popular" link="/store?type=top-up" id="top-up-picks" />
    <section className="topup-steps"><h2>How direct top-up works</h2>
      <ol><li>Choose your game</li><li>Pick a denomination</li><li>Compare seller offers</li><li>Try the demo checkout</li></ol>
      <p>This demo delivers sample keys and never asks for your game account details.</p>
    </section>
    <section className="campaign-shelf topup-faq">
      <h2>Frequently asked questions</h2>
      <details className="activation-details">
        <summary>What is a mobile game top-up?</summary>
        <p>A top-up adds currency such as PUBG Mobile UC or Free Fire Diamonds to a game account. You can compare denominations here using sample offers.</p>
      </details>
      <details className="activation-details">
        <summary>Will a demo top-up credit my game account?</summary>
        <p>No. Demo checkout does not send currency to any game account, and the sample key cannot be redeemed.</p>
      </details>
    </section>
  </div>
}

export function GtaCampaign() {
  const editions = useResource<Catalog>(`/products?${gtaQuery}`)
  const trailer = useRef<HTMLDialogElement>(null)
  const [trailerOpen, setTrailerOpen] = useState(false)
  const playStationWallet = 'platform=PlayStation&region=United+States'
  const xboxWallet = 'platform=Xbox&region=United+States'
  return <div className="gta-campaign">
    <div className="container campaign-body">
      <section className="gta-hero">
        <div className="gta-intro">
          <h1>Call in sick –</h1>
          <h2><span>GTA VI</span> is here!</h2>
          <p>Head back to Vice City. Compare sample Grand Theft Auto VI editions for PS5 or browse console gift cards. Demo keys are not redeemable.</p>
          <a className="button yellow" href="#gta-editions">View sample offers <ArrowRight size={18} /></a>
        </div>
        <button type="button" className="gta-trailer" aria-label="Play the Grand Theft Auto VI trailer" onClick={() => {
          trailer.current?.showModal()
          setTrailerOpen(true)
        }}>
          <img src="/eneba-home/gta/title.png" alt="" width="600" height="473" />
          <span><Play size={28} fill="currentColor" /></span>
        </button>
      </section>
      <dialog className="gta-video-dialog" ref={trailer} aria-label="Grand Theft Auto VI trailer" onClose={() => setTrailerOpen(false)}>
        <form method="dialog"><button type="submit" aria-label="Close trailer"><X size={24} /></button></form>
        {trailerOpen && <iframe src="https://www.youtube-nocookie.com/embed/VQRLujxTm3c?autoplay=1" title="Grand Theft Auto VI – Trailer 2" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen />}
      </dialog>
      <section className="campaign-shelf" id="gta-editions">
        <h2>GTA VI is coming!</h2>
        {editions.data ? <ProductGrid items={editions.data.items} quickActions /> : <LoadState {...editions} label="Loading GTA VI offers…" />}
        <p className="gta-demo-note">Sample editions and offers for the internship demo. Keys are not redeemable.</p>
      </section>
      <CampaignShelf heading="PlayStation Store Gift Cards" query={`type=gift-card&${playStationWallet}`}
        link={`/store/gaming-gift-cards?${playStationWallet}`} note="Sample U.S. wallet credit for PlayStation Store purchases." />
      <CampaignShelf heading="Xbox Gift Cards" query={`type=gift-card&${xboxWallet}`}
        link={`/store/gaming-gift-cards?${xboxWallet}`} note="Sample U.S. wallet credit for Microsoft Store purchases." />
    </div>
  </div>
}

export function AdventCalendar() {
  const deal = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)

  function openDeal(button: HTMLButtonElement) {
    opener.current = button
    deal.current?.showModal()
  }

  return <div className="seasonal-campaign advent-campaign">
    <div className="container campaign-body">
      <section className="seasonal-hero">
        <div className="seasonal-copy">
          <h1>Advent drops:</h1>
          <p className="seasonal-subtitle">One featured <strong>demo deal</strong></p>
          <p className="advent-callout"><strong>24 calendar doors.</strong> Only day {demoDay} opens. Behind it is a sample Advent offer from the demo catalog.</p>
          <p>Gift shopping? Pick an Eneba Gift Card for the gamer on your list, or browse games under €10 for friends and family.</p>
          <p><strong>Demo day {demoDay}</strong> · Sample offer only</p>
          <button type="button" className="button yellow seasonal-cta" onClick={event => openDeal(event.currentTarget)}>Find deal</button>
        </div>
        <img className="seasonal-art" src="/eneba-home/advent-campaign.png" alt="" width="600" height="417" />
      </section>
      <section className="advent-calendar" aria-labelledby="advent-calendar-title">
        <h2 id="advent-calendar-title">Hit up our <span>Advent Calendar</span></h2>
        <p>Open day {demoDay} to reveal a sample deal. All other days are unavailable.</p>
        <ol className="advent-doors" aria-label="Advent calendar doors">
          {Array.from({ length: 24 }, (_, index) => {
            const day = index + 1
            const active = day === demoDay
            return <li key={day}>
              <button type="button" disabled={!active} aria-label={active ? `Open day ${day} sample deal` : `Day ${day}, unavailable`}
                onClick={event => openDeal(event.currentTarget)}>
                {active ? <Gift size={22} aria-hidden="true" /> : <LockKeyhole size={16} aria-hidden="true" />}
                <span>{day}</span>
              </button>
            </li>
          })}
        </ol>
      </section>
      <dialog className="advent-deal" ref={deal} aria-labelledby="advent-deal-title" onClose={() => opener.current?.focus()}>
        <form method="dialog"><button type="submit" className="icon-button" aria-label="Close deal"><X size={22} aria-hidden="true" /></button></form>
        <h2 id="advent-deal-title">Day {demoDay} sample deal</h2>
        <p>Compare demo seller offers for Portal 2. No coupon or redeemable key is provided.</p>
        <Link className="button yellow" to="/game/portal-2#seller-offers">View sample offer <ArrowRight size={17} aria-hidden="true" /></Link>
      </dialog>
      <CampaignShelf heading="Eneba Gift Cards" query="type=gift-card&platform=Eneba" link="/store/eneba-gift-cards" />
      <CampaignShelf heading="Games Under €10" query="type=game&maxPrice=1000&sort=price" link={underTen} mixPlatforms />
      <section className="campaign-shelf campaign-guide" aria-labelledby="advent-gift-guide">
        <h2 id="advent-gift-guide">Find the perfect gift</h2>
        <p>Give them the choice with a gift card, or find a game under €10 if you already know what they like.</p>
        <ul>
          <li><Link to="/store/eneba-gift-cards">Browse Eneba Gift Cards</Link></li>
          <li><Link to="/store/gaming-gift-cards">Browse gaming gift cards</Link></li>
          <li><Link to={underTen}>Browse games under €10</Link></li>
        </ul>
      </section>
      <section className="campaign-shelf campaign-guide" aria-labelledby="advent-digital-ideas">
        <h2 id="advent-digital-ideas">Digital gift ideas</h2>
        <p>Try these sample listings. For wallet credit, check that the card’s region matches the recipient’s account.</p>
        <ul>
          <li><Link to="/game/steam-wallet-10-usd">Steam Wallet Gift Card $10</Link></li>
          <li><Link to="/game/nintendo-eshop-20-usd">Nintendo eShop Gift Card $20</Link></li>
          <li><Link to="/game/portal-2">Portal 2</Link></li>
        </ul>
      </section>
    </div>
  </div>
}

export function DawnCampaign() {
  return <div className="seasonal-campaign dawn-campaign">
    <div className="container campaign-body">
      <section className="seasonal-hero">
        <div className="seasonal-copy">
          <h1>Lead your armies</h1>
          <p className="seasonal-subtitle">with <strong>Warhammer 40K: Dawn of War 4 key!</strong></p>
          <p>The strategy series returns to its roots. Command iconic factions, build your armies, and fight for control of the planet Kronus in Warhammer 40,000: Dawn of War IV.</p>
          <a className="button yellow seasonal-cta" href="#dawn-offers">To war!</a>
        </div>
        <img className="seasonal-art" src="/eneba-home/dawn-campaign.png" alt="" width="600" height="417" />
      </section>
      <CampaignShelf id="dawn-offers" heading="Warhammer 40K games" query={dawnQuery} link={`/store/games?${dawnQuery}`}
        note="Sample offers for the internship demo. Keys are not redeemable." />
      <section className="campaign-shelf dawn-features">
        <h2>Warhammer 40K: Dawn of War IV key features</h2>
        <ul>
          <li><h3>Choose Your Army</h3><p>Command the Space Marines, Orks, Necrons or Adeptus Mechanicus.</p></li>
          <li><h3>Execute Your Strategy</h3><p>Build your base, rally your forces and fight for control of Kronus.</p></li>
          <li><h3>Make Your Stand</h3><p>Lead your faction through the campaign or test your tactics in multiplayer.</p></li>
        </ul>
      </section>
      <section className="campaign-shelf dawn-related">
        <h2>You will also love:</h2>
        <p>Explore more strategy games from the demo catalog.</p>
        <ul>
          <li><Link to="/game/civilization-v">Sid Meier’s Civilization V</Link></li>
          <li><Link to="/game/slay-the-spire">Slay the Spire</Link></li>
          <li><Link to="/game/balatro">Balatro</Link></li>
        </ul>
        <Link className="button outline" to="/category/strategy">Browse strategy games <ArrowRight size={17} aria-hidden="true" /></Link>
      </section>
      <section className="campaign-shelf campaign-guide" aria-labelledby="dawn-universe">
        <h2 id="dawn-universe">More from the 40K Universe</h2>
        <p>Compare the Dawn of War IV demo listings, or explore other 40K games on the official Eneba storefront.</p>
        <ul>
          <li><Link to={`/store/games?${dawnQuery}`}>Browse Dawn of War IV demo listings</Link></li>
          <li><a href="https://www.eneba.com/steam-warhammer-40-000-dawn-of-war-goty-steam-key-global">Dawn of War on Eneba</a></li>
          <li><a href="https://www.eneba.com/steam-warhammer-40-000-boltgun-pc-steam-key-global">Boltgun on Eneba</a></li>
          <li><a href="https://www.eneba.com/steam-warhammer-40-000-darktide-pc-steam-key-global">Darktide on Eneba</a></li>
        </ul>
      </section>
    </div>
  </div>
}

export function UpcomingGames() {
  return <div className="container campaign-body upcoming-campaigns">
    <h1>Upcoming games</h1>
    <p>Explore the campaigns and compare sample editions. These listings are for the internship demo; no pre-order or redeemable key is provided.</p>
    <nav aria-label="Upcoming game campaigns">
      <Link className="button outline" to="/promo/gta-6-keys">Grand Theft Auto VI campaign</Link>
      <Link className="button outline" to="/promo/warhammer-game-keys">Dawn of War IV campaign</Link>
    </nav>
    <CampaignShelf heading="Grand Theft Auto VI" query={gtaQuery} />
    <CampaignShelf heading={dawnTitle} query={dawnQuery} />
  </div>
}
