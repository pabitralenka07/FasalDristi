import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { getDefaultAdminConfig } from '../lib/adminConfig';
import { AdminPage } from './AdminPage';
import { Home } from './Home';

describe('AdminPage', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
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

  it('opens from Home menu and applies saved text and price changes live', async () => {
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
  });
});
