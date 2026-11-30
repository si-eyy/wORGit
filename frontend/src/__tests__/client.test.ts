import { api, setClientToken, setUnauthenticatedHandler } from '@/api/client';
import { ApiError } from '@/api/errors';

function respond(status: number, body?: unknown) {
  return Promise.resolve({
    status,
    ok: status >= 200 && status < 300,
    text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
  } as Response);
}

describe('api client', () => {
  const signOut = jest.fn();
  let fetchMock: jest.Mock;

  beforeEach(() => {
    signOut.mockReset();
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    setClientToken('abc');
    setUnauthenticatedHandler(signOut);
  });

  it('sends the bearer token and JSON body', async () => {
    fetchMock.mockReturnValue(respond(200, { ok: true }));
    await expect(api('POST', '/api/x', { a: 1 })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/x$/);
    expect(init.headers.Authorization).toBe('Bearer abc');
    expect(init.body).toBe('{"a":1}');
  });

  it('204 resolves with undefined', async () => {
    fetchMock.mockReturnValue(respond(204));
    await expect(api('DELETE', '/api/x')).resolves.toBeUndefined();
  });

  it('turns the error shape into ApiError with code, message and field', async () => {
    fetchMock.mockReturnValue(respond(400, { status: 400, code: 'INVALID_PROFILE', message: 'Bio must be 150 characters or fewer', field: 'bio' }));
    const e = await api('PUT', '/api/student/profile', {}).catch((x) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect(e).toMatchObject({ status: 400, code: 'INVALID_PROFILE', message: 'Bio must be 150 characters or fewer', field: 'bio' });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('401 UNAUTHENTICATED signs out', async () => {
    fetchMock.mockReturnValue(respond(401, { status: 401, code: 'UNAUTHENTICATED', message: 'Please log in.' }));
    await expect(api('GET', '/api/student/dashboard')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('a wrong login (401 AUTHENTICATION_FAILED) does not sign anyone out', async () => {
    fetchMock.mockReturnValue(respond(401, { status: 401, code: 'AUTHENTICATION_FAILED', message: 'ID or password is incorrect' }));
    await expect(api('POST', '/api/auth/login', {})).rejects.toMatchObject({ message: 'ID or password is incorrect' });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('an unreachable server becomes NETWORK', async () => {
    fetchMock.mockReturnValue(Promise.reject(new TypeError('Failed to fetch')));
    await expect(api('GET', '/api/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });
});
