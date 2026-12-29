import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PageError } from './page-error';

describe('PageError', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('tries again, and leads back to the start page of the area', () => {
    const retry = vi.fn();
    render(<PageError error={new Error('secret details')} retry={retry} home="/ops" />);

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Go to the start page' })).toHaveAttribute('href', '/ops');
    expect(screen.queryByText(/secret details/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Reference/)).not.toBeInTheDocument();
  });

  it('shows the number that Next.js gives an error from the server', () => {
    render(<PageError error={Object.assign(new Error('x'), { digest: '2417896' })} retry={() => undefined} home="/" />);
    expect(screen.getByText('2417896')).toBeInTheDocument();
  });

  it('copes with a thrown value that is no Error', () => {
    render(<PageError error="broken" retry={() => undefined} home="/" />);
    expect(screen.getByRole('heading', { name: 'This page did not open' })).toBeInTheDocument();
  });
});
