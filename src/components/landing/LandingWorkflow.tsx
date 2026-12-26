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
            today&apos;s plan and start at the top.
          </p>
        </div>
        <ol className="landing-chain">
          {pieces.map((piece, index) => (
            <li className="landing-chain-item" key={piece.term}>
              <span className="landing-chain-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="landing-chain-term">{piece.term}</span>
              <span className="landing-chain-detail">{piece.detail}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
