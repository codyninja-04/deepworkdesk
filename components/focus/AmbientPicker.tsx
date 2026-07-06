'use client';

import { AMBIENT_SOUNDS } from '@/lib/constants';
import type { AmbientType } from '@/lib/types';

// The small sound switcher tucked in the corner of the focus screen. Changing
// the sound is instant, the controller crossfades under the hood.
export default function AmbientPicker({
  current,
  onChange,
}: {
  current: AmbientType;
  onChange: (kind: AmbientType) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {AMBIENT_SOUNDS.map((s) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onChange(s.key)}
          title={s.blurb}
          className={`rounded-full border px-3 py-1 text-xs transition ${
            current === s.key
              ? 'border-focus bg-focus/10 text-ink'
              : 'border-border text-muted hover:text-ink'
          }`}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
