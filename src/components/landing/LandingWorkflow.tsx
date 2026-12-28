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
      <div className="landing-workflow-inner">
        <header className="landing-workflow-head">
          <h2 id="landing-workflow-title">How the pieces fit.</h2>
          <p>
            Set the outcome, mark the checkpoints, and give each piece of work a place. Then open
            today’s plan and start at the top.
          </p>
        </header>

        <div className="landing-chain-board">
          <span className="landing-chain-rail" aria-hidden="true" />
          <ol className="landing-chain">
            {pieces.map((piece) => (
              <li className="landing-chain-item" key={piece.term}>
                <span className="landing-tape" aria-hidden="true" />
                <span className="landing-chain-term">{piece.term}</span>
                <span className="landing-chain-detail">{piece.detail}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
