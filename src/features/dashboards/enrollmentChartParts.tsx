import type { ChartMetricMode } from '@/features/dashboards/adminDashboardApi';

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  mode: ChartMetricMode;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
}

/** Custom theme-matched tooltip for the Admin Dashboard monthly analytics bar chart. */
export function EnrollmentChartTooltip({
  active,
  label,
  mode,
  payload,
}: CustomTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-semibold text-foreground">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => {
          const rawValue = entry.value ?? 0;
          const formatted =
            mode === 'revenue'
              ? `$${rawValue.toLocaleString('en-US')}`
              : rawValue.toLocaleString('en-US');

          return (
            <div key={entry.name} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-medium text-foreground">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
