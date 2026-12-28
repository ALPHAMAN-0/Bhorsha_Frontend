'use client';

import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { useCaseLogs } from '@/features/cases/hooks';
import type { CaseLogEntry } from '@/features/cases/types';
import { formatDateTime, humanize } from '@/lib/format';

const PARTY_TONE = { REPORTER: 'blue', SUBJECT: 'amber', OTHER: 'gray' } as const;

export function CaseLog({ id }: { id: number }) {
  const [all, setAll] = useState(false);
  const logs = useCaseLogs(id, all);

  return (
    <Card>
      <CardHeader
        title="What happened in the app"
        description="Requests about the ride and by the reporter in the 24 hours before the report, oldest first."
        actions={<label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="size-4 accent-teal-700" checked={all} onChange={(event) => setAll(event.target.checked)} />Include successful reads</label>}
      />
      {logs.isPending ? <CardBody><Skeleton className="h-24 w-full" /></CardBody> : logs.error ? (
        <CardBody><ErrorAlert error={logs.error} title="Could not load the log" /></CardBody>
      ) : logs.data.items.length === 0 ? (
        <EmptyState title="Nothing logged" description="No requests match this case in the retained window." />
      ) : (
        <>
          {logs.data.meta?.more && <div className="px-5 pt-4"><Alert tone="info">Older activity exists that is not shown; the newest {logs.data.meta.limit} rows are listed.</Alert></div>}
          <Table>
            <THead><tr><TH>Time</TH><TH>Who</TH><TH>Action</TH><TH>Result</TH></tr></THead>
            <TBody>{logs.data.items.map((row) => <CaseLogRow key={row.id} row={row} />)}</TBody>
          </Table>
        </>
      )}
    </Card>
  );
}

function CaseLogRow({ row }: { row: CaseLogEntry }) {
  const failed = row.status >= 400;
  return (
    <tr>
      <TD className="whitespace-nowrap">{formatDateTime(row.created_at)}</TD>
      <TD>
        {row.party ? <Badge tone={PARTY_TONE[row.party]}>{humanize(row.party)}</Badge> : <span className="text-slate-500">Not logged in</span>}
        {row.user_name && <span className="ml-2">{row.user_name}</span>}
        {row.user_role && !row.user_name && <span className="ml-2 text-slate-500">{humanize(row.user_role)}</span>}
      </TD>
      <TD>{row.action}<p className="font-mono text-xs text-slate-500">{row.method} {row.path}</p></TD>
      <TD><Badge tone={failed ? 'red' : 'green'}>{row.status}</Badge>{row.error_message && <p className="mt-1 max-w-xs text-xs text-rose-700">{row.error_message}</p>}</TD>
    </tr>
  );
}
