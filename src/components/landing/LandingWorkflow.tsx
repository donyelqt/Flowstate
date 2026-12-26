const pieces = [
  {
    term: 'Goal',
    detail: 'An outcome with a deadline and a clear status.',
  },
  {
    term: 'Milestone',
    detail: 'A checkpoint toward the goal, marked off in order.',
  },
  {
    term: 'Task',
    detail: 'Concrete work under a goal, with a priority and optional due date.',
  },
  {
    term: 'Daily plan',
    detail: 'Unfinished tasks due today or earlier, collected in priority order.',
  },
] as const;

export function LandingWorkflow() {
  return (
    <section className="landing-workflow" aria-labelledby="landing-workflow-title">
      <div className="container landing-workflow-grid">
        <div className="landing-workflow-intro">
          <h2 id="landing-workflow-title">One chain from goal to today.</h2>
          <p>
            Set the outcome, mark the checkpoints, and give each piece of work a place. Then open
            today’s plan and start at the top.
          </p>
        </div>
        <ol className="landing-pieces">
          {pieces.map((piece) => (
            <li className="landing-piece" key={piece.term}>
              <h3>{piece.term}</h3>
              <p>{piece.detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
