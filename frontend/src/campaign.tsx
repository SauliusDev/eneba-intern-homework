import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useResource, type Catalog } from './api'
import { LoadState, ProductGrid } from './ui'

const underTen = '/store/games?maxPrice=1000&sort=price'

function CampaignShelf({ heading, query, link, id }: { heading: string; query: string; link: string; id?: string }) {
  const content = useResource<Catalog>(`/products?${query}`)
  return <section className="campaign-shelf" id={id}>
    <h2>{heading}</h2>
    {content.data ? <ProductGrid items={content.data.items.slice(0, 5)} quickActions /> : <LoadState {...content} label="Loading offers…" />}
    <div className="home-show-all"><Link className="button outline" to={link}>Show all <ArrowRight size={17} /></Link></div>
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
      <CampaignShelf id="cheap-game-picks" heading="Cheap games everyone's playing" query="type=game&sort=deals" link="/store/games?sort=deals" />
      <CampaignShelf heading="Games Under €10" query="type=game&maxPrice=1000&sort=price" link={underTen} />
      <CampaignShelf heading="Xbox Games Under €10" query="type=game&platform=Xbox&maxPrice=1000&sort=price" link={`${underTen}&platform=Xbox`} />
      <CampaignShelf heading="Game Points Under €10" query="type=top-up&maxPrice=1000&sort=price" link="/store?type=top-up&maxPrice=1000&sort=price" />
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
  </div>
}
