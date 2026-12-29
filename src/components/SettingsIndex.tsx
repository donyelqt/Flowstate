'use client';

import { useState } from 'react';

import { SettingsAccountForm } from '@/components/SettingsAccountForm';
import { ThemePreference } from '@/components/ThemePreference';

type Section = 'account' | 'appearance';

export function SettingsIndex({ name, email }: { name: string; email: string }) {
  const [section, setSection] = useState<Section>('account');

  return (
    <div className="settings-index">
      <div className="settings-index-layout">
        <nav className="settings-index-nav" aria-label="Settings sections">
          <button
            type="button"
            aria-current={section === 'account' ? 'page' : undefined}
            onClick={() => setSection('account')}
          >
            Account
          </button>
          <button
            type="button"
            aria-current={section === 'appearance' ? 'page' : undefined}
            onClick={() => setSection('appearance')}
          >
            Appearance
          </button>
        </nav>

        <div className="settings-index-content">
          {section === 'account' ? (
            <section className="panel" aria-labelledby="settings-account-title">
              <h2 id="settings-account-title">Account</h2>
              <p className="panel-note">Used for your workspace and emails.</p>
              <SettingsAccountForm name={name} email={email} />
            </section>
          ) : (
            <section className="panel" aria-labelledby="settings-appearance-title">
              <h2 id="settings-appearance-title">Appearance</h2>
              <p className="panel-note">Choose the theme and paper for this device.</p>
              <ThemePreference />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
