'use client';

import { useEffect } from 'react';

type LenisLike = {
  raf: (time: number) => void;
  on: (event: 'scroll', callback: () => void) => void;
  destroy: () => void;
};

type LenisOptions = {
  lerp: number;
  smoothWheel: boolean;
  wheelMultiplier: number;
  anchors: boolean;
};

type ContextLike = {
  revert: () => void;
};

function splitWords(element: HTMLElement) {
  if (element.dataset.motionSplit === 'true') {
    return;
  }

  if (element.querySelector('a, em, strong, br')) {
    return;
  }

  const text = (element.textContent || '').trim();

  if (!text) {
    return;
  }

  const parts = text.split(/(\s+)/);

  element.dataset.motionOriginal = element.innerHTML;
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

function restoreSplit(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-motion-split]').forEach((element) => {
    const original = element.dataset.motionOriginal;

    if (original) {
      element.innerHTML = original;
      delete element.dataset.motionOriginal;
    }

    element.removeAttribute('data-motion-split');
    element.removeAttribute('aria-label');
  });
}

function animateHero(root: HTMLElement, gsap: typeof import('gsap').gsap) {
  const heading = root.querySelector<HTMLElement>('.landing-copy h1');
  const lede = root.querySelector<HTMLElement>('.landing-lede');
  const actions = root.querySelector<HTMLElement>('.landing-actions');
  const goal = root.querySelector<HTMLElement>('.landing-goal');
  const tabs = gsap.utils.toArray<HTMLElement>('.landing-stack .landing-tab', root);
  const today = root.querySelector<HTMLElement>('.landing-today');
  const thread = root.querySelector<HTMLElement>('.landing-thread');
  const next = root.querySelector<HTMLElement>('.landing-next');

  const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });

  if (heading) {
    timeline.fromTo(
      heading,
      { clipPath: 'inset(0 0 100% 0)' },
      { clipPath: 'inset(0 0 0% 0)', duration: 1.05, ease: 'power4.out' },
    );
  }

  if (goal) {
    timeline.fromTo(
      goal,
      { y: 36, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 1 },
      0.05,
    );
  }

  if (lede) {
    timeline.fromTo(
      lede,
      { y: 24, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.9 },
      0.12,
    );
  }

  if (thread) {
    timeline.fromTo(thread, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9 }, 0.2);
  }

  if (actions) {
    timeline.fromTo(
      actions,
      { y: 20, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.85 },
      0.22,
    );
  }

  if (tabs.length) {
    timeline.fromTo(
      tabs,
      { y: 24, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.85, stagger: 0.08 },
      0.28,
    );
  }

  if (today) {
    timeline.fromTo(
      today,
      { y: 28, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.95 },
      0.42,
    );
  }

  if (next) {
    timeline.fromTo(
      next,
      { y: 24, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.9 },
      0.5,
    );
  }
}

function animateWorkflow(
  root: HTMLElement,
  gsap: typeof import('gsap').gsap,
) {
  const board = root.querySelector<HTMLElement>('.landing-chain-board');
  const rail = root.querySelector<HTMLElement>('.landing-chain-rail');
  const items = gsap.utils.toArray<HTMLElement>('.landing-chain-item', board ?? root);

  if (!board) {
    return;
  }

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: board,
      start: 'top 82%',
      once: true,
    },
  });

  if (rail) {
    timeline.fromTo(
      rail,
      { scaleX: 0 },
      { scaleX: 1, duration: 1, ease: 'power3.out' },
      0,
    );
  }

  if (items.length) {
    timeline.fromTo(
      items,
      { y: 28, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08 },
      0.12,
    );
  }
}

function animateManifesto(
  root: HTMLElement,
  gsap: typeof import('gsap').gsap,
) {
  const figure = root.querySelector<HTMLElement>('.landing-manifesto-figure');
  const image = figure?.querySelector<HTMLImageElement>('img');

  if (!figure || !image) {
    return;
  }

  gsap
    .timeline({
      scrollTrigger: {
        trigger: figure,
        start: 'top 84%',
        once: true,
      },
    })
    .fromTo(
      figure,
      { clipPath: 'inset(0 0 100% 0)' },
      { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'power4.out' },
    )
    .fromTo(image, { scale: 1.06 }, { scale: 1, duration: 1.2, ease: 'power3.out' }, 0);
}

function animateCloseNote(
  root: HTMLElement,
  gsap: typeof import('gsap').gsap,
) {
  const note = root.querySelector<HTMLElement>('.landing-close-note');

  if (!note) {
    return;
  }

  gsap.fromTo(
    note,
    { y: 36, autoAlpha: 0 },
    {
      y: 0,
      autoAlpha: 1,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: note,
        start: 'top 86%',
        once: true,
      },
    },
  );
}

