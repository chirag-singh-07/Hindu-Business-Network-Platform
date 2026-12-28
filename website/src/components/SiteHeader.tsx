import Image from 'next/image';
import Link from 'next/link';

const links = [
  { href: '/businesses', label: 'Business directory' },
  { href: '/requirements', label: 'Opportunities' },
  { href: '/city-groups', label: 'City groups' },
  { href: '/why-hbn', label: 'Our purpose' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/platform', label: 'What’s planned' },
  { href: '/membership', label: 'Membership' },
];

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/#top" scroll aria-label="Hindu Business Network home">
        <span className="brand-mark">
          <Image src="/hbn-logo.jpg" alt="" width={48} height={48} priority sizes="48px" />
        </span>
        <span className="brand-name">
          <strong>Hindu Business</strong>
          <span>Network</span>
        </span>
      </Link>

      <nav className="desktop-nav" aria-label="Main navigation">
        {links.map((link) => <Link key={link.href} href={link.href} scroll>{link.label}</Link>)}
      </nav>

      <Link className="header-cta" href="https://members.hindubusinessnetwork.in/login">
        Member sign in <span aria-hidden="true">↗</span>
      </Link>

      <details className="mobile-nav">
        <summary aria-label="Open navigation menu">
          <span></span><span></span>
        </summary>
        <nav aria-label="Mobile navigation">
          {links.map((link) => <Link key={link.href} href={link.href} scroll>{link.label}</Link>)}
          <Link href="https://members.hindubusinessnetwork.in/login">Member sign in <span aria-hidden="true">↗</span></Link>
        </nav>
      </details>
    </header>
  );
}
