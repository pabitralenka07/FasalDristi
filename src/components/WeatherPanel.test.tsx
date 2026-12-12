import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { WeatherPanel } from './WeatherPanel';

describe('WeatherPanel', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('renders location input and previous, present, and future weather sections', async () => {
    render(<WeatherPanel defaultLocation="Hindol" isOnline={false} />);

    expect(
      screen.getByRole('heading', { name: /Location Weather/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Enter location/i)).toHaveValue('Hindol');

    expect(screen.getByText(/Present weather \(Now\)/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Hindol/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Previous Weather \(Past 5 Days\)/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Future Weather \(Next 5 Days\)/i }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Dhenkanal, Odisha/i)).toBeInTheDocument();
    });
  });

  it('updates weather report when entering a custom location or tapping a quick place', async () => {
    render(<WeatherPanel defaultLocation="Hindol" isOnline={false} />);

    const input = screen.getByLabelText(/Enter location/i);
    fireEvent.change(input, { target: { value: 'Cuttack' } });
    fireEvent.click(screen.getByRole('button', { name: /Check weather/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Cuttack/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Cuttack, Odisha/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bargarh' }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Bargarh/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Bargarh, Odisha/i)).toBeInTheDocument();
  });

  it('renders Odia translations including localized weekday names cleanly', async () => {
    await i18n.changeLanguage('or');
    render(<WeatherPanel defaultLocation="Hindol" isOnline={false} />);

    await waitFor(() => {
      expect(screen.getByText(/ଅଫଲାଇନ୍/i)).toBeInTheDocument();
    });

    expect(
      screen.getByRole('heading', { name: /ସ୍ଥାନ ଅନୁଯାୟୀ ପାଣିପାଗ/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /ପୂର୍ବ ପାଣିପାଗ/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /ଆଗାମୀ ପାଣିପାଗ/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/(ରବିବାର|ସୋମବାର|ମଙ୍ଗଳବାର|ବୁଧବାର|ଗୁରୁବାର|ଶୁକ୍ରବାର|ଶନିବାର)/).length).toBeGreaterThanOrEqual(5);
    expect(screen.getByRole('button', { name: 'କଟକ' })).toBeInTheDocument();
  });
});