function animateFilm(
  root: HTMLElement,
  gsap: typeof import('gsap').gsap,
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger,
) {
  const film = root.querySelector<HTMLElement>('.landing-film');

  if (!film || !window.matchMedia('(min-width: 64rem)').matches) {
    return;
  }

  const beats = gsap.utils.toArray<HTMLElement>('[data-film-beat]', film);
  const frames = gsap.utils.toArray<HTMLElement>('.landing-film-frame', film);
  const fill = film.querySelector<HTMLElement>('[data-film-fill]');
  const steps = gsap.utils.toArray<HTMLElement>('.landing-film-step', film);
  const count = film.querySelector<HTMLElement>('[data-film-count]');

  if (beats.length !== 3 || frames.length !== 3 || !fill) {
    film.classList.remove('is-cinema');
    return;
  }

  film.classList.add('is-cinema');
  gsap.set(beats.slice(1), { autoAlpha: 0, y: 44 });
  gsap.set(beats[0], { autoAlpha: 1, y: 0 });
  gsap.set(frames, { scale: 1.03 });
  gsap.set(fill, { scaleX: 0 });

  gsap
    .timeline({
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

          gsap.set(fill, { scaleX: self.progress });
        },
      },
    })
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

  ScrollTrigger.refresh();
}

export function LandingMotion() {
  useEffect(() => {
    let cancelled = false;
    let building = false;
    let generation = 0;
    let ctx: ContextLike | null = null;
    let lenisDestroy: (() => void) | null = null;
    let tickerCleanup: (() => void) | null = null;
    let loadHandler: (() => void) | null = null;
    let refreshTimer: number | undefined;

    const root = document.querySelector<HTMLElement>('.landing');
    const desktopQuery = window.matchMedia('(min-width: 64rem)');
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!root) {
      return;
    }

    const restore = () => {
      restoreSplit(root);

      const film = root.querySelector<HTMLElement>('.landing-film');

      film?.classList.remove('is-cinema');
      film?.querySelectorAll<HTMLElement>('[data-film-beat]').forEach((element) => {
        element.style.opacity = '';
        element.style.transform = '';
        element.style.visibility = '';
      });
      film?.querySelectorAll<HTMLElement>('.landing-film-frame').forEach((element) => {
        element.style.transform = '';
      });

      const fill = film?.querySelector<HTMLElement>('[data-film-fill]');

      if (fill) {
        fill.style.transform = '';
      }

      film?.querySelectorAll<HTMLElement>('.landing-film-step').forEach((step) => {
        step.classList.remove('is-active');
      });

      const count = film?.querySelector<HTMLElement>('[data-film-count]');

      if (count) {
        count.textContent = '01 / 03';
      }
    };

    const teardown = () => {
      generation += 1;

      if (ctx) {
        ctx.revert();
        ctx = null;
      }

      if (lenisDestroy) {
        lenisDestroy();
        lenisDestroy = null;
      }

      if (tickerCleanup) {
        tickerCleanup();
        tickerCleanup = null;
      }

      if (loadHandler) {
        window.removeEventListener('load', loadHandler);
        loadHandler = null;
      }

      if (refreshTimer !== undefined) {
        window.clearTimeout(refreshTimer);
        refreshTimer = undefined;
      }

      restore();
    };

    const build = async () => {
      if (building) {
        return;
      }

      building = true;

      if (ctx) {
        teardown();
      }

      const id = ++generation;

      try {
        if (reduceQuery.matches) {
          teardown();
          return;
        }

        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);

        if (cancelled || id !== generation) {
          return;
        }

        if (reduceQuery.matches) {
          teardown();
          return;
        }

        const lenisModule =
          desktopQuery.matches && window.matchMedia('(pointer: fine)').matches
            ? await import('lenis')
            : null;

        if (cancelled || id !== generation) {
          return;
        }

        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          animateHero(root, gsap);
          animateWorkflow(root, gsap);
          animateManifesto(root, gsap);
          animateCloseNote(root, gsap);
          animateFilm(root, gsap, ScrollTrigger);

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
            if (
              element.closest('[data-reveal-group]') ||
              element.classList.contains('landing-manifesto-figure') ||
              element.classList.contains('landing-close-note')
            ) {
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
        }, root);

        if (lenisModule && window.matchMedia('(pointer: fine)').matches) {
          const instance = new (lenisModule.default as new (options: LenisOptions) => LenisLike)({
            lerp: 0.08,
            smoothWheel: true,
            wheelMultiplier: 0.9,
            anchors: true,
          });

          instance.on('scroll', ScrollTrigger.update);

          const raf = (time: number) => instance.raf(time * 1000);

          gsap.ticker.add(raf);
          gsap.ticker.lagSmoothing(0);
          lenisDestroy = () => instance.destroy();
          tickerCleanup = () => {
            gsap.ticker.remove(raf);
            gsap.ticker.lagSmoothing(500);
          };
        }

        const refresh = () => {
          if (id === generation && !cancelled) {
            ScrollTrigger.refresh();
          }
        };

        loadHandler = refresh;
        window.addEventListener('load', refresh);
        document.fonts?.ready.then(refresh).catch(() => {});
        refreshTimer = window.setTimeout(refresh, 400);
        ScrollTrigger.refresh();
      } catch {
        if (id === generation) {
          teardown();
        }
      } finally {
        building = false;
      }
    };

    const applyMode = () => {
      if (cancelled) {
        return;
      }

      if (reduceQuery.matches || !desktopQuery.matches) {
        teardown();
        return;
      }

      void build();
    };

    desktopQuery.addEventListener('change', applyMode);
    reduceQuery.addEventListener('change', applyMode);
    void build();

    return () => {
      cancelled = true;
      teardown();
      desktopQuery.removeEventListener('change', applyMode);
      reduceQuery.removeEventListener('change', applyMode);
    };
  }, []);

  return null;
}