import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../i18n';
import type { ReliabilityResponse } from '../api/types';
import { ReliabilityPanel } from './ReliabilityPanel';

describe('ReliabilityPanel', () => {
  it('shows 14-day persistence warning for Hindol and demo notice in mock mode', () => {
    const hindol: ReliabilityResponse = {
      horizons: [
        {
          days: 7,
          model_mae: 38,
          persistence_mae: 52,
          seasonal_naive_mae: 61,
          coverage_80: 0.78,
        },
        {
          days: 14,
          model_mae: 71,
          persistence_mae: 68,
          seasonal_naive_mae: 90,
          coverage_80: 0.74,
        },
      ],
      test_period: { start: '2026-06-15', end: '2026-12-11' },
      method: 'rolling-origin',
    };

    render(
      <ReliabilityPanel
        reliability={hindol}
        loading={false}
        error={null}
        dataSource="mock"
        onRetry={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/Demo numbers for illustration, not real test results/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/At the 14-day horizon/i)).toBeInTheDocument();
    expect(screen.queryByText(/At the 7-day horizon/i)).not.toBeInTheDocument();
    expect(screen.getByText(/-4% \(worse\)/i)).toBeInTheDocument();
    expect(screen.getAllByText('Best')).toHaveLength(2);
    expect(screen.getAllByText('On target')).toHaveLength(2);
  });

  it('shows 7-day persistence warning only for Udala', () => {
    const udala: ReliabilityResponse = {
      horizons: [
        {
          days: 7,
          model_mae: 45,
          persistence_mae: 44,
          seasonal_naive_mae: 63,
          coverage_80: 0.81,
        },
        {
          days: 14,
          model_mae: 60,
          persistence_mae: 75,
          seasonal_naive_mae: 88,
          coverage_80: 0.65,
        },
      ],
      test_period: { start: '2026-06-15', end: '2026-12-11' },
      method: 'rolling-origin',
    };

    render(
      <ReliabilityPanel
        reliability={udala}
        loading={false}
        error={null}
        dataSource="agmarknet"
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText(/At the 7-day horizon/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/At the 14-day horizon/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Range too narrow')).toBeInTheDocument();
    expect(
      screen.queryByText(/Demo numbers for illustration/i),
    ).not.toBeInTheDocument();
  });
});
