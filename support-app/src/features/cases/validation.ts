import { z } from 'zod';

export const caseResolutionSchema = z.object({
  status: z.enum(['UPHELD', 'DISMISSED', 'WITHDRAWN', 'UNDER_REVIEW']),
  resolution: z.string().trim().max(4000, 'Use 4,000 characters or fewer.'),
}).superRefine(({ status, resolution }, context) => {
  if ((status === 'UPHELD' || status === 'DISMISSED') && resolution.length === 0) {
    context.addIssue({ code: 'custom', path: ['resolution'], message: 'Add a reason before resolving this case.' });
  }
});

export const strikeReasonSchema = z.object({
  reason: z.string().trim().min(1, 'Enter a reason for the strike.').max(2000, 'Use 2,000 characters or fewer.'),
});

export const appealDecisionSchema = z.object({
  decisionReason: z.string().trim().min(1, 'Explain your decision.').max(4000, 'Use 4,000 characters or fewer.'),
});

export const caseNoteSchema = z.object({
  note: z.string().trim().min(1, 'Write a note before saving.').refine(
    (note) => note.split(/\s+/).filter(Boolean).length <= 200,
    'Use 200 words or fewer.',
  ),
});

export type CaseResolutionValues = z.infer<typeof caseResolutionSchema>;
export type StrikeReasonValues = z.infer<typeof strikeReasonSchema>;
export type AppealDecisionValues = z.infer<typeof appealDecisionSchema>;
