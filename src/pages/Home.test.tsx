import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { Home } from './Home';

function setMockViewportWidth(
  width: number,
  listeners: Set<{ query: string; cb: (event: MediaQueryListEvent) => void }>,
) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => {
      const minMatch = /\(min-width:\s*(\d+)px\)/.exec(query);
      const minWidth = minMatch ? Number(minMatch[1]) : 0;
      const entry: {
        query: string;
        cb: (event: MediaQueryListEvent) => void;
      } = { query, cb: () => {} };
      return {
        matches: width >= minWidth,
        media: query,
        onchange: null,
        addEventListener: (
          _event: string,
          cb: (event: MediaQueryListEvent) => void,
        ) => {
          entry.cb = cb;
          listeners.add(entry);
        },
        removeEventListener: (
          _event: string,
          cb: (event: MediaQueryListEvent) => void,
        ) => {
          for (const item of listeners) {
            if (item.cb === cb && item.query === query) {
              listeners.delete(item);
            }
          }
        },
        addListener: (cb: (event: MediaQueryListEvent) => void) => {
          entry.cb = cb;
          listeners.add(entry);
        },
        removeListener: (cb: (event: MediaQueryListEvent) => void) => {
          for (const item of listeners) {
            if (item.cb === cb && item.query === query) {
              listeners.delete(item);
            }
          }
        },
        dispatchEvent: () => true,
      };
    },
  });
}

describe('Home integration', () => {
  const listeners = new Set<{
    query: string;
    cb: (event: MediaQueryListEvent) => void;
  }>();

  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
    setMockViewportWidth(360, listeners);
  });

  afterEach(() => {
    listeners.clear();
    vi.restoreAllMocks();
  });

  it('renders the app name and toggles between English and Odia', async () => {
    render(<Home />);

    expect(
      screen.getByRole('heading', { name: 'FasalDrishti' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆ' }));
    expect(
      screen.getByRole('heading', { name: 'ଫସଲଦୃଷ୍ଟି' }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('or');
  });

  it('validates quantity input and updates result slip across presets', async () => {
    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText(/Mandi advice slip/i)).toBeInTheDocument();
    });

    const qtyInput = screen.getByLabelText(/Quantity/i);
    fireEvent.change(qtyInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Get advice' }));
    expect(
      screen.getByText(/Enter a quantity between 0\.5 and 5,000 quintals/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /SELL No storage/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Sell now — lock in the latest mandi rate/i),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Mandi'), {
      target: { value: 'Udala' },
    });
    fireEvent.change(screen.getByLabelText(/Quantity/i), {
      target: { value: '18' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Get advice' }));

    await waitFor(() => {
      const slip = document.getElementById('result-slip');
      expect(slip).not.toBeNull();
      expect(within(slip!).getByText(/Udala/i)).toBeInTheDocument();
      expect(within(slip!).getByText(/18 quintals/i)).toBeInTheDocument();
    });
  });

  it('shows offline banner when connection drops and clears when back online', async () => {
    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText(/Mandi advice slip/i)).toBeInTheDocument();
    });

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });

    expect(
      screen.getByText(/Offline — showing last saved advice/i),
    ).toBeInTheDocument();

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: true,
      });
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(
        screen.queryByText(/Offline — showing last saved advice/i),
      ).not.toBeInTheDocument();
    });
  });

  it('preserves entered quantity on resize and renders merged left menu bar and reliability view', async () => {
    render(<Home />);

    const qtyInput = screen.getByLabelText(/Quantity/i);
    fireEvent.change(qtyInput, { target: { value: '25' } });

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'How it works' }));
    expect(
      screen.getByRole('dialog', { name: /How FasalDrishti works/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    act(() => {
      setMockViewportWidth(1280, listeners);
      for (const item of listeners) {
        const minMatch = /\(min-width:\s*(\d+)px\)/.exec(item.query);
        const minWidth = minMatch ? Number(minMatch[1]) : 0;
        item.cb({ matches: 1280 >= minWidth } as MediaQueryListEvent);
      }
    });

    expect(screen.getByLabelText(/Quantity/i)).toHaveValue(25);
    expect(
      screen.getByRole('complementary', { name: 'Menu' }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText(/Potato price & forecast/i),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Weather' }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Location Weather/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Enter location/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Previous Weather/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Future Weather/i }),
    ).toBeInTheDocument();

    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Advice' }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Get advice' }),
      ).toBeInTheDocument();
    });
    scrollSpy.mockRestore();
  });
});
