import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BottomLinks } from './rider-bottom-nav';

describe('the menu at the bottom of a phone', () => {
  it('has the pages a rider needs most, and marks the open one', () => {
    render(<BottomLinks pathname="/rider/safety" />);
    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Home', '/rider'],
      ['Share', '/rider/share'],
      ['Trips', '/rider/rides'],
      ['Safety', '/rider/safety'],
      ['Account', '/account'],
    ]);
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Safety');
  });

  it('marks the page that leads to one without a link of its own', () => {
    render(<BottomLinks pathname="/rider/dashboard" />);
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Trips');
  });

  it('marks nothing before the address is known', () => {
    render(<BottomLinks />);
    expect(screen.queryByRole('link', { current: 'page' })).not.toBeInTheDocument();
  });
});
