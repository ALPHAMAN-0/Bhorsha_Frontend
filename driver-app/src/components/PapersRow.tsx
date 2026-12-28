'use client';

import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { GoRow } from './GoRow';

/** How many papers are approved: without them all, a driver cannot go online. */
export function PapersRow() {
  const { data: papers } = useLoad(api.papers);
  return (
    <GoRow
      href="/papers/"
      icon="file"
      label="Documents"
      about={
        papers
          ? `${papers.approved} of ${papers.required} approved`
          : 'Licence, ID, vehicle papers'
      }
    />
  );
}
