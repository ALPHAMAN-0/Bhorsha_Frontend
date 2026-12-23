import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Card, CardBody, CardHeader } from '../ui/card';
import { Logo } from './logo';

/** The frame of the pages for visitors: log in, sign up, reset the password. */
export function AuthFrame({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" prefetch={false} aria-label="Bhorsha home">
          <Logo />
        </Link>
        <Link href="/" prefetch={false} className="text-sm font-medium text-slate-600 hover:text-slate-900">
          Back home
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
        <Card className="w-full">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Icon className="size-4 text-teal-700" aria-hidden />
                <span>{title}</span>
              </span>
            }
            description={description}
          />
          <CardBody className="space-y-4">{children}</CardBody>
        </Card>
      </main>
    </div>
  );
}

/** "Already have an account? Log in" */
export function AuthSwitch({ question, href, action }: { question: string; href: string; action: string }) {
  return (
    <p className="border-t border-slate-100 pt-3 text-center text-sm text-slate-600">
      {question}{' '}
      <Link href={href} prefetch={false} className="font-medium text-teal-800 underline-offset-2 hover:underline">
        {action}
      </Link>
    </p>
  );
}
