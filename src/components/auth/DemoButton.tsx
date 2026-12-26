export function DemoButton() {
  return (
    <form action="/api/auth/demo" method="post" className="demo-form">
      <button className="btn-secondary demo-button landing-cta" type="submit">
        Try demo
      </button>
    </form>
  );
}