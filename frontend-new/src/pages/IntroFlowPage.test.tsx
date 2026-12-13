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

    const ringImg = screen.getByRole('img', {
      name: /^FASALDRISHTI • ODISHA MANDI •$/,
    });
    expect(ringImg).toBeInTheDocument();

    const photo = screen.getByAltText(/Green potato farm rows/i);
    expect(photo).toHaveAttribute('src', '/images/odisha-potato-field.jpg');
  });

  it('slides through the 3 uploaded photos after the circle showcase', () => {
    render(<IntroFlowPage onEnter={vi.fn()} />);

    expect(
      screen.getByAltText(/Odisha farmers checking voice and mobile mandi advice/i),
    ).toHaveAttribute('src', '/images/front-farmers-mobile.jpg');

    fireEvent.click(screen.getByRole('button', { name: /Next photo/i }));
    expect(
      screen.getByAltText(/Red mesh bags and loose piles of potatoes/i),
    ).toHaveAttribute('src', '/images/front-potato-mandi.jpg');

    fireEvent.click(screen.getByRole('button', { name: /Next photo/i }));
    expect(
      screen.getByAltText(/Fresh red onions piled with crates and sacks/i),
    ).toHaveAttribute('src', '/images/front-onion-mandi.jpg');
  });

  it('switches between English and Odia copy cleanly', () => {
    render(<IntroFlowPage onEnter={vi.fn()} />);

    expect(
      screen.getByRole('heading', {
        name: /Know when to sell today or store for better returns/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /JAY JAWAN JAY KISAN/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ଓଡ଼ିଆ' }));
    expect(
      screen.getByRole('heading', {
        name: /ଆଜି ବିକିବେ ନା ଭଲ ଦର ପାଇଁ ରଖିବେ/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /ଜୟ ଜବାନ ଜୟ କିଷାନ/i }),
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

  it('App shows IntroFlowPage first, enters Home, and returns to start when clicking FasalDrishti', () => {
    render(<App />);

    expect(
      screen.getByRole('img', { name: /^FASALDRISHTI • ODISHA MANDI •$/ }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Enter FasalDrishti/i }),
    );
    expect(
      screen.getByRole('heading', { name: 'FasalDrishti' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'FasalDrishti' }));
    expect(
      screen.getByRole('img', { name: /^FASALDRISHTI • ODISHA MANDI •$/ }),
    ).toBeInTheDocument();
  });

  it('renders CurvedLoop marquee and social links in the front page footer', () => {
    render(<IntroFlowPage onEnter={vi.fn()} />);

    expect(
      screen.getByRole('img', {
        name: /JAY JAWAN JAY KISAN/i,
      }),
    ).toBeInTheDocument();

    const footerNav = screen.getByRole('navigation', {
      name: /Connect & share/i,
    });
    expect(footerNav).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /GitHub/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Source Code/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Instagram/i })).toHaveAttribute(
      'href',
      'https://www.instagram.com/',
    );
    expect(screen.getByRole('link', { name: /WhatsApp/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Email/i })).toHaveAttribute(
      'href',
      'mailto:pabitralenka489@gmail.com',
    );
  });
});
