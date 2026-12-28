'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';

const chapters = [
  {
    time: '09:00',
    index: '01',
    title: 'Plan the day.',
    body: 'The plan collects what is due today or overdue, in priority order. Start at the top.',
    src: '/screenshots/landing/daily-plan.jpg',
    alt: 'The Flowstate daily plan listing open tasks with priorities and due dates.',
  },
  {
    time: '14:00',
    index: '02',
    title: 'Protect the focus.',
    body: 'The overview keeps today’s work next to a plain-language guide to goals, milestones, and tasks.',
    src: '/screenshots/landing/overview.jpg',
    alt: 'The Flowstate overview showing today’s tasks and a guide to how the pieces fit.',
  },
  {
    time: '18:00',
    index: '03',
    title: 'Close the loop.',
    body: 'Completion and the created-versus-completed trends show what the day actually produced.',
    src: '/screenshots/landing/analytics.jpg',
    alt: 'Flowstate analytics showing summary counts, completion rate, and 7-day and 30-day trend charts.',
  },
] as const;

export function DayStory() {
  const pinRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pin = pinRef.current;

    if (!pin) {
      return;
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const desktop = window.matchMedia('(min-width: 1024px)').matches;

    if (reduce || !desktop) {
      return;
    }

    let cancelled = false;
    let context: { revert: () => void } | null = null;

    const build = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);

      if (cancelled) {
        return;
      }

      gsap.registerPlugin(ScrollTrigger);

      context = gsap.context(() => {
        const track = pin.querySelector<HTMLElement>('.day-track');
        const fill = pin.querySelector<HTMLElement>('.day-progress span');
        const count = pin.querySelector<HTMLElement>('.day-hud-count');

        if (!track || !fill || !count) {
          return;
        }

        const tween = gsap.to(track, {
          x: () => -2 * window.innerWidth,
          ease: 'none',
          scrollTrigger: {
            trigger: pin,
            start: 'top top',
            end: () => `+=${pin.offsetHeight}`,
            scrub: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const index = self.progress < 1 / 3 ? 0 : self.progress < 2 / 3 ? 1 : 2;

              count.textContent = `${String(index + 1).padStart(2, '0')} / 03`;
              gsap.set(fill, { scaleX: self.progress });
            },
          },
        });

        const refresh = () => {
          if (!cancelled) {
            ScrollTrigger.refresh();
          }
        };

        window.addEventListener('load', refresh);
        document.fonts?.ready.then(refresh).catch(() => {});
        window.setTimeout(refresh, 400);

        return tween;
      }, pin);
    };

    void build();

    return () => {
      cancelled = true;
      context?.revert();
      context = null;
    };
  }, []);

  return (
    <section className="story-day" id="story-day" aria-labelledby="day-title">
      <div className="landing-workflow-inner">
        <header className="story-head">
          <p className="story-kicker">02 / One day</p>
          <h2 id="day-title">A day, in three moves.</h2>
          <p className="story-lede">
            Plan the morning. Protect the focus. Close the loop. Scroll to move through the day.
          </p>
        </header>
      </div>

      <div className="day-pin" ref={pinRef}>
        <div className="day-viewport">
          <div className="day-hud">
            <span>One day</span>
            <span className="day-hud-count">01 / 03</span>
            <span className="day-hud-hint">Scroll to move</span>
          </div>

          <div className="day-track">
            {chapters.map((chapter) => (
              <article
                className={`day-panel day-panel--${chapter.index === '03' ? 'ink' : chapter.index === '02' ? 'card' : 'paper'}`}
                key={chapter.index}
              >
                <div className="day-copy">
                  <span className="day-time">{chapter.time}</span>
                  <span className="day-index">{chapter.index} / 03</span>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.body}</p>
                </div>
                <figure className="day-media">
                  <Image
                    src={chapter.src}
                    alt={chapter.alt}
                    width={1440}
                    height={900}
                    sizes="(min-width: 1024px) 48vw, 92vw"
                  />
                </figure>
              </article>
            ))}
          </div>

          <div className="day-progress" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    </section>
  );
}