import Image from 'next/image';

export function LandingManifesto() {
  return (
    <section className="landing-manifesto" id="goal" aria-labelledby="landing-manifesto-title">
      <div className="landing-workflow-inner">
        <div className="landing-manifesto-grid">
          <div className="landing-manifesto-copy">
            <h2 id="landing-manifesto-title" data-reveal-text>
              The path stays visible.
            </h2>
            <div className="landing-manifesto-copy-text" data-reveal-group>
              <p className="landing-manifesto-lede" data-reveal-item>
                Milestones are checkpoints inside the goal. Tasks sit underneath. Open a goal and
                the whole path is visible in one place.
              </p>
              <p className="landing-manifesto-body" data-reveal-item>
                No new tab, no second app, no reconstructing the plan from memory. The demo
                workspace includes a goal, its milestones, and the tasks under them, so the path can
                be checked, not just described.
              </p>
            </div>
          </div>

          <figure className="landing-manifesto-figure" data-reveal>
            <div className="landing-manifesto-media">
              <Image
                src="/screenshots/landing/goal-detail.jpg"
                alt="Flowstate goal detail showing milestones and tasks for one goal."
                width={1440}
                height={900}
                sizes="(min-width: 900px) 48vw, 92vw"
              />
            </div>
            <figcaption className="landing-manifesto-caption">
              Goal detail: milestones and tasks for one goal.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
