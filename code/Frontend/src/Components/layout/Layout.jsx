import React from 'react';
import { cn } from '../../lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/Card';

/**
 * Spacing scale (8px grid):
 * - Page sections: gap-8 (32px)
 * - Section content: gap-6 (24px)
 * - Card grid: gap-xl (32px cols / 40px rows on desktop)
 * - Card padding: p-6 (24px)
 * - Form fields: gap-5 (20px)
 */

export const PageContainer = ({ children, className }) => (
  <div className={cn(
    'w-full max-w-[1600px] mx-auto flex flex-col',
    'px-6 lg:px-8 py-8',
    'gap-12',
    className
  )}>
    {children}
  </div>
);

export const Section = ({ children, className, title, description }) => (
  <section className={cn('flex flex-col gap-6 w-full', className)}>
    {(title || description) && (
      <div className="flex flex-col gap-1.5">
        {title && <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>}
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
    )}
    {children}
  </section>
);

export const PageToolbar = ({ children, className }) => (
  <div className={cn(
    'flex flex-col sm:flex-row sm:items-center justify-between gap-4',
    'p-4 rounded-xl border border-border/50 bg-card shadow-soft',
    className
  )}>
    {children}
  </div>
);

export const FormLayout = ({ children, className }) => (
  <div className={cn('w-full max-w-2xl mx-auto flex flex-col gap-6', className)}>
    {children}
  </div>
);

export const CardGrid = ({ children, className, cols = 4, gap = 'lg' }) => {
  const colClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    12: 'grid-cols-1 lg:grid-cols-12',
  };

  const gapClasses = {
    sm: 'grid-gap-sm',
    md: 'grid-gap-md',
    lg: 'grid-gap-lg',
    xl: 'grid-gap-xl',
  };

  return (
    <div className={cn(
      'grid w-full items-stretch [&>*]:min-w-0',
      gapClasses[gap] || gapClasses.lg,
      colClasses[cols] || colClasses[4],
      className
    )}>
      {children}
    </div>
  );
};

export const DashboardCard = ({ title, value, icon: Icon, trend, color, bg, className }) => (
  <Card className={cn('stat-card group h-full', className)}>
    <CardHeader className="flex flex-row items-center justify-between space-y-0">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      {Icon && (
        <div className={cn('p-2.5 rounded-xl ring-1 ring-black/5 dark:ring-white/10 transition-transform duration-300 group-hover:scale-105', bg)}>
          <Icon className={cn('h-5 w-5', color)} />
        </div>
      )}
    </CardHeader>
    <CardContent className="flex flex-col gap-2">
      <div className="text-3xl font-bold tracking-tight leading-none">{value}</div>
      {trend && (
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary/60 shrink-0" />
          {trend}
        </p>
      )}
    </CardContent>
  </Card>
);

export const ChartCard = ({ title, description, children, className }) => (
  <Card className={cn('card-interactive overflow-hidden h-full flex flex-col', className)}>
    <CardHeader className="border-b border-border/30 bg-muted/20 shrink-0">
      <CardTitle>{title}</CardTitle>
      {description && <CardDescription>{description}</CardDescription>}
    </CardHeader>
    <CardContent className="flex-1">{children}</CardContent>
  </Card>
);

export const ContentCard = ({ title, description, action, children, className, contentClassName }) => (
  <Card className={cn('card-interactive overflow-hidden h-full flex flex-col', className)}>
    {(title || description || action) && (
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border/30 bg-muted/10 shrink-0">
        <div className="flex flex-col gap-1.5 min-w-0">
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action && <div className="shrink-0 ml-4">{action}</div>}
      </CardHeader>
    )}
    <CardContent className={cn('flex-1', contentClassName)}>{children}</CardContent>
  </Card>
);

export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div className={cn(
    'flex flex-col items-center justify-center text-center gap-4 p-12',
    'rounded-xl border border-dashed border-border/60 bg-card/50',
    className
  )}>
    {Icon && <Icon className="h-12 w-12 text-muted-foreground/40" />}
    <div className="flex flex-col gap-1.5">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {description && <p className="text-sm text-muted-foreground max-w-sm">{description}</p>}
    </div>
    {action}
  </div>
);
