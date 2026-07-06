'use client';

// The countdown circle at the heart of the focus screen. A quiet track ring
// with a coloured arc that empties as the block runs down. Focus blocks glow
// sky blue, breaks glow green, so a glance tells you which mode you are in.

export default function TimerRing({
  fraction,
  timeLabel,
  phase,
  centerLabel,
}: {
  fraction: number; // 1 at the start, 0 at the end
  timeLabel: string;
  phase: 'focus' | 'break';
  centerLabel?: string;
}) {
  const size = 300;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, fraction));
  const offset = c * (1 - clamped);
  const color = phase === 'break' ? 'var(--rest)' : 'var(--focus)';

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Soft glow behind the ring, breathing slowly. */}
      <div
        className="animate-breathe absolute inset-6 rounded-full blur-2xl"
        style={{ backgroundColor: color, opacity: 0.18 }}
      />
      <svg
        width={size}
        height={size}
        className="relative -rotate-90"
        role="img"
        aria-label={`${timeLabel} remaining`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--timerbg)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.3s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular text-[64px] font-light leading-none text-ink sm:text-[72px]">
          {timeLabel}
        </span>
        {centerLabel && (
          <span className="mt-3 max-w-[220px] truncate text-center text-sm text-muted">
            {centerLabel}
          </span>
        )}
      </div>
    </div>
  );
}
