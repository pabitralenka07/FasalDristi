import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import i18n from '../i18n';
import { IntroFlowPage } from './IntroFlowPage';

describe('IntroFlowPage', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('renders CircularText with FASALDRISHTI text and centered farm image', () => {
    render(<IntroFlowPage onEnter={vi.fn()} />);

    const ringImg = screen.getByRole('img', { name: /FASALDRISHTI/i });
    expect(ringImg).toBeInTheDocument();

    const photo = screen.getByAltText(/Green potato farm rows/i);
    expect(photo).toHaveAttribute('src', '/images/odisha-potato-field.jpg');
  });

  it('switches between English and Odia copy cleanly', () => {
    render(<IntroFlowPage onEnter={vi.fn()} />);

    expect(
      screen.getByRole('heading', {
        name: /Know when to sell today or store for better returns/i,
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆ' }));
    expect(
      screen.getByRole('heading', {
        name: /ଆଜି ବିକିବେ ନା ଭଲ ଦର ପାଇଁ ରଖିବେ/i,
      }),
    ).toBeInTheDocument();
  });

  it('triggers onEnter with advice or selected flow step tab', () => {
    const onEnter = vi.fn();
    render(<IntroFlowPage onEnter={onEnter} />);

    fireEvent.click(
      screen.getByRole('button', { name: /Enter FasalDrishti/i }),
    );
    expect(onEnter).toHaveBeenCalledWith('advice');

    fireEvent.click(
      screen.getByRole('button', { name: /3\. Start Agri-Business/i }),
    );
    expect(onEnter).toHaveBeenCalledWith('business');
  });

  it('App shows IntroFlowPage first and transitions into Home when entered', () => {
    render(<App />);

    expect(
      screen.getByRole('img', { name: /FASALDRISHTI/i }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Enter FasalDrishti/i }),
    );
    expect(
      screen.getByRole('heading', { name: 'FasalDrishti' }),
    ).toBeInTheDocument();
  });
});
