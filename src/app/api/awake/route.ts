import { notAwake } from '@/lib/api/backend';

/**
 * GET /api/awake: wakes the API up (lib/api/wake.ts). 204 as soon as it answers, 503 when it is still
 * asleep after 30 seconds, and 502 when nobody answers.
 */
export async function GET(request: Request) {
  return (await notAwake(request, 30_000)) ?? new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}
