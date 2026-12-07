import { ArrowUpRight, Globe2 } from 'lucide-react'
import './footer.css'

const eneba = 'https://www.eneba.com'
const discounts = `${eneba}/promo/eneba-discount`
const privacy = `${eneba}/privacy-policy`

const footerGroups = [
  {
    heading: 'About Eneba',
    links: [
      ['About us', `${eneba}/about-us`],
      ['Contact us', `${eneba}/contacts`],
      ['Careers', 'https://jobs.ashbyhq.com/eneba'],
      ['Eneba Trust & Transparency', `${eneba}/is-eneba-legit`],
      ['Engineering', 'https://engineering.eneba.com/'],
    ],
  },
  {
    heading: 'Buy',
    links: [
      ['How to buy', `${eneba}/support/article/how-to-buy-on-eneba`],
      ['Collections', `${eneba}/collections`],
      ['Discounts', discounts],
    ],
  },
  {
    heading: 'Help',
    links: [
      ['FAQ', `${eneba}/support`],
      ['How to activate game', `${eneba}/support/activation-guides`],
      ['Create a ticket', `${eneba}/support`],
      ['Return policy', `${eneba}/support/article/refund-after-product-purchase`],
    ],
  },
  {
    heading: 'Community',
    links: [
      ['Gaming news', `${eneba}/hub/`],
      ['Giveaways', `${eneba}/giveaways`],
      ['Become affiliate', `${eneba}/become-affiliate`],
      ['Snakzy: Play and Earn', `${eneba}/snakzy`],
    ],
  },
  {
    heading: 'Business',
    links: [
      ['Sell on Eneba', `${eneba}/sell-with-eneba`],
      ['Advertise with Us', `${eneba}/promo/advertise-with-us`],
    ],
  },
]

const socialLinks = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/enebaglobal/',
    icon: <path d="M14 21v-8h3l.5-3H14V8c0-1 .4-1.5 1.7-1.5h1.9V3.7A21 21 0 0 0 15 3c-2.8 0-4.4 1.6-4.4 4.5V10H8v3h2.6v8z" fill="currentColor" />,
  },
  {
    name: 'X',
    href: 'https://x.com/eneba_games',
    icon: <path d="M3 3h5l13 18h-5zM21 3l-7.6 8.1M3 21l7.6-8.2" fill="none" stroke="currentColor" strokeWidth="1.4" />,
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/enebagames/',
    icon: <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </>,
  },
  {
    name: 'Discord',
    href: 'https://discord.gg/enebagames',
    icon: <path d="M4 3h16a2 2 0 0 1 2 2v17l-4-3H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 5a13 13 0 0 0-2 6 11 11 0 0 0 3.6 1.8l.7-1.2-1-.5a10 10 0 0 0 7.4 0l-1 .5.7 1.2A11 11 0 0 0 19 14a13 13 0 0 0-2-6l-2.5-.7-.4.8a10 10 0 0 0-4.2 0l-.4-.8L7 8Zm2.7 2.9c-1.5 0-1.5 2.6 0 2.6s1.5-2.6 0-2.6Zm4.6 0c-1.5 0-1.5 2.6 0 2.6s1.5-2.6 0-2.6Z" fill="currentColor" fillRule="evenodd" />,
  },
  {
    name: 'Reddit',
    href: 'https://www.reddit.com/r/Enebagames/',
    icon: <>
      <path d="m12 10 1-5 5 1" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="19" cy="6" r="2" fill="currentColor" />
      <path d="M5 11a2.5 2.5 0 1 0-2 4.2C3 18.5 7 21 12 21s9-2.5 9-5.8a2.5 2.5 0 1 0-2-4.2 13 13 0 0 0-14 0Zm4 2.1a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm6 0a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm-6.2 3.8a.6.6 0 0 1 .8 0 3.9 3.9 0 0 0 4.8 0 .6.6 0 1 1 .8.8 5.1 5.1 0 0 1-6.4 0 .6.6 0 0 1 0-.8Z" fill="currentColor" fillRule="evenodd" />
    </>,
  },
]

