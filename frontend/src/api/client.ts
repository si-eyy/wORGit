import { API_URL } from '@/config';

import { ApiError, NETWORK_MESSAGE } from './errors';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

let currentToken: string | null = null;
let onUnauthenticated: () => void = () => {};

/** The bearer token sent with every request (null = signed out). Set by the session module. */
export function setClientToken(token: string | null) {
  currentToken = token;
}

/** What a 401 UNAUTHENTICATED (expired token or deleted account) does: the session provider signs out. */
export function setUnauthenticatedHandler(handler: () => void) {
  onUnauthenticated = handler;
}

/**
 * Calls the backend. Resolves with the JSON body (undefined for 204). Rejects with ApiError: the backend's
 * code and message, or code NETWORK when the server cannot be reached. A 401 UNAUTHENTICATED (expired token
 * or deleted account) also signs the user out.
 */
export async function api<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = currentToken;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', NETWORK_MESSAGE);
  }

  return read<T>(response);
}

/**
 * POSTs one file as multipart/form-data in the part "file" (AD-03 logo and cover). part: a File or Blob on the
 * web, or { uri, name, type } on iOS and Android. The browser or the platform sets the multipart boundary.
 */
export async function apiUpload<T>(path: string, part: Blob | { uri: string; name: string; type: string }, fileName = 'image'): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (currentToken) {
    headers.Authorization = `Bearer ${currentToken}`;
  }
  const form = new FormData();
  if (typeof Blob !== 'undefined' && part instanceof Blob) {
    form.append('file', part, fileName);
  } else {
    form.append('file', part as unknown as Blob);
  }
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { method: 'POST', headers, body: form });
  } catch {
    throw new ApiError(0, 'NETWORK', NETWORK_MESSAGE);
  }
  return read<T>(response);
}

/** The JSON body (undefined for 204), or an ApiError with the backend's code, message and field. */
async function read<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  const json = text ? safeParse(text) : undefined;

  if (!response.ok) {
    const e = (json ?? {}) as { code?: string; message?: string; field?: string };
    const error = new ApiError(response.status, e.code ?? fallbackCode(response.status),
      e.message ?? 'Something went wrong on our side. Try again.', e.field ?? undefined);
    if (error.code === 'UNAUTHENTICATED') {
      onUnauthenticated();
    }
    throw error;
  }
  return json as T;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function fallbackCode(status: number): string {
  if (status === 401) return 'UNAUTHENTICATED';
  if (status === 403) return 'ACCESS_DENIED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400) return 'INVALID_REQUEST';
  return status >= 500 ? 'SERVICE_ERROR' : 'INVALID_REQUEST';
}
