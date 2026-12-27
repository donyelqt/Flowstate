'use client';

import { useEffect } from 'react';

type LenisLike = {
  raf: (time: number) => void;
  on: (event: 'scroll', callback: () => void) => void;
  destroy: () => void;
};

function splitWords(element: HTMLElement) {
  if (element.dataset.motionSplit === 'true') {
    return;
  }

  if (element.querySelector('a, em, strong, br')) {
    return;
  }

  const text = (element.textContent || '').trim();
  const parts = text.split(/(\s+)/);

  element.textContent = '';
  element.setAttribute('aria-label', text);

  parts.forEach((part) => {
    if (!part.trim()) {
      element.appendChild(document.createTextNode(part));
      return;
    }

    const mask = document.createElement('span');
    const word = document.createElement('span');

    mask.className = 'motion-word-mask';
    word.className = 'motion-word';
    word.textContent = part;
    mask.setAttribute('aria-hidden', 'true');
    mask.appendChild(word);
    element.appendChild(mask);
  });

  element.dataset.motionSplit = 'true';
}

export function LandingMotion() {
  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};

    const setup = async () => {
      const [{ gsap }, { ScrollTrigger }, lenisModule] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ]);

      if (cancelled) {
        return;
      }

      const root = document.querySelector<HTMLElement>('.landing');

      if (!root) {
        return;
      }

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const cinemaQuery = window.matchMedia('(min-width: 64rem)');

      if (reduceMotion || !cinemaQuery.matches) {
        return;
      }

      gsap.registerPlugin(ScrollTrigger);

      let filmEl: HTMLElement | null = null;
      let resizeObserver: ResizeObserver | null = null;

      const ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-reveal-text]', root).forEach((element) => {
          splitWords(element);

          const words = element.querySelectorAll<HTMLElement>('.motion-word');

          if (!words.length) {
            return;
          }

          gsap.fromTo(
            words,
            { yPercent: 110, autoAlpha: 0, filter: 'blur(8px)' },
            {
              yPercent: 0,
              autoAlpha: 1,
              filter: 'blur(0px)',
              duration: 0.9,
              ease: 'power4.out',
              stagger: 0.045,
              scrollTrigger: {
                trigger: element,
                start: 'top 84%',
                once: true,
              },
            },
          );
        });

        gsap.utils.toArray<HTMLElement>('[data-reveal-group]', root).forEach((group) => {
          const items = gsap.utils.toArray<HTMLElement>('[data-reveal-item]', group);

          if (!items.length) {
            return;
          }

          gsap.fromTo(
            items,
            { y: 30, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.9,
              ease: 'power3.out',
              stagger: 0.08,
              scrollTrigger: {
                trigger: group,
                start: 'top 84%',
                once: true,
              },
            },
          );
        });

        gsap.utils.toArray<HTMLElement>('[data-reveal]', root).forEach((element) => {
          if (element.closest('[data-reveal-group]')) {
            return;
          }

          gsap.fromTo(
            element,
            { y: 30, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.9,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: element,
                start: 'top 86%',
                once: true,
              },
            },
          );
        });

        const film = root.querySelector<HTMLElement>('.landing-film');
        const manifestoFigure = root.querySelector<HTMLElement>('.landing-manifesto-figure');
        filmEl = film;

        if (!film) {
          return;
        }

        try {
          film.classList.add('is-cinema');

          const beats = gsap.utils.toArray<HTMLElement>('[data-film-beat]', film);
          const frames = gsap.utils.toArray<HTMLElement>('.landing-film-frame', film);
          const fill = film.querySelector<HTMLElement>('[data-film-fill]');
          const steps = gsap.utils.toArray<HTMLElement>('.landing-film-step', film);
          const count = film.querySelector<HTMLElement>('[data-film-count]');

          if (beats.length !== 3 || frames.length !== 3 || !fill) {
            film.classList.remove('is-cinema');
            return;
          }

          gsap.set(beats.slice(1), { autoAlpha: 0, y: 44 });
          gsap.set(beats[0], { autoAlpha: 1, y: 0 });
          gsap.set(frames, { scale: 1.03 });

          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: film,
              start: () => film.getBoundingClientRect().top + window.scrollY,
              end: () => film.getBoundingClientRect().top + window.scrollY + film.offsetHeight,
              scrub: 1.1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const index = self.progress < 0.42 ? 0 : self.progress < 0.72 ? 1 : 2;

                steps.forEach((step, stepIndex) => {
                  step.classList.toggle('is-active', stepIndex === index);
                });

                if (count) {
                  count.textContent = `${String(index + 1).padStart(2, '0')} / 03`;
                }

                if (fill) {
                  gsap.set(fill, { scaleX: self.progress });
                }
              },
            },
          });

          ScrollTrigger.refresh();

          window.setTimeout(() => ScrollTrigger.refresh(), 400);

          let lastHeight = film.getBoundingClientRect().height;
          const observer = new ResizeObserver((entries) => {
            const height = entries[0]?.contentRect.height ?? 0;

            if (Math.abs(height - lastHeight) < 1) {
              return;
            }

            lastHeight = height;
            ScrollTrigger.refresh();
          });

          observer.observe(film);
          resizeObserver = observer;

          timeline
            .fromTo(frames[0], { scale: 1.03 }, { scale: 1, duration: 0.34, ease: 'none' }, 0)
            .to(beats[0], { autoAlpha: 0, y: -36, duration: 0.1, ease: 'none' }, 0.34)
            .fromTo(
              beats[1],
              { autoAlpha: 0, y: 44 },
              { autoAlpha: 1, y: 0, duration: 0.14, ease: 'none' },
              0.36,
            )
            .fromTo(frames[1], { scale: 1.03 }, { scale: 1, duration: 0.3, ease: 'none' }, 0.36)
            .to(beats[1], { autoAlpha: 0, y: -36, duration: 0.1, ease: 'none' }, 0.66)
            .fromTo(
              beats[2],
              { autoAlpha: 0, y: 44 },
              { autoAlpha: 1, y: 0, duration: 0.14, ease: 'none' },
              0.68,
            )
            .fromTo(frames[2], { scale: 1.03 }, { scale: 1, duration: 0.3, ease: 'none' }, 0.68);
        } catch {
          film.classList.remove('is-cinema');
          gsap.set(gsap.utils.toArray<HTMLElement>('[data-film-beat]', film), {
            clearProps: 'all',
          });
          gsap.set(gsap.utils.toArray<HTMLElement>('.landing-film-frame', film), {
            clearProps: 'scale',
          });
        }

        if (manifestoFigure) {
          const image = manifestoFigure.querySelector<HTMLImageElement>('img');

          gsap
            .timeline({
              scrollTrigger: {
                trigger: manifestoFigure,
                start: 'top 84%',
                once: true,
              },
            })
            .fromTo(
              manifestoFigure,
              { clipPath: 'inset(0 0 100% 0)' },
              { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'power4.out' },
            )
            .fromTo(image, { scale: 1.06 }, { scale: 1, duration: 1.2, ease: 'power3.out' }, 0);
        }
      }, root);

      const smoothScroll = window.matchMedia('(pointer: fine)').matches
        ? new (
            lenisModule.default as new (options: {
              lerp: number;
              smoothWheel: boolean;
              wheelMultiplier: number;
              anchors: boolean;
            }) => LenisLike
          )({
            lerp: 0.08,
            smoothWheel: true,
            wheelMultiplier: 0.9,
            anchors: true,
          })
        : null;

      if (smoothScroll) {
        smoothScroll.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => smoothScroll.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      }

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener('load', refresh);
      document.fonts?.ready.then(refresh).catch(() => {});

      dispose = () => {
        window.removeEventListener('load', refresh);
        document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
        smoothScroll?.destroy();
        if (smoothScroll) {
          gsap.ticker.remove((time) => smoothScroll.raf(time * 1000));
          gsap.ticker.lagSmoothing(500);
        }
        filmEl?.classList.remove('is-cinema');
        resizeObserver?.disconnect();
        ctx.revert();
      };
    };

    setup().catch(() => {
      // Keep the readable stacked layout if motion cannot initialize.
    });

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  return null;
}
