import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ChatPage } from '@/components/ChatPage';

export const metadata: Metadata = { title: 'Chat' };

/** /chat/?rider=3: the address is only known in the browser, so the static page waits for it. */
export default function Page() {
  return (
    <Suspense>
      <ChatPage />
    </Suspense>
  );
}
