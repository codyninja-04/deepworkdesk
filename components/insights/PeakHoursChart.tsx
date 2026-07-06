'use client';

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { formatMinutes } from '@/lib/format';

// A simple bar per hour of the day, tallest where the most deep work has landed.
// It is the quick visual answer to "when do I actually work", sitting above
// Claude's read of the same data.
export default function PeakHoursChart({ hours }: { hours: number[] }) {
  const data = hours.map((minutes, hour) => ({
    hour,
    label: formatHour(hour),
    minutes,
  }));
  const max = Math.max(...hours, 1);

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <XAxis
            dataKey="hour"
            tickFormatter={(h) => (h % 6 === 0 ? formatHour(h) : '')}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
            axisLine={{ stroke: 'var(--border)' }}
            tickLine={false}
            interval={0}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.04)' }}
            contentStyle={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              color: 'var(--ink)',
              fontSize: 12,
            }}
            formatter={(value: number) => [formatMinutes(value), 'Deep work']}
            labelFormatter={(h: number) => formatHour(h)}
          />
          <Bar dataKey="minutes" radius={[3, 3, 0, 0]}>
            {data.map((d) => (
              <Cell
                key={d.hour}
                fill="var(--focus)"
                fillOpacity={0.3 + 0.7 * (d.minutes / max)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function formatHour(h: number): string {
  if (h === 0) return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}
