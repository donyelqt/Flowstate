import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingWorkflow } from '@/components/landing/LandingWorkflow';

export default function HomePage() {
  return (
    <div className="landing">
      <LandingHero />
      <LandingWorkflow />
      <LandingFooter />
    </div>
  );
}
