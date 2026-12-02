/**
 * Tarjeta de estadística moderna para el dashboard.
 */

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color?: 'blue' | 'green' | 'red' | 'amber';
}

export function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendValue,
  color = 'blue',
}: StatCardProps) {
  const colors: Record<string, { bg: string; text: string }> = {
    blue: { bg: 'var(--bg-active)', text: 'var(--color-active)' },
    green: { bg: 'var(--bg-available)', text: 'var(--color-available)' },
    red: { bg: 'var(--bg-unavailable)', text: 'var(--color-unavailable)' },
    amber: { bg: 'var(--bg-overdue)', text: 'var(--color-overdue)' },
  };

  const c = colors[color];
  const trendIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';

  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius)',
        padding: 'var(--space-5)',
        boxShadow: 'var(--shadow)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
      }}
    >
      <div
        style={{
          fontSize: 'var(--text-xs)',
          fontWeight: '600',
          color: 'var(--color-text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 'var(--text-xl)',
          fontWeight: '700',
          color: 'var(--color-text)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </div>
      {subtitle && (
        <div
          style={{
            fontSize: 'var(--text-xs)',
            color: 'var(--color-text-muted)',
          }}
        >
          {subtitle}
        </div>
      )}
      {trend && trendValue && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-1)',
            fontSize: 'var(--text-xs)',
            fontWeight: '500',
            color: c.text,
          }}
        >
          <span>{trendIcon}</span>
          <span>{trendValue}</span>
        </div>
      )}
      <div
        style={{
          height: '4px',
          background: c.bg,
          borderRadius: 'var(--radius-sm)',
          width: '32px',
        }}
      />
    </div>
  );
}
