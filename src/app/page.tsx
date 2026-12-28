import { DemoButton } from '@/components/auth/DemoButton';
import Nav from '@/components/Nav';
import { DayStory } from '@/components/landing/DayStory';
import { LandingClose } from '@/components/landing/LandingClose';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingManifesto } from '@/components/landing/LandingManifesto';
import { LandingMotion } from '@/components/landing/LandingMotion';
import { LandingWorkflow } from '@/components/landing/LandingWorkflow';

import './day-story.css';

export default function HomePage() {
  return (
    <div className="landing">
      <Nav />
      <main id="main" className="landing-main">
        <LandingHero>
          <DemoButton />
        </LandingHero>
        <LandingWorkflow />
        <DayStory />
        <LandingManifesto />
        <LandingClose />
        <LandingMotion />
      </main>
      <LandingFooter />
    </div>
  );
}
