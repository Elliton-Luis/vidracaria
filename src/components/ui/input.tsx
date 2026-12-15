import { InputHTMLAttributes, LabelHTMLAttributes, SelectHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-xs font-semibold uppercase tracking-wide text-neutral-600', className)}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-11 md:h-10 w-full rounded-xl border-2 border-neutral-200 bg-white px-3.5 py-2 text-base md:text-sm font-medium text-neutral-950 placeholder:font-normal placeholder:text-neutral-400 transition-colors hover:border-neutral-300 focus-visible:outline-none focus-visible:border-neutral-950 focus-visible:ring-4 focus-visible:ring-neutral-950/8 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500',
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'flex h-11 md:h-10 w-full rounded-xl border-2 border-neutral-200 bg-white px-3.5 py-2 text-base md:text-sm font-medium text-neutral-950 transition-colors hover:border-neutral-300 focus-visible:outline-none focus-visible:border-neutral-950 focus-visible:ring-4 focus-visible:ring-neutral-950/8 disabled:cursor-not-allowed disabled:bg-neutral-100',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
