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
import {
  type ChartMetricMode,
  getMonthlyPeakSummary,
  type MonthlyAnalyticsPoint,
} from '@/features/dashboards/adminDashboardApi';
import { EnrollmentChartTooltip } from '@/features/dashboards/enrollmentChartParts';

interface EnrollmentAnalyticsCardProps {
  year: number;
  data: MonthlyAnalyticsPoint[];
  isLoading: boolean;
}

/** Monthly 12-bar analytics chart supporting Enrollments vs Revenue toggle. */
export function EnrollmentAnalyticsCard({
  year,
  data,
  isLoading,
}: EnrollmentAnalyticsCardProps) {
  const [mode, setMode] = useState<ChartMetricMode>('enrollments');
  const peakText = getMonthlyPeakSummary(data, mode);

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
                  content={<EnrollmentChartTooltip mode={mode} />}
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
