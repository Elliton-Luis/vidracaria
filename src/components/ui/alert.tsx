import { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const alertVariants = cva(
  'flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm font-medium',
  {
    variants: {
      variant: {
        danger: 'border-red-300 bg-red-50 text-red-800',
        warning: 'border-amber-300 bg-amber-50 text-amber-900',
        success: 'border-green-300 bg-green-50 text-green-900',
        info: 'border-blue-300 bg-blue-50 text-blue-900',
      },
    },
    defaultVariants: {
      variant: 'info',
    },
  },
);

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return <div className={cn(alertVariants({ variant }), className)} {...props} />;
}
