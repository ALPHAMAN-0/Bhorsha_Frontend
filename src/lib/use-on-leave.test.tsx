import { fireEvent, screen } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { showKept } from './__tests__/kept-page';
import { useOnLeave, useStartAgain } from './use-on-leave';

describe('useOnLeave', () => {
  function Note({ onLeave }: { onLeave: (sent: boolean) => void }) {
    const [sent, setSent] = useState(false);
    useOnLeave(() => {
      onLeave(sent);
      setSent(false);
    });
    return <button onClick={() => setSent(true)}>{sent ? 'Sent' : 'Send'}</button>;
  }

  it('puts the answer away when the page is left, and knows the newest state', () => {
    const onLeave = vi.fn();
    const { leave, comeBack } = showKept(<Note onLeave={onLeave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('button', { name: 'Sent' })).toBeInTheDocument();
    expect(onLeave).not.toHaveBeenCalled();

    leave();
    expect(onLeave).toHaveBeenCalledExactlyOnceWith(true);
    comeBack();
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  it('does no harm when React runs effects twice in development', () => {
    const onLeave = vi.fn();
    showKept(
      <StrictMode>
        <Note onLeave={onLeave} />
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('button', { name: 'Sent' })).toBeInTheDocument();
  });
});

describe('useStartAgain', () => {
  function Form({ onSent }: { onSent: () => void }) {
    const [text, setText] = useState('');
    return (
      <>
        <input aria-label="Text" value={text} onChange={(event) => setText(event.target.value)} />
        <button onClick={onSent}>Send</button>
      </>
    );
  }
  function Page() {
    const { key, done } = useStartAgain();
    return <Form key={key} onSent={done} />;
  }
  const text = () => screen.getByRole('textbox', { name: 'Text' });

  it('keeps what was typed until the form is sent, and is empty after that', () => {
    const { leave, comeBack } = showKept(<Page />);
    fireEvent.change(text(), { target: { value: 'half a report' } });
    leave();
    comeBack();
    expect(text()).toHaveValue('half a report');

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(text()).toHaveValue('half a report');
    leave();
    comeBack();
    expect(text()).toHaveValue('');
  });
});
