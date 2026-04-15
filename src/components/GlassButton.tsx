'use client';

import { ButtonHTMLAttributes, ReactNode, isValidElement } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'outline' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  isLoading?: boolean;
  icon?: ReactNode | LucideIcon;
}

export function GlassButton({
  variant = 'primary',
  size = 'md',
  children,
  isLoading = false,
  icon,
  className,
  disabled,
  ...props
}: GlassButtonProps) {
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const variantClasses = {
    primary: 'btn-primary',
    glass: 'btn-glass',
    outline: 'btn-outline',
    danger: 'btn-danger',
    success: 'btn-success',
  };

  const sizeStyles = {
    sm: { padding: '0.55rem 0.9rem', fontSize: '0.875rem' },
    md: { padding: '0.7rem 1.15rem', fontSize: '0.95rem' },
    lg: { padding: '0.9rem 1.35rem', fontSize: '1rem' },
  } as const;

  return (
    <button
      className={cn(
        'btn rounded-full font-semibold transition-all duration-300 flex items-center gap-2 justify-center',
        variantClasses[variant],
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      style={sizeStyles[size]}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : !isLoading && icon ? (
        isValidElement(icon) ? (
          icon
        ) : (
          (() => {
            const Icon = icon as LucideIcon;
            return <Icon className="w-4 h-4" />;
          })()
        )
      ) : null}
      {children}
    </button>
  );
}
