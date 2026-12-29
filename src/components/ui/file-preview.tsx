'use client';

import { FileText } from 'lucide-react';
import Image from 'next/image';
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
      <div className="grid h-56 place-items-center bg-subtle text-faint">
        <FileText className="size-10" aria-hidden />
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={large ? `Make "${name}" small` : `See "${name}" large`}
      className={cn(
        'relative block w-full bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
        large ? 'h-[80vh]' : 'h-56',
      )}
    >
      {/* It needs the login, so it must not go through the image optimizer. Loaded when it comes near the screen. */}
      <Image src={url} alt={name} fill unoptimized className="object-contain" />
    </button>
  );
}
