import { act, cleanup, render } from '@testing-library/react';
import { Activity, StrictMode } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

// jsdom has no modal dialogs. As in a browser, the close event comes a moment after close().
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return;
    this.open = false;
    setTimeout(() => this.dispatchEvent(new Event('close')));
  };
});
afterEach(cleanup);

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 5)));
const isOpen = (container: HTMLElement) => container.querySelector('dialog')?.open;

describe('Dialog', () => {
  it('opens and closes with its prop', async () => {
    const { container, rerender } = render(<Dialog open title="Refund" onClose={() => {}} />);
    expect(isOpen(container)).toBe(true);
    rerender(<Dialog open={false} title="Refund" onClose={() => {}} />);
    await settle();
    expect(isOpen(container)).toBe(false);
  });

  it('does not stay open in a page that Next has hidden: it would block the next page', async () => {
    const onClose = vi.fn();
    const page = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <Dialog open title="New staff account" onClose={onClose} />
      </Activity>
    );
    const { container, rerender } = render(page('visible'));
    expect(isOpen(container)).toBe(true);
    rerender(page('hidden'));
    await settle();
    expect(isOpen(container)).toBe(false);
    expect(onClose).toHaveBeenCalled();
  });

  it('stays open when React runs effects twice in development', async () => {
    const onClose = vi.fn();
    const { container } = render(
      <StrictMode>
        <Dialog open title="Refund" onClose={onClose} />
      </StrictMode>,
    );
    await settle();
    expect(isOpen(container)).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });
});
