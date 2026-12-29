import { Button } from "@/components/ui/button";
import type { ReportSummaryMetrics } from "./reportsApi";

interface ReportSummaryCardsProps {
    summary: ReportSummaryMetrics | null;
    isLoading: boolean;
}

interface SummaryCardConfig {
    key: string;
    title: string;
    description: string;
    metric: string;
}

const STATIC_CSV_TOOLTIP = 'Static preview - CSV export coming soon';

/** Three top-level report summary cards with static Export CSV placeholders. */

export function ReportSummaryCards({ summary, isLoading }: ReportSummaryCardsProps) {
    const completionMetric = summary
    ? summary.avgQuizScorePercent !== null
      ? `${summary.avgCompletionPercent}% avg · ${summary.avgQuizScorePercent}% quiz`
      : `${summary.avgCompletionPercent}% avg`
    : '0% avg';

    const cards: SummaryCardConfig[] = [
        {
        key: 'revenue',
        title: 'Revenue & Course Sales',
        description: 'Monthly gross revenue, refunds, and paid vs free enrollments.',
        metric: summary ? `$${summary.totalRevenue.toLocaleString('en-US')}` : '$0',
        },
        {
        key: 'completion',
        title: 'Completion & Quiz Scores',
        description: 'Pass rates, average quiz attempts, and course drop-off points.',
        metric: completionMetric,
        },
        {
        key: 'instructors',
        title: 'Instructor Performance',
        description: 'Grading turnaround time, student ratings, and active cohorts.',
        metric: summary ? `${summary.activeInstructorsCount} faculty` : '0 faculty',
        },
    ];
    
    return (
        <section
            aria-label="Report summaries"
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
            {cards.map((card) => (
                <div key={card.key} className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 text-card-foreground">
                    <div className="space-y-1.5">
                        <h2 className="text-base font-semibold text-foreground">{card.title}</h2>
                        <p className="text-sm leading-relaxed text-muted-foreground">{card.description}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-3.5">
                        {isLoading ? (
                            <div className="h-5 w-24 animate-pulse rounded bg-muted"/>
                        ):(
                            <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                {card.metric}
                            </span>
                        )}
                        <span title={STATIC_CSV_TOOLTIP}>
                            <Button type="button" variant="outline" size="sm" disabled>
                                Export CSV
                            </Button>
                        </span>
                    </div>
                </div>
            ))}
        </section>
    );
}

