import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { SchemesPanel } from './SchemesPanel';

describe('SchemesPanel', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders all 17 Central and Odisha farmer schemes with examples', () => {
    render(<SchemesPanel />);

    expect(
      screen.getByRole('heading', { name: /Government Schemes for Farmers/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('PM-KISAN')).toBeInTheDocument();
    expect(screen.getByText('Samrudha Krushak Yojana')).toBeInTheDocument();
    expect(
      screen.getByText(
        /Odisha Integrated Irrigation and Agricultural Development initiatives/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /Official portal/i }),
    ).toHaveLength(7);
  });

  it('reveals detailed summary when a scheme is clicked and collapses on second click', () => {
    render(<SchemesPanel />);

    expect(
      screen.queryByText(/steady annual income support directly into the bank account/i),
    ).not.toBeInTheDocument();

    const pmKisanBtn = screen.getByRole('button', { name: /PM-KISAN/i });
    expect(pmKisanBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(pmKisanBtn);

    expect(pmKisanBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/steady annual income support directly into the bank account/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Eligible farmer families with cultivable land records/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Register or check instalment status on pmkisan\.gov\.in/i),
    ).toBeInTheDocument();

    fireEvent.click(pmKisanBtn);
    expect(pmKisanBtn).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByText(/steady annual income support directly into the bank account/i),
    ).not.toBeInTheDocument();
  });

  it('filters schemes by level, topic, and search query', () => {
    render(<SchemesPanel />);

    fireEvent.click(screen.getByRole('button', { name: /Odisha \(7\)/i }));
    expect(screen.getByText('CM-KISAN')).toBeInTheDocument();
    expect(screen.queryByText('PM-KISAN')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Central \(10\)/i }));
    expect(screen.getByText('PM-KISAN')).toBeInTheDocument();
    expect(screen.queryByText('CM-KISAN')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search schemes/i), {
      target: { value: 'cold storage' },
    });
    expect(
      screen.getByText('AIF (Agriculture Infrastructure Fund)'),
    ).toBeInTheDocument();
    expect(screen.queryByText('PM-KISAN')).not.toBeInTheDocument();
  });

  it('renders Odia scheme translations and detailed summary when clicked', async () => {
    await i18n.changeLanguage('or');
    render(<SchemesPanel />);

    expect(
      screen.getByRole('heading', { name: /ଚାଷୀଙ୍କ ପାଇଁ ସରକାରୀ ଯୋଜନା/i }),
    ).toBeInTheDocument();
    const samrudhaBtn = screen.getByRole('button', {
      name: /ସମୃଦ୍ଧ କୃଷକ ଯୋଜନା/i,
    });
    fireEvent.click(samrudhaBtn);
    expect(
      screen.getByText(/ଓଡ଼ିଶାର ସମୃଦ୍ଧ କୃଷକ ଯୋଜନା ଅଧୀନରେ ସରକାରୀ ମଣ୍ଡିରେ/i),
    ).toBeInTheDocument();
  });
});
