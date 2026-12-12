import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import i18n from '../i18n';
import { getDefaultAdminConfig } from '../lib/adminConfig';
import {
  ADMIN_DEFAULT_PASSWORD,
  ADMIN_PHONE,
  signInUser,
  signUpUser,
} from '../lib/auth';
import { AdminPage } from './AdminPage';
import { Home } from './Home';

describe('AdminPage', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('updates photo path, site subtitle, and mandi price override, then resets defaults', () => {
    const onSaveConfig = vi.fn();
    const onBack = vi.fn();

    render(
      <AdminPage
        config={getDefaultAdminConfig()}
        onSaveConfig={onSaveConfig}
        onBack={onBack}
      />,
    );

    const formImgInput = screen.getByLabelText(/Image URL or path/i, {
      selector: '#admin-img-formThumb',
    });
    fireEvent.change(formImgInput, {
      target: { value: '/images/mandi-market.jpg' },
    });

    fireEvent.change(screen.getByLabelText(/Header subtitle/i), {
      target: { value: 'Corrected Odisha mandi guide' },
    });

    fireEvent.change(
      screen.getByLabelText(/Latest price override/i, {
        selector: '#admin-mandi-price-Hindol',
      }),
      { target: { value: '1450' } },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      screen.getByText(/Changes saved and applied across the site/i),
    ).toBeInTheDocument();
    expect(onSaveConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        images: expect.objectContaining({
          formThumb: '/images/mandi-market.jpg',
        }),
        text: expect.objectContaining({
          en: expect.objectContaining({
            appSubtitle: 'Corrected Odisha mandi guide',
          }),
        }),
        priceOverrides: expect.objectContaining({
          Hindol: 1450,
        }),
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reset defaults' }));
    expect(
      screen.getByText(/All photos and text reset to defaults/i),
    ).toBeInTheDocument();
    expect(formImgInput).toHaveValue('/images/odisha-potato-field.jpg');
  });

  it('hides Admin Panel from guests and farmers, and allows access only to signed-in admin', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: (query: string) => ({
        matches: /\(min-width:\s*1024px\)/.test(query) || /\(min-width:\s*768px\)/.test(query),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => true,
      }),
    });

    const firstRender = render(<Home />);
    expect(
      screen.queryByRole('button', { name: 'Admin Panel' }),
    ).not.toBeInTheDocument();
    firstRender.unmount();

    await signUpUser({
      name: 'Ramesh Swain',
      phone: '9876543210',
      mandi: 'Hindol',
      password: 'password123',
      confirmPassword: 'password123',
    });

    const farmerRender = render(<Home />);
    expect(
      screen.queryByRole('button', { name: 'Admin Panel' }),
    ).not.toBeInTheDocument();
    farmerRender.unmount();

    await signInUser({
      phone: ADMIN_PHONE,
      password: ADMIN_DEFAULT_PASSWORD,
    });

    render(<Home />);

    fireEvent.click(screen.getByRole('button', { name: 'Admin Panel' }));
    expect(
      screen.getByRole('heading', { name: 'Admin Panel' }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Header subtitle/i), {
      target: { value: 'Verified Odisha potato rates' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back to advisor' }));

    await waitFor(() => {
      expect(
        screen.getByText('Verified Odisha potato rates'),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(
      screen.queryByRole('button', { name: 'Admin Panel' }),
    ).not.toBeInTheDocument();
  });

  it('opens Admin-only login at /admin URL and unlocks Admin Panel for admin', async () => {
    window.history.replaceState({}, '', '/admin');
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Admin sign in/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: 'Create account' }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Mobile number/i), {
      target: { value: ADMIN_PHONE },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: ADMIN_DEFAULT_PASSWORD },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign in as Admin/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Admin Panel' }),
      ).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe('/admin');

    fireEvent.click(screen.getByRole('button', { name: 'Back to advisor' }));
    expect(window.location.pathname).toBe('/');
    expect(
      screen.getByRole('heading', { name: 'FasalDrishti' }),
    ).toBeInTheDocument();
  });
});
