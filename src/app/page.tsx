import { DemoButton } from '@/components/auth/DemoButton';
import Nav from '@/components/Nav';
import { LandingCinema } from '@/components/landing/LandingCinema';
import { LandingClose } from '@/components/landing/LandingClose';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingHero } from '@/components/landing/LandingHero';
import { LandingManifesto } from '@/components/landing/LandingManifesto';
import { LandingMotion } from '@/components/landing/LandingMotion';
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
        <LandingCinema />
        <LandingManifesto />
        <LandingClose />
        <LandingMotion />
      </main>
      <LandingFooter />
    </div>
  );
}
