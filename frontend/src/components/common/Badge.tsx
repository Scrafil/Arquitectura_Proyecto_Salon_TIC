import { HTMLAttributes } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'active' | 'available' | 'unavailable' | 'overdue' | 'returned';
  children: React.ReactNode;
}

export const Badge = ({ variant = 'active', className, children, ...rest }: BadgeProps) => {
  const cls = ['badge', `badge-${variant}`, className].filter(Boolean).join(' ');
  return (
    <span
      className={cls}
      {...rest}
    >
      {children}
    </span>
  );
};
