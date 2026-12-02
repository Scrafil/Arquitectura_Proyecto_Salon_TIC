import * as React from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  );
}

export function SkeletonText({ className, ...props }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)} {...props}>
      <div className="h-4 w-1/3 rounded-md bg-muted animate-pulse" />
      <div className="h-4 w-2/3 rounded-md bg-muted animate-pulse" />
    </div>
  );
}
