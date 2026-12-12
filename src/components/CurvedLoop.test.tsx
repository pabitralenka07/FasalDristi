import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CurvedLoop from './CurvedLoop';

describe('CurvedLoop', () => {
  it('renders an SVG curved textPath with the provided marquee text and separator', () => {
    const { container } = render(
      <CurvedLoop
        marqueeText="FASALDRISHTI ODISHA MANDI"
        separator="✦"
        separatorColor="#C2410C"
        shape="arc"
      />,
    );

    const svg = screen.getByRole('img', {
      name: /FASALDRISHTI ODISHA MANDI/i,
    });
    expect(svg).toBeInTheDocument();
    expect(container.querySelector('textPath')).toBeInTheDocument();
  });
});
