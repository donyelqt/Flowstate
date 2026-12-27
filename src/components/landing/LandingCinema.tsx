import Image from 'next/image';

const beats = [
  {
    index: '01',
    title: 'The day is already sorted.',
    body: 'Unfinished tasks due today or earlier collect in one list, ordered by priority. Open it and start at the top.',
    note: 'Due today or overdue',
    src: '/screenshots/landing/daily-plan.jpg',
    alt: 'The Flowstate daily plan list showing three open tasks with priorities and due dates.',
    caption: 'Daily plan',
  },
  {
    index: '02',
    title: 'Today, still attached to the plan.',
    body: 'The overview puts what is due today next to a plain-language guide to goals, milestones, tasks, and the daily plan. The whole system stays in view.',
    note: 'Up to 5 tasks shown',
    src: '/screenshots/landing/overview.jpg',
    alt: 'The Flowstate overview showing today’s tasks and a guide to how the pieces fit.',
    caption: 'Overview',
  },
  {
    index: '03',
    title: 'Momentum, without a spreadsheet.',
    body: 'Completion rate and 7-day and 30-day created-versus-completed trends use the tasks you create and finish.',
    note: '7-day and 30-day windows',
    src: '/screenshots/landing/analytics.jpg',
    alt: 'Flowstate analytics showing summary counts, completion rate, and 7-day and 30-day trend charts.',
    caption: 'Analytics',
  },
] as const;

export function LandingCinema() {
  return (
    <section className="landing-film" id="day" aria-labelledby="landing-film-title">
      <div className="landing-film-intro">
        <div className="landing-workflow-inner">
          <div className="landing-workflow-head">
            <h2 id="landing-film-title">A working day, end to end.</h2>
            <p>
              Follow one working day through the plan, the overview, and the feedback. Every frame
              is a real capture from the signed-in demo.
            </p>
          </div>
        </div>
      </div>

      <div className="landing-film-stage" data-film-stage>
        <div className="landing-film-rail" aria-hidden="true">
          <span>Inside the workspace</span>
          <span data-film-count>01 / 03</span>
        </div>

        {beats.map((beat) => (
          <article className="landing-film-beat" data-film-beat key={beat.index}>
            <div className="landing-film-copy">
              <p className="landing-film-index">{beat.index} / 03</p>
              <h3>{beat.title}</h3>
              <p className="landing-film-body">{beat.body}</p>
              <p className="landing-film-note">{beat.note}</p>
            </div>

            <figure className="landing-film-frame">
              <div className="landing-film-media">
                <Image
                  src={beat.src}
                  alt={beat.alt}
                  width={1440}
                  height={900}
                  sizes="(min-width: 900px) 56vw, 92vw"
                />
              </div>
              <figcaption className="landing-film-caption">
                {beat.index} / {beat.caption}
              </figcaption>
            </figure>
          </article>
        ))}

        <div className="landing-film-progress" aria-hidden="true">
          <div className="landing-film-progress-track">
            <i data-film-fill />
          </div>
          <div className="landing-film-steps">
            {beats.map((beat) => (
              <span className="landing-film-step" key={beat.index}>
                {beat.index} {beat.caption}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
