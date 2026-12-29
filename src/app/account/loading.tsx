import { PageSkeleton } from '@/components/ui/feedback';

/** For the moment between a click and the first part of the page, when the page is not prefetched yet. */
export default function Loading() {
  return <PageSkeleton />;
}