const paymentMarks = [
  { name: 'Eneba Wallet', asset: 'wallet', width: 66, height: 21 },
  { name: 'PayPal', asset: 'braintree_paypal', width: 55, height: 15 },
  { name: 'Visa and Mastercard', asset: 'payrails_card', width: 66, height: 21 },
  { name: 'Apple Pay', asset: 'payrails_apple_pay', width: 24, height: 10 },
  { name: 'Google Pay', asset: 'payrails_google_pay', width: 26, height: 10 },
  { name: 'Crypto', asset: 'nuvei_crypto', width: 39, height: 21 },
]

export function Footer() {
  return <footer className="eneba-footer" aria-label="Eneba internship demo footer">
    <div className="eneba-footer-payments">
      <ul className="eneba-footer-inner" aria-label="Payment brands shown on Eneba’s official store">
        {paymentMarks.map(({ name, asset, width, height }) => <li key={name}>
          <img
            src={`/brand/payments/${asset}.svg`}
            alt={name}
            width={width}
            height={height}
            loading="lazy"
          />
        </li>)}
      </ul>
    </div>

    <div className="eneba-footer-inner eneba-footer-body">
      <nav className="eneba-footer-directory" aria-label="Official Eneba resources">
        {footerGroups.map(({ heading, links }) => <div key={heading}>
          <h2>{heading}</h2>
          <ul>
            {links.map(([label, url]) => <li key={label}><a href={url}>{label}</a></li>)}
          </ul>
        </div>)}

        <div>
          <h2>Follow us</h2>
          <ul className="eneba-footer-socials">
            {socialLinks.map(({ name, href, icon }) => <li key={name}>
              <a href={href} aria-label={`Eneba on ${name}`} title={name}>
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
              </a>
            </li>)}
          </ul>
          <div className="eneba-footer-award" aria-label="PCMag Editor’s Choice badge shown on Eneba’s official store" role="img">
            <span><strong>PC</strong><small>MAG</small></span>
            <b>Editor's<br />Choice</b>
          </div>
        </div>

        <div>
          <h2>See Eneba’s reviews on</h2>
          <a className="eneba-footer-trustpilot" href="https://www.trustpilot.com/review/eneba.com">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m12 1 2.7 8.3h8.7l-7 5.1 2.7 8.3-7.1-5.1-7.1 5.1 2.7-8.3-7-5.1h8.7z" fill="#00b67a" />
              <path d="m12 17.6 4.4-3.2.6 1.9z" fill="#005128" />
            </svg>
            Trustpilot
          </a>
          <a className="eneba-footer-trustpilot-stars" href="https://www.trustpilot.com/review/eneba.com">
            <img src="/brand/trustpilot-stars-4.5.svg" width="145" height="27" alt="See Eneba’s rating on Trustpilot" loading="lazy" />
          </a>
        </div>
      </nav>

      <div className="eneba-footer-details">
        <div>
          <h2>Get personalized game deals</h2>
          <a className="eneba-footer-newsletter" href={`${discounts}#:~:text=Never%20miss%20a%20deal%20again!`}>
            <span>Eneba newsletter</span>
            <strong>Subscribe on Eneba <ArrowUpRight size={14} aria-hidden="true" /></strong>
          </a>
          <p>You can unsubscribe at any time. Visit Eneba’s <a href={privacy}>Privacy notice</a> for more information.</p>
        </div>
        <span className="eneba-footer-locale"><Globe2 size={15} aria-hidden="true" /> English <span aria-hidden="true">|</span> EUR</span>
      </div>

      <div className="eneba-footer-legal">
        <p>Independent Eneba internship demo. Purchases and keys are for demonstration only.</p>
        <p>Official Eneba: <a href={`${eneba}/terms-and-conditions`}>Terms and Conditions</a>, <a href={privacy}>Privacy notice</a>.</p>
      </div>
    </div>
  </footer>
}
