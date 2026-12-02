'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export default function PageLoadingMotion() {
  const pathname = usePathname();
  const [showIntro, setShowIntro] = useState(false);
  const hasMounted = useRef(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasMounted.current && !reducedMotion) {
      hasMounted.current = true;
      setShowIntro(true);
    }
    hasMounted.current = true;

    const clearRouteIndicator = window.setTimeout(() => {
      document.documentElement.removeAttribute('data-route-loading');
    }, 420);

    const handleNavigationStart = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
      document.documentElement.setAttribute('data-route-loading', 'true');
    };

    document.addEventListener('click', handleNavigationStart);
    return () => {
      window.clearTimeout(clearRouteIndicator);
      document.removeEventListener('click', handleNavigationStart);
    };
  }, [pathname]);

  return (
    <>
      <div className="route-loading-indicator" aria-hidden="true" />
      {showIntro && (
        <div className="intro-loader" role="status" aria-label="Loading Hindu Business Network" onAnimationEnd={() => setShowIntro(false)}>
          <div className="intro-loader-orbit" aria-hidden="true" />
          <Image src="/hbn-logo.jpg" alt="" width={72} height={72} priority className="intro-loader-logo" />
          <span className="intro-loader-name">Hindu Business Network</span>
          <span className="intro-loader-caption">Business grows stronger together</span>
        </div>
      )}
    </>
  );
}
