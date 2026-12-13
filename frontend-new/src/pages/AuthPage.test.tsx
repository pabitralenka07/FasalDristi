import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { readAuthSession, signOutUser } from '../lib/auth';
import type { MandiInfo } from '../types/advisor';
import { AuthPage } from './AuthPage';

const MANDIS: MandiInfo[] = [
  { id: 'Hindol', name: 'Hindol', district: 'Dhenkanal', first_date: '2022-01-01', last_date: '2026-03-15' },
  { id: 'Udala', name: 'Udala', district: 'Mayurbhanj', first_date: '2021-01-01', last_date: '2026-03-15' },
];

describe('AuthPage', () => {
  beforeEach(async () => {
    signOutUser();
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('starts an in-memory demo farmer session without collecting phone, name, or password', () => {
    const onSuccess = vi.fn();
    const onBack = vi.fn();

    render(
      <AuthPage
        mandis={MANDIS}
        defaultMandi="Hindol"
        onSuccess={onSuccess}
        onBack={onBack}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Demo login' })).toBeInTheDocument();
    expect(screen.queryByLabelText(/Mobile number|Full name|Password/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Home mandi/i), {
      target: { value: 'Udala' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue as demo farmer/i }));

    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        role: 'farmer',
        mandi: 'Udala',
        isDemo: true,
      }),
    );
    expect(readAuthSession()?.role).toBe('farmer');
    expect(window.localStorage.getItem('fd:v1:auth_users')).toBeNull();
    expect(window.localStorage.getItem('fd:v1:auth_session')).toBeNull();
  });

  it('starts an in-memory demo admin session without hardcoded credentials', () => {
    const onSuccess = vi.fn();
    const onBack = vi.fn();

    render(
      <AuthPage
        adminOnly={true}
        mandis={MANDIS}
        defaultMandi="Hindol"
        onSuccess={onSuccess}
        onBack={onBack}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Open demo admin/i }));

    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        role: 'admin',
        isDemo: true,
      }),
    );
  });
});
