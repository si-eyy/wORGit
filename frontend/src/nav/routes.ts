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

/** ST-07, the printable certificate (students from ST-06; staff from AD-11 "View"). */
export function certificateHref(certificateId: string): Href {
  return `/certificate/${encodeURIComponent(certificateId)}` as Href;
}

/** AD-03 for one organization. */
export function orgEditHref(orgId: string): Href {
  return `/admin/organizations/${encodeURIComponent(orgId)}` as Href;
}

/** AD-04 Members of one organization. */
export function orgMembersHref(orgId: string): Href {
  return `/admin/organizations/${encodeURIComponent(orgId)}/members` as Href;
}

/** AD-03 "Add organization". */
export const orgNewHref = '/admin/organizations/new' as Href;

/** AD-11 Event detail. tab: which tab opens; created: shows "Event created." once. */
export function eventHref(eventId: string, opts: { tab?: 'certificates'; created?: boolean } = {}): Href {
  const q = [opts.tab ? `tab=${opts.tab}` : '', opts.created ? 'created=1' : ''].filter(Boolean).join('&');
  return `/admin/events/${encodeURIComponent(eventId)}${q ? `?${q}` : ''}` as Href;
}

/** AD-10 "Create event", with the organization chosen on AD-09 already picked. */
export function eventNewHref(orgId?: string): Href {
  return (orgId ? `/admin/events/new?org=${encodeURIComponent(orgId)}` : '/admin/events/new') as Href;
}
