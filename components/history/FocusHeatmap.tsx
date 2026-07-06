'use client';

import { useState } from 'react';
import { formatDate, formatMinutes } from '@/lib/format';
import type { HeatCell } from '@/lib/stats';

// The GitHub style contribution grid, one square per day, shaded by how much
// deep work landed that day. Hovering a square shows the date and the numbers
// behind the colour.
const LEVEL_CLASS: Record<HeatCell['level'], string> = {
  0: 'bg-timerbg',
  1: 'bg-focus/25',
  2: 'bg-focus/50',
  3: 'bg-focus/75',
  4: 'bg-focus',
};

export default function FocusHeatmap({ columns }: { columns: HeatCell[][] }) {
  const [hover, setHover] = useState<HeatCell | null>(null);

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="flex gap-1">
          {columns.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((cell) => (
                <div
                  key={cell.date}
                  onMouseEnter={() => setHover(cell)}
                  onMouseLeave={() => setHover(null)}
                  className={`h-3 w-3 rounded-sm ${LEVEL_CLASS[cell.level]} transition`}
                  title={`${formatDate(cell.date)} · ${formatMinutes(cell.focusMinutes)}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span className="h-4">
          {hover
            ? `${formatDate(hover.date)} — ${formatMinutes(hover.focusMinutes)} across ${hover.sessionCount} session${hover.sessionCount === 1 ? '' : 's'}`
            : 'Each square is a day. Darker means deeper.'}
        </span>
        <span className="flex items-center gap-1">
          Less
          {([0, 1, 2, 3, 4] as HeatCell['level'][]).map((l) => (
            <span key={l} className={`h-3 w-3 rounded-sm ${LEVEL_CLASS[l]}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
