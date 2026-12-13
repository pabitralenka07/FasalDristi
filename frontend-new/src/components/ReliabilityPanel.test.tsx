import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { ReliabilityPanel } from './ReliabilityPanel';

describe('ReliabilityPanel', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders only real Evidence figures and limits from architecture.md', () => {
    render(<ReliabilityPanel />);

    expect(
      screen.getByRole('heading', { name: 'How we tested' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/7 of 8 tests/i)).toBeInTheDocument();
    expect(screen.getByText(/75% to 85%/i)).toBeInTheDocument();
    expect(screen.getByText(/23 of 24 test rows/i)).toBeInTheDocument();
    expect(screen.getByText(/0 of 24 test rows/i)).toBeInTheDocument();
    expect(screen.getByText(/0 days at all tested costs/i)).toBeInTheDocument();
    expect(screen.getByText(/HOLD will be rare with this data/i)).toBeInTheDocument();
    expect(screen.getByText(/test years 2025 and 2026/i)).toBeInTheDocument();
  });
});
