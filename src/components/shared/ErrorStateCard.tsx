import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface ErrorStateCardProps {
  title?: string;
  message: string;
  onRetry: () => void;
  backLabel?: string;
  onBack?: () => void;
}

/** Reusable error banner card with optional Back navigation and Retry button. */
export function ErrorStateCard({
  title = 'Unable to Load Data',
  message,
  onRetry,
  backLabel,
  onBack,
}: ErrorStateCardProps) {
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">{title}</CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      <CardFooter className="gap-2">
        {onBack && backLabel && (
          <Button type="button" variant="outline" onClick={onBack} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onRetry} className="gap-1.5">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </CardFooter>
    </Card>
  );
}
