'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function MotionReveal() {
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    let revertAnimations: (() => void) | undefined;
    let scrollFrame = 0;
    let settleFrame = 0;

    scrollFrame = window.requestAnimationFrame(() => {
      settleFrame = window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
    });

    const initialize = async () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (!active) return;

      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
          const staggerChildren = element.dataset.reveal === 'stagger'
            ? Array.from(element.children)
            : [];
          const targets: HTMLElement[] = staggerChildren.length
            ? staggerChildren as HTMLElement[]
            : [element];

          gsap.fromTo(
            targets,
            { autoAlpha: 0, y: 22 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.75,
              ease: 'power2.out',
              stagger: staggerChildren.length ? 0.12 : 0,
              scrollTrigger: { trigger: element, start: 'top 86%', once: true },
            },
          );
        });

        const orbitOne = document.querySelector('.orbit-one');
        const orbitTwo = document.querySelector('.orbit-two');
        if (orbitOne) gsap.to(orbitOne, { rotation: '+=360', duration: 90, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
        if (orbitTwo) gsap.to(orbitTwo, { rotation: '-=360', duration: 120, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
      });
      revertAnimations = () => media.revert();
    };

    const requestIdle = window.setTimeout(() => void initialize(), 160);
    return () => {
      active = false;
      window.cancelAnimationFrame(scrollFrame);
      window.cancelAnimationFrame(settleFrame);
      window.clearTimeout(requestIdle);
      revertAnimations?.();
    };
  }, [pathname]);

  return null;
}
