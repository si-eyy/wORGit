import type { Href } from 'expo-router';

/**
 * ST-03 for one organization. Built as a plain path so the type check passes even before Expo has
 * regenerated its typed route list (.expo/types) for the new page.
 */
export function orgHref(orgId: string): Href {
  return `/organizations/${encodeURIComponent(orgId)}` as Href;
}

/** ST-05 with one room open (the Lobby when roomId is left out). */
export function chatHref(roomId?: string): Href {
  return (roomId ? `/chats?room=${encodeURIComponent(roomId)}` : '/chats') as Href;
}
