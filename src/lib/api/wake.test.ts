import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn<typeof fetch>();
const answer = (status: number) => async () => new Response(null, { status });
const asked = () => fetchMock.mock.calls.map(([url]) => String(url));

/** A fresh copy, so no test waits for the question of another. */
async function load() {
  vi.resetModules();
  const [wake, errors] = await Promise.all([import('./wake'), import('./errors')]);
  const refusal = new errors.ApiError(503, errors.SERVER_STARTING, 'The server is starting');
  return { ...wake, ApiError: errors.ApiError, refusal };
}

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('whenAwake', () => {
  it('asks nothing while the API answers', async () => {
    const { whenAwake, apiStart } = await load();
    expect(await whenAwake(async () => 'rides')).toBe('rides');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(apiStart.isStarting()).toBe(false);
  });

  it('waits until the API is awake, says so meanwhile, and then makes the call again', async () => {
    const { whenAwake, apiStart, refusal } = await load();
    fetchMock.mockImplementationOnce(answer(503)).mockImplementationOnce(answer(503)).mockImplementation(answer(204));
    const call = vi.fn().mockRejectedValueOnce(refusal).mockResolvedValue('rides');
    const heard = vi.fn();
    apiStart.subscribe(heard);
    const result = whenAwake(call);
    await vi.advanceTimersByTimeAsync(0);
    expect(apiStart.isStarting()).toBe(true);
    await vi.advanceTimersByTimeAsync(9_000);
    expect(apiStart.isStarting()).toBe(true);
    expect(call).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await result).toBe('rides');
    expect(apiStart.isStarting()).toBe(false);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('asks once for all calls that wait', async () => {
    const { whenAwake, refusal } = await load();
    fetchMock.mockImplementationOnce(answer(503)).mockImplementation(answer(204));
    const calls = [1, 2, 3].map((n) => whenAwake(vi.fn().mockRejectedValueOnce(refusal).mockResolvedValue(n)));
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await Promise.all(calls)).toEqual([1, 2, 3]);
    expect(asked()).toEqual(['/api/awake', '/api/awake']);
  });

  it('finds out why a call gets no answer: its host may be holding it', async () => {
    const { whenAwake, apiStart } = await load();
    fetchMock.mockImplementation(() => new Promise(() => {}));
    const held = Promise.withResolvers<string>();
    const result = whenAwake(() => held.promise);
    await vi.advanceTimersByTimeAsync(900);
    expect(fetchMock).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(asked()).toEqual(['/api/awake']);
    expect(apiStart.isStarting()).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(apiStart.isStarting()).toBe(true);
    held.resolve('rides');
    expect(await result).toBe('rides');
  });

  it('says nothing about a call that is slow for another reason', async () => {
    const { whenAwake, apiStart } = await load();
    fetchMock.mockImplementation(answer(204));
    const heard = vi.fn();
    apiStart.subscribe(heard);
    const result = whenAwake(() => new Promise<string>((done) => setTimeout(done, 8_000, 'report')));
    await vi.advanceTimersByTimeAsync(8_000);
    expect(await result).toBe('report');
    expect(asked()).toEqual(['/api/awake']);
    expect(heard).not.toHaveBeenCalled();
  });

  it('does not even make a new call while the API is known to be starting', async () => {
    const { whenAwake, refusal } = await load();
    fetchMock.mockImplementationOnce(answer(503)).mockImplementation(answer(204));
    void whenAwake(vi.fn().mockRejectedValueOnce(refusal).mockResolvedValue(1));
    await vi.advanceTimersByTimeAsync(100);
    const later = vi.fn().mockResolvedValue(2);
    const result = whenAwake(later);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(later).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await result).toBe(2);
  });

  it('goes on the moment the API is awake, also when the refusal itself came late', async () => {
    const { whenAwake, refusal } = await load();
    // The call waited for another tab first. The host holds the question for 7 seconds.
    fetchMock.mockImplementation(() => new Promise((done) => setTimeout(done, 7_000, new Response(null, { status: 204 }))));
    const call = vi.fn(async () => 'rides').mockImplementationOnce(() => new Promise((_, fail) => setTimeout(fail, 6_000, refusal)));
    const result = whenAwake(call);
    await vi.advanceTimersByTimeAsync(7_900);
    expect(call).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(call).toHaveBeenCalledTimes(2);
    expect(await result).toBe('rides');
  });

  it('gives up after three minutes, with the refusal', async () => {
    const { whenAwake, apiStart, refusal } = await load();
    fetchMock.mockImplementation(answer(503));
    const result = whenAwake(() => Promise.reject(refusal)).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(179_000);
    expect(apiStart.isStarting()).toBe(true);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await result).toBe(refusal);
    expect(apiStart.isStarting()).toBe(false);
  });

  it('does not repeat a call that failed for another reason', async () => {
    const { whenAwake, ApiError } = await load();
    const call = vi.fn().mockRejectedValue(new ApiError(502, 'BACKEND_UNREACHABLE', 'No answer'));
    await expect(whenAwake(call)).rejects.toMatchObject({ code: 'BACKEND_UNREACHABLE' });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('does not wait for the API when it is the connection that is gone', async () => {
    const { untilAwake, apiStart } = await load();
    fetchMock.mockRejectedValue(new TypeError('network'));
    await untilAwake();
    expect(asked()).toEqual(['/api/awake']);
    expect(apiStart.isStarting()).toBe(false);
  });

  it('does not wait for an API that is down, so the page can say so', async () => {
    const { whenAwake, apiStart, refusal, ApiError } = await load();
    fetchMock.mockImplementation(answer(502));
    const down = new ApiError(502, 'BACKEND_UNREACHABLE', 'No answer');
    const result = whenAwake(vi.fn().mockRejectedValueOnce(refusal).mockRejectedValue(down)).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await result).toBe(down);
    expect(asked()).toEqual(['/api/awake']);
    expect(apiStart.isStarting()).toBe(false);
  });

  it('does not wait for ever on a connection that has died without a word', async () => {
    const limit = vi.spyOn(AbortSignal, 'timeout');
    const { untilAwake } = await load();
    fetchMock.mockImplementation(answer(204));
    await untilAwake();
    expect(limit).toHaveBeenCalledExactlyOnceWith(35_000);
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(limit.mock.results[0].value);
    limit.mockRestore();
  });

  it('pauses before it repeats a call that the host refuses although the API is awake', async () => {
    const { whenAwake, refusal } = await load();
    fetchMock.mockImplementation(answer(204));
    const call = vi.fn().mockRejectedValueOnce(refusal).mockResolvedValue('rides');
    const result = whenAwake(call);
    await vi.advanceTimersByTimeAsync(4_900);
    expect(call).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(await result).toBe('rides');
  });
});
