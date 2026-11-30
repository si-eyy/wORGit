import { ApiError, destinationFor } from '@/api/errors';

const err = (status: number, code: string) => new ApiError(status, code, 'msg');

describe('error codes to screens (README table)', () => {
  it.each([
    ['UNAUTHENTICATED', 401, 'login'],
    ['ACCESS_DENIED', 403, 'access-denied'],
    ['ROOM_ACCESS', 403, 'access-denied'],
    ['INVALID_REQUEST', 400, 'invalid-request'],
    ['NOT_FOUND', 404, 'not-found'],
    ['DATA_STORE', 503, 'service-error'],
    ['SERVICE_ERROR', 500, 'service-error'],
    ['NETWORK', 0, 'service-error'],
  ])('%s goes to %s', (code, status, kind) => {
    expect(destinationFor(err(status as number, code as string))?.kind).toBe(kind);
  });

  it.each(['INVALID_INPUT', 'INVALID_PASSWORD', 'INVALID_MESSAGE', 'INVALID_PROFILE', 'DUPLICATE_MEMBERSHIP',
    'CERTIFICATE_NOT_ELIGIBLE', 'TOO_MANY_ATTEMPTS', 'AUTHENTICATION_FAILED'])('%s stays inline', (code) => {
    expect(destinationFor(err(400, code))).toBeNull();
  });

  it('room access keeps the server message and marks the room variant', () => {
    const to = destinationFor(new ApiError(403, 'ROOM_ACCESS', 'You need to be a member of Developers Guild to enter this room.'));
    expect(to).toEqual({ kind: 'access-denied', room: true, message: 'You need to be a member of Developers Guild to enter this room.' });
  });

  it('anything that is not an ApiError is treated as a service error', () => {
    expect(destinationFor(new TypeError('x'))?.kind).toBe('service-error');
  });
});
