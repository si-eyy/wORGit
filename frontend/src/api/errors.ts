/** The backend's one error shape: { status, code, message, field?, timestamp }. */
export type ErrorCode =
  | 'AUTHENTICATION_FAILED'
  | 'UNAUTHENTICATED'
  | 'ACCESS_DENIED'
  | 'ROOM_ACCESS'
  | 'INVALID_REQUEST'
  | 'NOT_FOUND'
  | 'DATA_STORE'
  | 'SERVICE_ERROR'
  | 'INVALID_INPUT'
  | 'INVALID_PASSWORD'
  | 'INVALID_MESSAGE'
  | 'INVALID_PROFILE'
  | 'DUPLICATE_MEMBERSHIP'
  | 'CERTIFICATE_NOT_ELIGIBLE'
  | 'TOO_MANY_ATTEMPTS'
  | 'NETWORK'; // app-side: the server could not be reached at all

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode | string,
    message: string,
    public readonly field?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const NETWORK_MESSAGE = 'We could not reach the server. Try again in a moment.';

/** Where a failed page load goes (README error table). null = show it inline on the form instead. */
export type ErrorDestination =
  | { kind: 'login' }
  | { kind: 'access-denied'; message: string; room: boolean }
  | { kind: 'invalid-request' }
  | { kind: 'not-found' }
  | { kind: 'service-error' }
  | null;

export function destinationFor(error: unknown): ErrorDestination {
  if (!(error instanceof ApiError)) {
    return { kind: 'service-error' };
  }
  switch (error.code) {
    case 'UNAUTHENTICATED':
      return { kind: 'login' };
    case 'ACCESS_DENIED':
      return { kind: 'access-denied', message: error.message, room: false };
    case 'ROOM_ACCESS':
      return { kind: 'access-denied', message: error.message, room: true };
    case 'INVALID_REQUEST':
      return { kind: 'invalid-request' };
    case 'NOT_FOUND':
      return { kind: 'not-found' };
    case 'DATA_STORE':
    case 'SERVICE_ERROR':
    case 'NETWORK':
      return { kind: 'service-error' };
    default:
      return null; // INVALID_INPUT and friends, DUPLICATE_MEMBERSHIP, CERTIFICATE_NOT_ELIGIBLE, ...: inline
  }
}
