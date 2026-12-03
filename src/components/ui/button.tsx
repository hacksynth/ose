import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex min-w-0 cursor-pointer items-center justify-center gap-2 rounded-[6px] text-center text-sm font-medium leading-5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-ink text-on-primary hover:bg-[#2e2e2e]',
        secondary: 'border border-hairline bg-canvas-elevated text-ink hover:bg-hairline-soft',
        ghost: 'text-body hover:bg-hairline-soft hover:text-ink',
        destructive:
          'border border-error/25 bg-canvas-elevated text-error hover:border-error/40 hover:bg-error-soft',
        muted: 'cursor-not-allowed border border-hairline bg-hairline-soft text-mute',
        pill: 'rounded-full bg-ink text-on-primary text-base hover:bg-[#2e2e2e]',
        pillSecondary:
          'rounded-full border border-hairline bg-canvas-elevated text-ink text-base hover:bg-hairline-soft',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 text-[13px]',
        lg: 'h-11 px-5 text-base',
        icon: 'h-9 w-9 shrink-0 p-0',
        iconCircle: 'h-9 w-9 shrink-0 rounded-full p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
