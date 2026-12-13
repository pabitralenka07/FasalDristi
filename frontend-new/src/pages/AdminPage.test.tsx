import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import i18n from '../i18n';
import { getDefaultAdminConfig } from '../lib/adminConfig';
import { signOutUser, startDemoSession } from '../lib/auth';
import { AdminPage } from './AdminPage';
import { Home } from './Home';

describe('AdminPage', () => {
  beforeEach(async () => {
    signOutUser();
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('updates photo path and site subtitle without price overrides, then resets defaults', () => {
    const onSaveConfig = vi.fn();
    const onBack = vi.fn();

    render(
      <AdminPage
        config={getDefaultAdminConfig()}
        onSaveConfig={onSaveConfig}
        onBack={onBack}
      />,
    );

    expect(screen.queryByLabelText(/price override/i)).not.toBeInTheDocument();

    const formImgInput = screen.getByLabelText(/Image URL or path/i, {
      selector: '#admin-img-formThumb',
    });
    fireEvent.change(formImgInput, {
      target: { value: '/images/mandi-market.jpg' },
    });

    fireEvent.change(screen.getByLabelText(/Header subtitle/i), {
      target: { value: 'Corrected Odisha mandi guide' },
    });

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
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reset defaults' }));
    expect(
      screen.getByText(/All photos and text reset to defaults/i),
    ).toBeInTheDocument();
    expect(formImgInput).toHaveValue('/images/odisha-potato-field.jpg');
  });

  it('hides Admin Panel from guests and demo farmers, and allows access only to demo admin', async () => {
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
    expect(screen.queryByRole('button', { name: 'Admin Panel' })).not.toBeInTheDocument();

    startDemoSession({ role: 'farmer', mandi: 'Hindol' });
    firstRender.unmount();

    const farmerRender = render(<Home />);
    expect(screen.queryByRole('button', { name: 'Admin Panel' })).not.toBeInTheDocument();
    farmerRender.unmount();

    startDemoSession({ role: 'admin', mandi: 'Hindol' });

    render(<Home />);
    const adminBtn = screen.getByRole('button', { name: 'Admin Panel' });
    fireEvent.click(adminBtn);

    expect(
      await screen.findByRole('heading', { name: 'Admin panel' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/admin');
  });

  it('prompts for demo login when visiting /admin directly while signed out', async () => {
    window.history.replaceState({}, '', '/admin');

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Demo login' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open demo admin/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Admin panel' })).toBeInTheDocument();
    });
  });
});
