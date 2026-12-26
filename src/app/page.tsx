import { DemoButton } from '@/components/auth/DemoButton';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingWorkflow } from '@/components/landing/LandingWorkflow';

export default function HomePage() {
  return (
    <div className="landing">
      <LandingHero>
        <DemoButton />
      </LandingHero>
      <LandingWorkflow />
      <LandingFooter />
    </div>
  );
}