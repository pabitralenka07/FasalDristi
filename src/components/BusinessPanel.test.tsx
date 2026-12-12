import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { BusinessPanel } from './BusinessPanel';

describe('BusinessPanel', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders all 6 Odisha agri-business ideas and initial calculator estimate', () => {
    render(<BusinessPanel onOpenSchemes={vi.fn()} />);

    expect(
      screen.getByRole('heading', { name: /Start Your Own Agri-Business/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/6 matching business ideas/i)).toBeInTheDocument();
    expect(
      screen.getByText('Potato Chips, Flakes & Grading Unit'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Oyster & Paddy-Straw Mushroom Unit'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Business Profit & Payback Estimator/i,
      }),
    ).toBeInTheDocument();
  });

  it('filters ideas via the 3-step Quick Finder and resets filters', () => {
    render(<BusinessPanel onOpenSchemes={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Landless / Group' }));
    expect(screen.getByText(/2 matching business ideas/i)).toBeInTheDocument();
    expect(
      screen.queryByText('Potato Chips, Flakes & Grading Unit'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('Oyster & Paddy-Straw Mushroom Unit'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Storage & Grading' }));
    expect(
      screen.getByText(/No business matched that exact combination/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/6 matching business ideas/i)).toBeInTheDocument();
    expect(
      screen.getByText('Potato Chips, Flakes & Grading Unit'),
    ).toBeInTheDocument();
  });

  it('expands a business card to show steps, documents, and jumps to Schemes', () => {
    const onOpenSchemes = vi.fn();
    render(<BusinessPanel onOpenSchemes={onOpenSchemes} />);

    const mushroomBtn = screen.getByRole('button', {
      name: /Oyster & Paddy-Straw Mushroom Unit/i,
    });
    expect(mushroomBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(mushroomBtn);

    expect(mushroomBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/turns abundant Odisha paddy straw into high-demand daily protein/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Shaded bamboo or asbestos-free shed/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/JLG \/ SHG group resolution/i)).toBeInTheDocument();

    const schemeButtons = screen.getAllByRole('button', {
      name: /View details in Schemes/i,
    });
    fireEvent.click(schemeButtons[0]!);
    expect(onOpenSchemes).toHaveBeenCalledTimes(1);
  });

  it('loads sample business numbers into the Profit & Payback Calculator', () => {
    render(<BusinessPanel onOpenSchemes={vi.fn()} />);

    const mushroomBtn = screen.getByRole('button', {
      name: /Oyster & Paddy-Straw Mushroom Unit/i,
    });
    fireEvent.click(mushroomBtn);

    const calcButtons = screen.getAllByRole('button', {
      name: /Test numbers in calculator/i,
    });
    fireEvent.click(calcButtons[calcButtons.length - 1]!);

    expect(screen.getByLabelText(/Setup cost/i)).toHaveValue(35000);
    expect(screen.getByLabelText(/Monthly running cost/i)).toHaveValue(9000);
    expect(screen.getByLabelText(/Expected monthly sales/i)).toHaveValue(21000);
    expect(screen.getByLabelText(/Govt subsidy/i)).toHaveValue(25);
    expect(screen.getByText('~3 months')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Expected monthly sales/i), {
      target: { value: '5000' },
    });
    expect(
      screen.getByText(/Sales do not cover monthly costs yet/i),
    ).toBeInTheDocument();
  });

  it('renders Odia translations cleanly', async () => {
    await i18n.changeLanguage('or');
    render(<BusinessPanel onOpenSchemes={vi.fn()} />);

    expect(
      screen.getByRole('heading', { name: /ନିଜର କୃଷି ବ୍ୟବସାୟ ଆରମ୍ଭ କରନ୍ତୁ/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('ପାଳ ଛତୁ ଓ ଓଏଷ୍ଟର ଛତୁ ଚାଷ ୟୁନିଟ୍'),
    ).toBeInTheDocument();
  });
});
