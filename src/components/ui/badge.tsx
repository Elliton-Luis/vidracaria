import { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'border-neutral-300 bg-neutral-100 text-neutral-900',
        success: 'border-green-700/30 bg-green-50 text-green-800',
        warning: 'border-amber-700/30 bg-amber-50 text-amber-800',
        danger: 'border-red-700/30 bg-red-50 text-red-700',
        info: 'border-blue-700/30 bg-blue-50 text-blue-800',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
