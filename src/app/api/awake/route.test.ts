import { beforeEach, expect, it, vi } from 'vitest';
import { GET } from './route';

const fetchMock = vi.fn<typeof fetch>();
const ask = async () => {
  const response = await GET(new Request('https://ride.example/api/awake'));
  const error = response.status === 204 ? null : (await response.json()).error;
  return { status: response.status, code: error?.code ?? null, talksOfAStart: /starting/.test(error?.message ?? '') };
};
const page = (status: number) => new Response('<!DOCTYPE html>', { status, headers: { 'content-type': 'text/html' } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

it('is 204 when the API itself answers, whatever it says', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ success: true, data: 'Hello World!', meta: {} }));
  expect(await ask()).toEqual({ status: 204, code: null, talksOfAStart: false });
  fetchMock.mockResolvedValueOnce(Response.json({ success: false, error: { code: 'TOO_MANY_REQUESTS' }, meta: {} }, { status: 429 }));
  expect(await ask()).toEqual({ status: 204, code: null, talksOfAStart: false });
});

it('says that the API is starting when its host refuses the question, or holds it for 30 seconds', async () => {
  fetchMock.mockResolvedValueOnce(page(503));
  expect(await ask()).toEqual({ status: 503, code: 'SERVER_STARTING', talksOfAStart: true });

  const limit = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
  fetchMock.mockImplementationOnce(async (_url, init) => {
    init?.signal?.throwIfAborted();
    return new Response();
  });
  expect(await ask()).toEqual({ status: 503, code: 'SERVER_STARTING', talksOfAStart: true });
  expect(limit).toHaveBeenCalledWith(30_000);
  limit.mockRestore();
});

it('does not call an API that is down "starting"', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('ECONNREFUSED'));
  expect(await ask()).toEqual({ status: 502, code: 'BACKEND_UNREACHABLE', talksOfAStart: false });
  fetchMock.mockResolvedValueOnce(page(502));
  expect(await ask()).toEqual({ status: 502, code: 'BACKEND_UNREACHABLE', talksOfAStart: false });
});
