import { Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import type { StudentRef, StudentSummary } from '@/api/types';
import { useSession } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { transition, useHover } from '@/components/hover';
import { useReducedMotion } from '@/components/motion';
import { Screen } from '@/components/screen';
import { SummaryCard } from '@/components/student-summary';
import { EmptyState, Panel, Pill, Skeleton, Txt } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { staffSubtitle } from '@/lib/staff';
import { colors, createStyles, layout, radius, shadow } from '@/theme/tokens';

/**
 * AD-05 Student Summary (System Administrator: everyone; Adviser: students in their organizations). Starts
 * empty; type a name or Student ID, pick a student, read their summary.
 */
export default function StudentSummaryScreen() {
  const { session } = useSession();
  const role = session?.role ?? 'FACULTY_ADVISER';
  const s = useScale();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const results = useLoad<StudentRef[]>(search ? `/api/admin/students?search=${encodeURIComponent(search)}` : null);
  const summary = useLoad<StudentSummary>(picked ? `/api/admin/students/${encodeURIComponent(picked)}/summary` : null);
  const found = search ? (results.data ?? []) : [];
  // one exact match opens at once
  const only = found.length === 1 ? found[0].studentId : null;
  const showing = picked ?? only;
  const card = useLoad<StudentSummary>(!picked && only ? `/api/admin/students/${encodeURIComponent(only)}/summary` : null);
  const current = picked ? summary : card;

  return (
    <Screen title="Student Summary" subtitle={staffSubtitle('summary', role)}>
      {role === 'FACULTY_ADVISER' && <Pill label="View only" tone="plain" />}
      <View style={[styles.search, { minHeight: s(52), paddingHorizontal: s(18), gap: s(10) }]}>
        <Search color={colors.muted} size={s(18)} strokeWidth={layout.iconStroke} />
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            setPicked(null);
          }}
          placeholder="Search name or Student ID"
          placeholderTextColor={colors.faint}
          accessibilityLabel="Search name or Student ID"
          autoCapitalize="none"
          style={[styles.input, { fontSize: Math.max(layout.inputFontSize, s(15)) }]}
        />
        {!!text && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => { setText(''); setPicked(null); }}>
            <X color={colors.muted} size={s(16)} strokeWidth={layout.iconStroke} />
          </Pressable>
        )}
      </View>

      {!search ? (
        <Panel>
          <EmptyState text="Search by name or Student ID to see a student's summary." />
        </Panel>
      ) : results.loading && !results.data ? (
        <Skeleton height={120} />
      ) : found.length === 0 ? (
        <Panel>
          <EmptyState text="No student found for that search." />
        </Panel>
      ) : (
        <>
          {found.length > 1 && (
            <Panel title={`${found.length} students found`}>
              <View style={{ gap: s(6) }}>
                {found.map((r) => (
                  <ResultRow key={r.studentId} r={r} selected={r.studentId === showing} onPress={() => setPicked(r.studentId)} />
                ))}
              </View>
            </Panel>
          )}
          {showing && (
            <Panel>
              {current.loading && !current.data ? <Skeleton height={220} /> : current.data ? <SummaryCard summary={current.data} /> : null}
            </Panel>
          )}
        </>
      )}
    </Screen>
  );
}

function ResultRow({ r, selected, onPress }: { r: StudentRef; selected: boolean; onPress: () => void }) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole="button"
      aria-current={selected ? 'true' : undefined}
      accessibilityLabel={`${r.fullName}, ${r.studentId}`}
      onPress={onPress}
      {...hoverProps}
      style={[styles.result, { padding: s(10), gap: s(12), borderRadius: s(radius.item) }, transition(reduced), selected ? styles.on : hovered && styles.hover]}>
      <Avatar name={r.fullName} enabled={false} size={s(36)} />
      <View style={{ flex: 1 }}>
        <Txt v="label">{r.fullName}</Txt>
        <Txt v="small" style={{ fontSize: s(13) }}>{r.studentId}</Txt>
      </View>
    </Pressable>
  );
}

const styles = createStyles({
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, boxShadow: shadow.sm },
  input: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
  result: { flexDirection: 'row', alignItems: 'center', cursor: 'pointer', minHeight: 48 },
  on: { backgroundColor: colors.primaryPill },
  hover: { backgroundColor: colors.primarySoft },
});
