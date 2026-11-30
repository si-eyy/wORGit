import { SUPPORT_CONTACT } from '@/config';
import { imageProblem, MAX_IMAGE_BYTES, uploadName } from '@/lib/images';

declare const __dirname: string;

describe('AD-03 picture rules (spec section 1)', () => {
  it('accepts JPEG, PNG and WebP up to 2 MB', () => {
    expect(imageProblem(MAX_IMAGE_BYTES, 'image/png')).toBeNull();
    expect(imageProblem(10, 'image/jpeg')).toBeNull();
    expect(imageProblem(10, 'image/webp')).toBeNull();
    expect(imageProblem(10, 'IMAGE/PNG')).toBeNull();
  });
  it('refuses larger files and other types with the backend messages', () => {
    expect(imageProblem(MAX_IMAGE_BYTES + 1, 'image/png')).toBe('Image must be 2 MB or smaller.');
    expect(imageProblem(10, 'image/gif')).toBe('Use a JPEG, PNG or WebP image.');
    expect(imageProblem(10, 'image/heic')).toBe('Use a JPEG, PNG or WebP image.');
  });
  it('leaves unknown size or type to the backend', () => {
    expect(imageProblem(undefined, undefined)).toBeNull();
    expect(imageProblem(null, null)).toBeNull();
  });
  it('names the upload after the slot and type', () => {
    expect(uploadName('logo', 'image/png')).toBe('logo.png');
    expect(uploadName('cover', 'image/webp')).toBe('cover.webp');
    expect(uploadName('cover', null)).toBe('cover.jpg');
  });
});

describe('PUB-04 contact (your answer of 30 Nov)', () => {
  it('no longer shows the spec placeholder', () => {
    expect(SUPPORT_CONTACT).toBe("the wORGit System Administrator's office");
    expect(SUPPORT_CONTACT).not.toContain('[');
  });
});

describe('p46 empty states, word for word (spec section 8)', () => {
  // Node's fs and path (Jest runs in Node); typed here because the app has no Node type definitions
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('fs') as { readFileSync: (file: string, encoding: 'utf8') => string };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('path') as { join: (...parts: string[]) => string };
  const read = (file: string) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const cases: [string, string, string[]][] = [
    ['Organizations: no results', 'app/(student)/organizations.tsx', ['No organizations match your search.', 'Clear filters']],
    ['My organizations: empty', 'app/(student)/organizations.tsx', ['You haven’t joined any yet.', 'Browse organizations']],
    ['Peers: no matches', 'app/(student)/peers.tsx', ['Add interests or join an organization.']],
    ['Chat: empty room', 'components/chat-room.tsx', ['No messages yet. Say hello.']],
    ['Report: no events', 'app/(student)/report.tsx', ['No events yet. Participation shows as a dash.']],
    ['Members: empty', 'app/admin/organizations/[orgId]/members.tsx', ['This organization has no members yet.']],
    ['Applications: none', 'app/admin/applications.tsx', ['No pending applications.']],
    ['Payments: none', 'app/admin/payments.tsx', ['No payment records yet.']],
    ['Events: none', 'app/admin/events.tsx', ['No events yet. Create your first event.']],
    ['Student summary: not found', 'app/admin/student-summary.tsx', ['No student found for that search.']],
    ['Statistics: error', 'app/admin/dashboard.tsx', ['Statistics are unavailable. Try again.']],
    ['Moderation: empty', 'app/admin/chat-moderation.tsx', ['No messages in this room.']],
  ];
  it.each(cases)('%s', (_name, file, texts) => {
    const source = read(file);
    for (const text of texts) expect(source).toContain(text);
  });
});
