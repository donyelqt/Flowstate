import { DemoButton } from '@/components/auth/DemoButton';
import Nav from '@/components/Nav';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingWorkflow } from '@/components/landing/LandingWorkflow';

export default function HomePage() {
  return (
    <div className="landing">
      <Nav />
      <main id="main" className="landing-main">
        <LandingHero>
          <DemoButton />
        </LandingHero>
        <LandingWorkflow />
      </main>
      <LandingFooter />
    </div>
  );
}
