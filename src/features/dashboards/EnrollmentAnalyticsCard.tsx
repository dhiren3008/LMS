import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from 'cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { MonthlyAnalyticsPoint } from '@/features/dashboards/adminDashboardApi';

type ChartMetricMode = 'enrollments' | 'revenue';

interface EnrollmentAnalyticsCardProps {
  year: number;
  data: MonthlyAnalyticsPoint[];
  isLoading: boolean;
}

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

function ChartTooltip({ active, label, mode, payload }: CustomTooltipProps) {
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

function getPeakSummary(data: MonthlyAnalyticsPoint[], mode: ChartMetricMode): string {
  if (data.length === 0) return 'No data available';

  const peak = data.reduce((best, current) => {
    const bestVal = mode === 'revenue' ? best.revenue : best.totalEnrollments;
    const curVal = mode === 'revenue' ? current.revenue : current.totalEnrollments;
    return curVal > bestVal ? current : best;
  });

  if (mode === 'revenue') {
    return peak.revenue > 0
      ? `${peak.month} peak: $${peak.revenue.toLocaleString('en-US')}`
      : 'No revenue recorded';
  }

  return peak.totalEnrollments > 0
    ? `${peak.month} peak: ${peak.totalEnrollments} enrollments`
    : 'No enrollments recorded';
}

/** Monthly 12-bar analytics chart supporting Enrollments vs Revenue toggle. */
export function EnrollmentAnalyticsCard({
  year,
  data,
  isLoading,
}: EnrollmentAnalyticsCardProps) {
  const [mode, setMode] = useState<ChartMetricMode>('enrollments');
  const peakText = getPeakSummary(data, mode);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">
            {mode === 'enrollments'
              ? 'Monthly enrollment analytics'
              : 'Monthly revenue analytics'}
          </CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {mode === 'enrollments'
              ? `New enrollments and course completions across ${year}`
              : `Recorded course payment totals across ${year}`}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Analytics metric"
          className="inline-flex w-fit rounded-lg border border-border bg-muted/50 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'enrollments'}
            onClick={() => setMode('enrollments')}
            className={cn(
              'rounded-md px-3 py-1 text-xs font-medium transition-colors',
              mode === 'enrollments'
                ? 'bg-secondary text-primary shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Enrollments
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'revenue'}
            onClick={() => setMode('revenue')}
            className={cn(
              'rounded-md px-3 py-1 text-xs font-medium transition-colors',
              mode === 'revenue'
                ? 'bg-secondary text-primary shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Revenue
          </button>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  tickFormatter={(val: number) =>
                    mode === 'revenue' ? `$${val}` : String(val)
                  }
                />
                <Tooltip
                  cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
                  content={<ChartTooltip mode={mode} />}
                />
                {mode === 'enrollments' ? (
                  <>
                    <Bar
                      dataKey="totalEnrollments"
                      name="Total enrollments"
                      fill="var(--primary)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="completions"
                      name="Course completions"
                      fill="var(--chart-2)"
                      radius={[4, 4, 0, 0]}
                    />
                  </>
                ) : (
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            {mode === 'enrollments' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  Total enrollments
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" />
                  Course completions
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-chart-4" />
                Monthly revenue
              </span>
            )}
          </div>

          <span className="font-medium text-foreground">{peakText}</span>
        </div>
      </CardContent>
    </Card>
  );
}
