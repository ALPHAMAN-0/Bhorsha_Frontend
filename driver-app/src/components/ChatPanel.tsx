'use client';

import { useEffect, useRef } from 'react';
import { useForm } from '@/hooks/useForm';
import { lastId, quickReplies } from '@/lib/chat';
import { formatTime } from '@/lib/messages';
import { riderName } from '@/lib/rides';
import { MAX, messageForm } from '@/lib/schemas';
import type { Passenger } from '@/lib/types';
import { useDriver } from './DriverProvider';
import { Icon } from './Icon';
import { inputProps, Problem } from './TextField';
import { ErrorText } from './ui';

/** The chat with one rider. Neither side sees the other's phone number. */
export function ChatPanel({ passenger }: { passenger: Passenger }) {
  const { chats, clearNews } = useDriver();
  const { setOpenRider, markRead } = chats;
  const { field, values, submit, reset, busy, error, run } = useForm(
    messageForm,
    { text: '' },
  );
  const log = useRef<HTMLDivElement>(null);
  const riderId = passenger.rider_id;
  const name = riderName(passenger);
  const messages = chats.messagesOf(riderId);
  const newest = lastId(messages);
  const replies = quickReplies(passenger);

  useEffect(() => {
    setOpenRider(riderId);
    clearNews(); // "New message from …" is answered by opening the chat
    return () => setOpenRider(null);
  }, [riderId, setOpenRider, clearNews]);

  useEffect(() => {
    if (newest > 0) {
      markRead(riderId, newest);
    }
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [riderId, newest, markRead]);

  // The keyboard or a join request makes the list shorter: the newest message stays in sight.
  useEffect(() => {
    const list = log.current;
    if (!list) {
      return;
    }
    const observer = new ResizeObserver(() =>
      list.scrollTo({ top: list.scrollHeight }),
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="chat">
      <div
        ref={log}
        className="log"
        role="log"
        aria-label={`Messages with ${name}`}
        tabIndex={0}
      >
        <div className="private">
          <Icon name="info" />
          <div>
            <strong>Your number stays private</strong>
            <p>Phone numbers and emails are hidden in chats.</p>
          </div>
        </div>
        {messages.length === 0 && (
          <p className="muted">No messages yet. Say where you are.</p>
        )}
        <ol>
          {messages.map((m) => (
            <li key={m.id} className={m.from === 'DRIVER' ? 'mine' : undefined}>
              <p>
                <span className="sr-only">
                  {m.from === 'DRIVER' ? 'You' : name}:{' '}
                </span>
                {m.text}
              </p>
              <time dateTime={m.sent_at}>{formatTime(m.sent_at)}</time>
            </li>
          ))}
        </ol>
      </div>
      <div className="composer">
        <ErrorText>{error}</ErrorText>
        {replies.length > 0 && (
          <div className="replies">
            {replies.map((reply) => (
              <button
                key={reply}
                type="button"
                className="outline"
                disabled={busy}
                onClick={() => void run(() => chats.send(riderId, reply))}
              >
                {reply}
              </button>
            ))}
          </div>
        )}
        <Problem field={field('text')} />
        <form
          noValidate
          onSubmit={submit(async ({ text }) => {
            await chats.send(riderId, text);
            reset();
          })}
        >
          <input
            {...inputProps(field('text'))}
            aria-label={`Message to ${name}`}
            placeholder="Write a message"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={MAX.message}
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={busy || !values.text.trim()}
          >
            <Icon name="way" />
          </button>
        </form>
      </div>
    </div>
  );
}
