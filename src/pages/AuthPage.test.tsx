import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { ADMIN_DEFAULT_PASSWORD, ADMIN_PHONE } from '../lib/auth';
import type { MandiInfo } from '../types/advisor';
import { AuthPage } from './AuthPage';

const MANDIS: MandiInfo[] = [
  { id: 'Hindol', name: 'Hindol', district: 'Dhenkanal', latest_date: '2026-03-15' },
  { id: 'Udala', name: 'Udala', district: 'Mayurbhanj', latest_date: '2026-03-15' },
];

describe('AuthPage', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('validates signup fields, creates an account, and signs back in', async () => {
    const onSuccess = vi.fn();
    const onBack = vi.fn();

    render(
      <AuthPage
        initialMode="signup"
        mandis={MANDIS}
        defaultMandi="Hindol"
        onSuccess={onSuccess}
        onBack={onBack}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(
      await screen.findByText(/Enter your full name \(at least 2 characters\)/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: 'Ramesh Swain' },
    });
    fireEvent.change(screen.getByLabelText(/Mobile number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/Home mandi/i), {
      target: { value: 'Udala' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'secret12' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: 'mismatch' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(
      await screen.findByText(/Passwords do not match/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: 'secret12' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ramesh Swain',
          phone: '9876543210',
          mandi: 'Udala',
        }),
      );
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Sign in' }));
    fireEvent.change(screen.getByLabelText(/Mobile number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(
        screen.getByText(/Mobile number or password is incorrect/i),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'secret12' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(2);
    });
  });

  it('calls onBack when returning to the advisor', () => {
    const onBack = vi.fn();
    render(
      <AuthPage
        mandis={MANDIS}
        defaultMandi="Hindol"
        onSuccess={vi.fn()}
        onBack={onBack}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Back to advisor' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('supports Admin-only login mode without farmer signup tabs and rejects non-admin credentials', async () => {
    const onSuccess = vi.fn();
    render(
      <AuthPage
        initialMode="admin"
        adminOnly
        mandis={MANDIS}
        defaultMandi="Hindol"
        onSuccess={onSuccess}
        onBack={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('heading', { name: /Admin sign in/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: 'Create account' }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Mobile number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign in as Admin/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Mobile number or password is incorrect/i),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Mobile number/i), {
      target: { value: ADMIN_PHONE },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: ADMIN_DEFAULT_PASSWORD },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign in as Admin/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({
          phone: ADMIN_PHONE,
          role: 'admin',
        }),
      );
    });
  });
});
