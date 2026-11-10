import type { ListMember } from '../types/models';
import { initials } from '../lib/format';

const COLOURS = [
  'bg-brand-500 text-white',
  'bg-sun-400 text-ink',
  'bg-sky-500 text-white',
  'bg-rose-400 text-white',
  'bg-violet-500 text-white',
];

export function MemberAvatars({ members, max = 4 }: { members: ListMember[]; max?: number }) {
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;
  return (
    <div
      className="flex -space-x-2"
      aria-label={`Members: ${members.map((m) => m.displayName).join(', ')}`}
      role="img"
    >
      {shown.map((m, i) => (
        <span
          key={m.userId}
          title={m.displayName}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold ring-2 ring-surface ${COLOURS[i % COLOURS.length]}`}
        >
          {initials(m.displayName)}
        </span>
      ))}
      {extra > 0 ? (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-[11px] font-bold text-muted ring-2 ring-surface">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}
