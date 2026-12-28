'use client';

import { FileText } from 'lucide-react';
import { cn } from '@/lib/cn';

/** A private image or PDF from the API: a small picture that grows when it is pressed. */
export function FilePreview({
  url,
  name,
  contentType,
  large,
  onToggle,
}: {
  url: string;
  name: string;
  contentType: string;
  large: boolean;
  onToggle: () => void;
}) {
  if (!contentType.startsWith('image/')) {
    return (
      <div className="grid h-40 place-items-center bg-subtle text-faint">
        <FileText className="size-10" aria-hidden />
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={large ? `Make "${name}" small` : `See "${name}" large`}
      className="block w-full bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
    >
      {/* It needs the login, so it must not go through the image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={name} className={cn('mx-auto object-contain', large ? 'max-h-[80vh]' : 'h-40 w-full')} />
    </button>
  );
}
