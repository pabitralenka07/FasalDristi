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

function buildMandisPayload() {
  return {
    mandis: [
      {
        id: 'Hindol',
        name: 'Hindol',
        district: 'Dhenkanal',
        first_date: '2022-01-01',
        last_date: '2026-03-31',
      },
      {
        id: 'Udala',
        name: 'Udala',
        district: 'Mayurbhanj',
        first_date: '2021-01-01',
        last_date: '2026-03-31',
      },
    ],
    is_sample: false,
  };
}

function buildAdvisePayload() {
  return {
    decision: 'SELL',
    reason: 'Price needed to rise 3.3% to cover costs, which happened in 24.0% of past 14-day periods.',
    days: 14,
    latest_price: 1500,
    data_date: '2026-03-31',
    break_even_pct: 3.3,
    beat_cost_pct: 24.0,
    ranges: [
      {
        days: 7,
        low: 1350,
        mid: 1500,
        high: 1680,
        break_even_pct: 1.7,
        beat_cost_pct: 21.0,
      },
      {
        days: 14,
        low: 1290,
        mid: 1500,
        high: 1770,
        break_even_pct: 3.3,
        beat_cost_pct: 24.0,
      },
    ],
    sell_now_total: 15000,
    hold_total_low: 12442,
    assumptions: {
      spoilage_7d_pct: { value: 1.0, label: 'assumption, not confirmed' },
      spoilage_14d_pct: { value: 2.0, label: 'assumption, not confirmed' },
      rent_per_qtl_week: { value: 10.0, label: 'assumption, not confirmed' },
      transport_per_qtl: { value: 0.0, label: 'assumption, not confirmed' },
      hold_threshold_pct: { value: 50.0, label: 'assumption, not confirmed' },
      sell_threshold_pct: { value: 35.0, label: 'assumption, not confirmed' },
    },
    message: 'English backend advice text',
    message_en: 'English backend advice text',
    message_or: 'ଓଡ଼ିଆ ବ୍ୟାକଏଣ୍ଡ ପରାମର୍ଶ',
    is_sample: false,
  };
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

  it('loads mandis, converts kg to quintals, renders ResultSlip assumptions, and toggles message_en/message_or', async () => {
    const adviseBodies: Array<Record<string, unknown>> = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.startsWith('/mandis')) {
        return new Response(JSON.stringify(buildMandisPayload()), { status: 200 });
      }
      if (url.startsWith('/advise')) {
        if (typeof init?.body === 'string') {
          adviseBodies.push(JSON.parse(init.body) as Record<string, unknown>);
        }
        return new Response(JSON.stringify(buildAdvisePayload()), { status: 200 });
      }
      return new Response(JSON.stringify({ error: 'Not connected' }), { status: 503 });
    });

    render(<Home />);

    const mandiSelect = await screen.findByLabelText('Mandi');
    await waitFor(() => {
      const hindolOpt = within(mandiSelect).getByText('Hindol (Dhenkanal)');
      const udalaOpt = within(mandiSelect).getByText('Udala (Mayurbhanj)');
      expect(hindolOpt).toBeInTheDocument();
      expect(udalaOpt).toBeInTheDocument();
      expect(hindolOpt).toHaveAttribute('data-first-date', '2022-01-01');
      expect(hindolOpt).toHaveAttribute('data-last-date', '2026-03-31');
      expect(udalaOpt).toHaveAttribute('data-first-date', '2021-01-01');
      expect(udalaOpt).toHaveAttribute('data-last-date', '2026-03-31');
    });
    expect(screen.queryByText(/Available data:/i)).not.toBeInTheDocument();

    // Preset buttons removed
    expect(screen.queryByRole('button', { name: /SELL No storage/i })).not.toBeInTheDocument();

    // ResultSlip renders break_even_pct, beat_cost_pct, likely range wording, and assumptions
    const slip = await screen.findByRole('region', { name: /Mandi advice slip/i });
    expect(within(slip).getByText('3.3%')).toBeInTheDocument();
    expect(within(slip).getByText('24%')).toBeInTheDocument();
    expect(within(slip).getByText(/likely range from past price movements/i)).toBeInTheDocument();
    expect(within(slip).getByText(/Cost & rule assumptions \(assumption, not confirmed\)/i)).toBeInTheDocument();

    // MessagePreview shows message_en and disabled Send via API button before phone + consent
    expect(screen.getByText('English backend advice text')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send via API/i })).toBeDisabled();

    // Switch to kg -> 10 qtl becomes 1000 kg on screen, sent back as 5 quintals
    fireEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(screen.getByLabelText(/Quantity/i)).toHaveValue(1000);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Get advice' })).toBeEnabled();
    });
    fireEvent.change(screen.getByLabelText(/Quantity/i), { target: { value: '500' } });
    fireEvent.click(screen.getByRole('button', { name: 'Get advice' }));

    await waitFor(() => {
      const last = adviseBodies[adviseBodies.length - 1];
      expect(last?.quantity_qtl).toBe(5);
      expect(last?.crop).toBe('Potato');
      expect(last?.unit).toBe('kg');
    });

    // Switch to Odia -> renders message_or
    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆ' }));
    await waitFor(() => {
      expect(screen.getByText('ଓଡ଼ିଆ ବ୍ୟାକଏଣ୍ଡ ପରାମର୍ଶ')).toBeInTheDocument();
    });
  });

  it('shows in-progress notice for non-Potato crops without calling /advise', async () => {
    let adviseCalls = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.startsWith('/mandis')) {
        return new Response(JSON.stringify(buildMandisPayload()), { status: 200 });
      }
      if (url.startsWith('/advise')) {
        adviseCalls += 1;
        return new Response(JSON.stringify(buildAdvisePayload()), { status: 200 });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    render(<Home />);
    await screen.findByRole('region', { name: /Mandi advice slip/i });
    const initialAdviseCount = adviseCalls;

    const cropInput = screen.getByLabelText('Crop');
    fireEvent.change(cropInput, { target: { value: 'Onion' } });
    fireEvent.click(screen.getByRole('button', { name: 'Get advice' }));

    expect(
      await screen.findByText(/In progress: advice for Onion is coming soon\. Potato is available now\./i),
    ).toBeInTheDocument();
    expect(adviseCalls).toBe(initialAdviseCount);
    expect(screen.queryByRole('region', { name: /Mandi advice slip/i })).not.toBeInTheDocument();
  });

  it('shows Service not available and no hard-coded mandis when /mandis fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    render(<Home />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/Could not load mandi advice/i)).toBeInTheDocument();
    expect(within(alert).getByText(/Service not available/i)).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();

    const mandiSelect = screen.getByLabelText('Mandi');
    expect(within(mandiSelect).queryByText(/Hindol/i)).not.toBeInTheDocument();
    expect(within(mandiSelect).queryByText(/Udala/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆ' }));
    await waitFor(() => {
      expect(within(screen.getByRole('alert')).getByText(/ସେବା ଉପଲବ୍ଧ ନାହିଁ/i)).toBeInTheDocument();
    });
  });

  it('shows offline banner when connection drops and clears when back online', async () => {
    render(<Home />);

    await screen.findByRole('alert');

    act(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        value: false,
      });
      window.dispatchEvent(new Event('offline'));
    });

    expect(
      screen.getByText(/Offline — no saved advice found on this device yet/i),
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
        screen.queryByText(/Offline — no saved advice found on this device yet/i),
      ).not.toBeInTheDocument();
    });
  });

  it('preserves entered quantity on resize, shows How we tested in HowItWorksModal, and renders Weather unavailable state', async () => {
    render(<Home />);

    const qtyInput = screen.getByLabelText(/Quantity/i);
    fireEvent.change(qtyInput, { target: { value: '25' } });

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'How it works' }));
    const modal = screen.getByRole('dialog', { name: /How FasalDrishti works/i });
    expect(modal).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'How we tested' })).toBeInTheDocument();
    expect(screen.getByText(/7 of 8 tests/i)).toBeInTheDocument();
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

    fireEvent.click(screen.getByRole('button', { name: 'Weather' }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Location Weather/i }),
      ).toBeInTheDocument();
    });
    expect(
      await screen.findByRole('heading', { name: 'Weather unavailable' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Open-Meteo \(open-meteo\.com\)/i)).toBeInTheDocument();

    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Advice' }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Get advice' }),
      ).toBeInTheDocument();
    });
    scrollSpy.mockRestore();
  });

  it('uses /mandis limits for past-date picker, runs time travel with /actual once, renders inside/outside and null-day wording, and returns to latest price', async () => {
    const adviseBodies: Array<Record<string, unknown>> = [];
    const historyUrls: string[] = [];
    const actualUrls: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.startsWith('/mandis')) {
        return new Response(JSON.stringify(buildMandisPayload()), { status: 200 });
      }
      if (url.startsWith('/advise')) {
        const body =
          typeof init?.body === 'string'
            ? (JSON.parse(init.body) as Record<string, unknown>)
            : {};
        adviseBodies.push(body);
        const isPast = body.as_of === '2026-02-15';
        const payload = {
          ...buildAdvisePayload(),
          data_date: isPast ? '2026-02-15' : '2026-03-31',
          latest_price: isPast ? 1400 : 1500,
          ranges: isPast
            ? [
                {
                  days: 7,
                  low: 1300,
                  mid: 1400,
                  high: 1550,
                  break_even_pct: 1.7,
                  beat_cost_pct: 22.0,
                },
                {
                  days: 14,
                  low: 1250,
                  mid: 1400,
                  high: 1600,
                  break_even_pct: 3.3,
                  beat_cost_pct: 25.0,
                },
              ]
            : buildAdvisePayload().ranges,
        };
        return new Response(JSON.stringify(payload), { status: 200 });
      }
      if (url.startsWith('/history')) {
        historyUrls.push(url);
        const asOfParam = new URLSearchParams(url.split('?')[1] ?? '').get('as_of');
        return new Response(
          JSON.stringify({
            mandi: 'Hindol',
            as_of: asOfParam ?? '2026-03-31',
            unit: '₹/quintal',
            prices: [
              { date: '2026-02-01', modal_price: 1380 },
              { date: '2026-02-15', modal_price: 1400 },
            ],
            is_sample: false,
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/actual')) {
        actualUrls.push(url);
        return new Response(
          JSON.stringify({
            mandi: 'Hindol',
            as_of: '2026-02-15',
            unit: '₹/quintal',
            day_7: { date: '2026-02-22', modal_price: 1480 },
            day_14: { date: '2026-03-01', modal_price: 1720 },
            is_sample: false,
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    render(<Home />);
    await screen.findByRole('region', { name: /Mandi advice slip/i });

    const pastInput = screen.getByLabelText('Past date') as HTMLInputElement;
    expect(pastInput).toHaveAttribute('min', '2022-01-01');
    expect(pastInput).toHaveAttribute('max', '2026-03-30');
    expect(pastInput.value).toBe('');

    const revealBtn = screen.getByRole('button', { name: 'Reveal what happened' });
    expect(revealBtn).toBeDisabled();

    // Changing mandi updates limits and resets picked date
    fireEvent.change(pastInput, { target: { value: '2026-02-15' } });
    expect(pastInput.value).toBe('2026-02-15');
    fireEvent.change(screen.getByLabelText('Mandi'), { target: { value: 'Udala' } });
    expect(pastInput.value).toBe('');
    expect(pastInput).toHaveAttribute('min', '2021-01-01');
    expect(pastInput).toHaveAttribute('max', '2026-03-30');

    // Switch back to Hindol and pick past date
    fireEvent.change(screen.getByLabelText('Mandi'), { target: { value: 'Hindol' } });
    fireEvent.change(pastInput, { target: { value: '2026-02-15' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show advice for this date' }));

    expect(
      await screen.findByText(/Past date: 2026-02-15/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      const lastAdvise = adviseBodies[adviseBodies.length - 1];
      expect(lastAdvise?.as_of).toBe('2026-02-15');
      expect(historyUrls.some((u) => u.includes('as_of=2026-02-15'))).toBe(true);
    });

    // Reveal button becomes enabled only after past advice loads, and calls /actual once on click
    await waitFor(() => {
      expect(revealBtn).toBeEnabled();
    });
    expect(actualUrls).toHaveLength(0);

    fireEvent.click(revealBtn);
    await waitFor(() => {
      expect(actualUrls).toHaveLength(1);
    });
    expect(actualUrls[0]).toContain('mandi=Hindol');
    expect(actualUrls[0]).toContain('as_of=2026-02-15');

    // Day 7 (1480 within 1300..1550) inside, Day 14 (1720 > 1600) outside
    expect(await screen.findByText(/Day 7 \(2026-02-22\)/i)).toBeInTheDocument();
    expect(screen.getByText(/₹1,480/i)).toBeInTheDocument();
    expect(screen.getByText(/Inside likely range/i)).toBeInTheDocument();
    expect(screen.getByText(/Day 14 \(2026-03-01\)/i)).toBeInTheDocument();
    expect(screen.getByText(/₹1,720/i)).toBeInTheDocument();
    expect(screen.getByText(/Outside likely range/i)).toBeInTheDocument();

    // Clicking Reveal again does not re-fetch /actual for same mandi + as_of
    fireEvent.click(revealBtn);
    expect(actualUrls).toHaveLength(1);

    // Back to latest price clears past mode and calls /advise without as_of
    fireEvent.click(screen.getByRole('button', { name: 'Back to latest price' }));
    await waitFor(() => {
      expect(screen.queryByText(/Past date: 2026-02-15/i)).not.toBeInTheDocument();
      const latestBody = adviseBodies[adviseBodies.length - 1];
      expect(latestBody?.as_of).toBeUndefined();
    });
  });

  it('shows "No price recorded that day" for null /actual days and disables picker when mandi dates are null', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.startsWith('/mandis')) {
        return new Response(
          JSON.stringify({
            mandis: [
              {
                id: 'Hindol',
                name: 'Hindol',
                district: 'Dhenkanal',
                first_date: '2022-01-01',
                last_date: '2026-03-31',
              },
              {
                id: 'Udala',
                name: 'Udala',
                district: 'Mayurbhanj',
                first_date: null,
                last_date: null,
              },
            ],
            is_sample: false,
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/advise')) {
        return new Response(JSON.stringify(buildAdvisePayload()), { status: 200 });
      }
      if (url.startsWith('/history')) {
        return new Response(
          JSON.stringify({
            mandi: 'Hindol',
            as_of: '2026-03-25',
            unit: '₹/quintal',
            prices: [{ date: '2026-03-25', modal_price: 1500 }],
            is_sample: false,
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/actual')) {
        return new Response(
          JSON.stringify({
            mandi: 'Hindol',
            as_of: '2026-03-25',
            unit: '₹/quintal',
            day_7: { date: '2026-04-01', modal_price: null },
            day_14: { date: '2026-04-08', modal_price: null },
            is_sample: false,
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    render(<Home />);
    await screen.findByRole('region', { name: /Mandi advice slip/i });

    const pastInput = screen.getByLabelText('Past date') as HTMLInputElement;
    fireEvent.change(pastInput, { target: { value: '2026-03-25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Show advice for this date' }));

    const revealBtn = await screen.findByRole('button', { name: 'Reveal what happened' });
    await waitFor(() => expect(revealBtn).toBeEnabled());
    fireEvent.click(revealBtn);

    const noPriceMatches = await screen.findAllByText(/No price recorded that day/i);
    expect(noPriceMatches.length).toBe(2);

    // Switching to Udala with null first_date / last_date disables the picker with a note
    fireEvent.change(screen.getByLabelText('Mandi'), { target: { value: 'Udala' } });
    expect(pastInput).toBeDisabled();
    expect(
      screen.getByText(/Past date picker is disabled because mandi date range is unavailable/i),
    ).toBeInTheDocument();
  });

  it('validates phone & consent, sends POST /send once without message text or localStorage, and handles success and all error states', async () => {
    const sendBodies: Array<Record<string, unknown>> = [];
    type MockSendOutcome =
      | { kind: 'ok' }
      | { kind: 'http'; status: number; body: Record<string, unknown> }
      | { kind: 'network' };
    const outcomeState: { current: MockSendOutcome } = { current: { kind: 'ok' } };
    let deferNextSend = true;
    let sendPromiseResolve!: (resp: Response) => void;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.startsWith('/mandis')) {
        return new Response(JSON.stringify(buildMandisPayload()), { status: 200 });
      }
      if (url.startsWith('/advise')) {
        return new Response(JSON.stringify(buildAdvisePayload()), { status: 200 });
      }
      if (url.startsWith('/send')) {
        if (typeof init?.body === 'string') {
          sendBodies.push(JSON.parse(init.body) as Record<string, unknown>);
        }
        if (deferNextSend) {
          deferNextSend = false;
          return new Promise<Response>((resolve) => {
            sendPromiseResolve = resolve;
          });
        }
        const currentOutcome = outcomeState.current;
        if (currentOutcome.kind === 'network') {
          throw new TypeError('Failed to fetch');
        }
        if (currentOutcome.kind === 'http') {
          return new Response(JSON.stringify(currentOutcome.body), {
            status: currentOutcome.status,
          });
        }
        return new Response(JSON.stringify({ status: 'accepted' }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    });

    render(<Home />);
    await screen.findByRole('region', { name: /Mandi advice slip/i });

    // Share on WhatsApp and Copy text remain intact
    expect(screen.getByRole('link', { name: /Share on WhatsApp/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/?text='),
    );
    expect(screen.getByRole('button', { name: /Copy text/i })).toBeInTheDocument();

    const phoneInput = screen.getByLabelText('Farmer WhatsApp number') as HTMLInputElement;
    const consentBox = screen.getByLabelText(
      'Farmer agreed to receive this WhatsApp price alert.',
    ) as HTMLInputElement;
    const sendBtn = screen.getByRole('button', { name: /Send via API/i });

    expect(sendBtn).toBeDisabled();

    // Invalid short phone + consent -> still disabled
    fireEvent.change(phoneInput, { target: { value: '12345' } });
    fireEvent.click(consentBox);
    expect(sendBtn).toBeDisabled();

    // Valid phone without consent -> disabled
    fireEvent.change(phoneInput, { target: { value: '+91 90000 00099' } });
    fireEvent.click(consentBox); // untick
    expect(sendBtn).toBeDisabled();

    // Tick consent -> enabled, and defer first send to check sending state + double-press guard
    fireEvent.click(consentBox);
    expect(sendBtn).toBeEnabled();

    fireEvent.click(sendBtn);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sending.../i })).toBeDisabled();
    });
    // Clicking again while sending must not trigger a second call
    fireEvent.click(screen.getByRole('button', { name: /Sending.../i }));
    expect(sendBodies).toHaveLength(1);
    expect(sendBodies[0]?.phone).toBe('919000000099');
    expect(sendBodies[0]?.consent).toBe(true);
    expect((sendBodies[0]?.advice as Record<string, unknown>)?.mandi).toBe('Hindol');
    expect((sendBodies[0]?.advice as Record<string, unknown>)?.message).toBeUndefined();

    // Resolve first send -> shows accepted message, phone NOT in localStorage
    await act(async () => {
      sendPromiseResolve(new Response(JSON.stringify({ status: 'accepted' }), { status: 200 }));
    });
    expect(
      await screen.findByText(/Message accepted by WhatsApp\. It may take a moment to arrive\./i),
    ).toBeInTheDocument();
    const storedDump = JSON.stringify([
      Object.entries(window.localStorage),
      Object.entries(window.sessionStorage),
    ]);
    expect(storedDump).not.toContain('9000000099');
    expect(window.location.search).not.toContain('9000000099');

    // Error states: 403 no consent, 403 not allowed, 503 not configured, 502 could not send, network
    const cases: Array<{
      outcome: MockSendOutcome;
      expected: RegExp;
    }> = [
      {
        outcome: { kind: 'http', status: 403, body: { error: 'Farmer consent is required' } },
        expected: /Consent required: confirm the farmer agreed before sending\./i,
      },
      {
        outcome: {
          kind: 'http',
          status: 403,
          body: { error: 'RAW_SERVER_SECRET_919999999999 not allowed' },
        },
        expected: /Number not allowed: this phone number cannot receive alerts yet\./i,
      },
      {
        outcome: { kind: 'http', status: 503, body: { error: 'WhatsApp is not configured' } },
        expected: /WhatsApp is not configured on the server yet\./i,
      },
      {
        outcome: { kind: 'http', status: 502, body: { error: 'RAW_META_REPLY_TOKEN_LEAK' } },
        expected: /WhatsApp could not send the message right now\. Please try again\./i,
      },
      {
        outcome: { kind: 'network' },
        expected: /No network connection\. Check your internet and try again\./i,
      },
    ];

    for (const c of cases) {
      outcomeState.current = c.outcome;
      fireEvent.click(screen.getByRole('button', { name: /Send via API/i }));
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(c.expected);
      expect(alert).not.toHaveTextContent(/RAW_SERVER_SECRET|RAW_META_REPLY_TOKEN_LEAK/i);
    }

    // Switch to Odia -> waits for Odia reload, then renders Odia error and Odia success states
    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆ' }));
    expect(await screen.findByText('ଓଡ଼ିଆ ବ୍ୟାକଏଣ୍ଡ ପରାମର୍ଶ')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('ଚାଷୀଙ୍କ ହ୍ୱାଟସ୍‌ଆପ୍ ନମ୍ବର'), {
      target: { value: '919000000099' },
    });
    fireEvent.click(
      screen.getByLabelText('ଚାଷୀ ଏହି ହ୍ୱାଟସ୍‌ଆପ୍ ଦର ସୂଚନା ପାଇବାକୁ ସମ୍ମତି ଦେଇଛନ୍ତି।'),
    );

    outcomeState.current = { kind: 'http', status: 503, body: { error: 'WhatsApp is not configured' } };
    fireEvent.click(screen.getByRole('button', { name: 'API ଦ୍ୱାରା ପଠାନ୍ତୁ' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /ସର୍ଭରରେ WhatsApp ସେବା ସେଟ୍ ହୋଇନାହିଁ/i,
    );

    outcomeState.current = { kind: 'ok' };
    fireEvent.click(screen.getByRole('button', { name: 'API ଦ୍ୱାରା ପଠାନ୍ତୁ' }));
    expect(
      await screen.findByText(/WhatsApp ଦ୍ୱାରା ସନ୍ଦେଶ ଗ୍ରହଣ କରାଯାଇଛି/i),
    ).toBeInTheDocument();
  });
});
