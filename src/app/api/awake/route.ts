import { isAwake, starting } from '@/lib/api/backend';

/** GET /api/awake: 204 as soon as the API answers, 503 when it is not awake after 30 seconds. The question also wakes it up (lib/api/wake.ts). */
export async function GET(request: Request) {
  return (await isAwake(request, 30_000)) ? new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }) : starting();
}
