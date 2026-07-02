import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '../../lib/utils';

export const PageHeader = ({ title, description, action, actions, breadcrumb, showBack }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = ['/home', '/dashboard', '/'].includes(location.pathname);
  const isNotHome = !isHome;
  const shouldShowBack = showBack !== undefined ? showBack : isNotHome;
  const breadcrumbText = breadcrumb || (typeof title === 'string' ? title : 'Page');
  const renderActions = action || actions;

  const handleBackToDashboard = (e) => {
    e.preventDefault();
    navigate('/dashboard');
  };

  return (
    <header className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6 shrink-0">
      <div className="flex flex-col gap-4 flex-1 min-w-0">
        {shouldShowBack && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-card/60 border border-border/40 backdrop-blur-sm shadow-soft">
            <button
              onClick={handleBackToDashboard}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-background hover:bg-primary/10 text-foreground hover:text-primary border border-border/50 transition-all duration-200 text-sm font-semibold shadow-sm group w-fit"
              title="Return to main dashboard"
            >
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 text-primary shrink-0" />
              <span>Dashboard</span>
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <button onClick={handleBackToDashboard} className="hover:text-primary transition-colors font-semibold">
                Dashboard
              </button>
              <span className="text-border/80">/</span>
              <span className="text-foreground font-semibold truncate">{breadcrumbText}</span>
            </nav>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <h1 className={cn(
            'text-2xl md:text-3xl font-bold leading-tight tracking-tight',
            isHome && 'gradient-text'
          )}>
            {title}
          </h1>
          {description && (
            <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-2xl">
              {description}
            </p>
          )}
        </div>
      </div>

      {renderActions && (
        <div className="shrink-0 flex items-center gap-3 lg:pb-0.5">
          {renderActions}
        </div>
      )}
    </header>
  );
};

export default PageHeader;
