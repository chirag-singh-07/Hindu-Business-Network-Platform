import Image from 'next/image';
import Link from 'next/link';

const legalLinks = [
  { href: '/legal', label: 'Legal centre' },
  { href: '/privacy-policy', label: 'Privacy' },
  { href: '/terms-of-service', label: 'Terms' },
  { href: '/refund-policy', label: 'Refund policy' },
  { href: '/community-guidelines', label: 'Community guidelines' },
  { href: '/advertising-policy', label: 'Advertising policy' },
  { href: '/cookie-policy', label: 'Cookies' },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main section-wrap">
        <Link className="brand footer-brand" href="/#top" aria-label="Hindu Business Network home">
          <span className="brand-mark">
            <Image src="/hbn-logo.jpg" alt="" width={44} height={44} sizes="44px" />
          </span>
          <span className="brand-name"><strong>Hindu Business</strong><span>Network</span></span>
        </Link>
        <p className="footer-note">A more connected business community, built on trust.</p>
        <nav className="footer-nav" aria-label="Main footer navigation">
          <Link href="/businesses">Business directory</Link>
          <Link href="/city-groups">City groups & events</Link>
          <Link href="/why-hbn">Our purpose</Link>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/platform">What’s planned</Link>
          <Link href="/membership">Membership</Link>
        </nav>
      </div>
      <div className="footer-legal section-wrap">
        <nav aria-label="Legal and policy pages">
          {legalLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}</Link>)}
        </nav>
      </div>
      <div className="footer-bottom section-wrap">
        <span>© {new Date().getFullYear()} Hindu Business Network</span>
        <span>Made for meaningful business.</span>
      </div>
    </footer>
  );
}
