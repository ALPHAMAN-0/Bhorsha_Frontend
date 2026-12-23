'use client';

import { Send } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { useRideChat, useSendChat } from '../hooks';
import { CHAT_MAX_LENGTH } from '../types';

const timeOf = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'Asia/Dhaka' });

/** Messages between the rider and their driver. The API hides phone numbers and emails in them. */
export function RideChat({ rideId, driver, isLive }: { rideId: number; driver: string; isLive: boolean }) {
  const chat = useRideChat(rideId, isLive);
  const send = useSendChat(rideId);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLOListElement>(null);
  const messages = chat.data ?? [];
  const newest = messages.at(-1)?.id;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [newest]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (message) send.mutate(message, { onSuccess: () => setText('') });
  }

  return (
    <section aria-label={`Messages with ${driver}`} className="rounded-xl border border-slate-200 bg-white">
      <h3 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">Message {driver}</h3>
      {messages.length > 0 && (
        <ol ref={listRef} aria-live="polite" className="max-h-64 space-y-2 overflow-y-auto px-4 py-3">
          {messages.map((message) => {
            const mine = message.from === 'RIDER';
            return (
              <li key={message.id} className={cn('flex', mine && 'justify-end')}>
                <div className={cn('max-w-[85%] rounded-2xl px-3 py-2 text-sm', mine ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-900')}>
                  <span className="sr-only">{mine ? 'You' : message.sender_first_name}: </span>
                  <p className="break-words whitespace-pre-wrap">{message.text}</p>
                  <p className={cn('mt-0.5 text-[11px]', mine ? 'text-teal-100' : 'text-slate-500')}>
                    {timeOf.format(new Date(message.sent_at))}
                    {message.masked && ' · contact details hidden'}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <form onSubmit={submit} className="flex gap-2 p-3">
        <Input
          aria-label={`Message to ${driver}`}
          placeholder="I am at the main gate"
          maxLength={CHAT_MAX_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
        <Button type="submit" loading={send.isPending} disabled={!text.trim()} aria-label="Send">
          <Send className="size-4" aria-hidden />
        </Button>
      </form>
      <ErrorAlert error={send.error ?? chat.error} title={send.error ? 'Your message was not sent' : 'Messages did not load'} className="mx-3 mb-3" />
    </section>
  );
}
