import type { Metadata } from 'next';
import { OpsShell } from '@support/components/ops-shell';
import { AppealDetail } from '@support/features/cases/components/appeal-detail';
import { appealsPreview } from '@support/features/cases/preview-strikes';
import type { AppealDetailPreviewData } from '@support/features/cases/components/appeal-detail';

export const metadata: Metadata = { title: 'Appeal review preview' };

const appealData: AppealDetailPreviewData = {
  appeal: {
    ...appealsPreview[0],
    created_at: '2026-12-27T14:14:00.000Z',
    statement: 'Two of those drivers stopped on the wrong side of the main road and would not turn around. I could not cross safely, so I cancelled.',
    strike: { ...appealsPreview[0].strike, issued_at: '2026-11-29T04:00:00.000Z' },
  },
  appellantName: 'Sadia Afrin',
  issuerName: 'Mahmud Hasan',
  hoursLeft: 61,
  strikeExplanation: 'Sadia cancelled 4 booked rides after the driver had already arrived.',
  sentLabel: 'Yesterday at 20:14',
  waitingLabel: 'The strike does not count',
  decisionReason: 'Two stops were unsafe, so only two late cancels count',
  rides: [
    { ride: 12, pickup: 'Road 11, Banani', driverStopped: '180 m away, across the road', cancelledAfter: '2 min', driverWaited: 'Yes' },
    { ride: 15, pickup: 'Mohakhali Bus Stand', driverStopped: '210 m away, across the road', cancelledAfter: '3 min', driverWaited: 'Yes' },
    { ride: 19, pickup: 'Gulshan 1 Circle', driverStopped: '10 m away', cancelledAfter: '6 min', driverWaited: 'Yes' },
    { ride: 23, pickup: 'Badda Link Road', driverStopped: '15 m away', cancelledAfter: '5 min', driverWaited: 'Yes' },
  ],
};

export default function AppealPreviewPage() {
  return <OpsShell previewOperator><AppealDetail id={appealData.appeal.id} previewData={appealData} /></OpsShell>;
}
