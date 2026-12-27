type DemoButtonProps = {
  label?: string;
};

export function DemoButton({ label = 'Try demo' }: DemoButtonProps) {
  return (
    <form action="/api/auth/demo" method="post" className="demo-form">
      <button className="btn-secondary demo-button landing-cta" type="submit">
        {label}
      </button>
    </form>
  );
}
