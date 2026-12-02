'use client';

import { useEffect } from 'react';

export default function MotionReveal() {
  useEffect(() => {
    let active = true;
    let revertAnimations: (() => void) | undefined;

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

        gsap.to('.orbit-one', { rotation: '+=360', duration: 90, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
        gsap.to('.orbit-two', { rotation: '-=360', duration: 120, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
      });
      revertAnimations = () => media.revert();
    };

    const requestIdle = window.setTimeout(() => void initialize(), 160);
    return () => {
      active = false;
      window.clearTimeout(requestIdle);
      revertAnimations?.();
    };
  }, []);

  return null;
}
