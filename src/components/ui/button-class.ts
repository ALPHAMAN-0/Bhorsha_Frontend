import { cn } from '@/lib/cn';

export type Variant = 'primary' | 'secondary' | 'soft' | 'danger' | 'ghost';
export type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  secondary: 'border-[1.5px] border-edge bg-white text-ink hover:bg-subtle',
  soft: 'bg-brand-pale text-brand-dark hover:bg-brand-tint',
  danger: 'bg-danger-solid text-white hover:bg-danger',
  ghost: 'text-brand hover:bg-brand-pale',
};

/** 44 and 56 px are the sizes of the design. The small one, as high as a filter chip, is for tight rows. */
const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-4.5 text-sm',
  lg: 'h-14 px-6 text-base',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-45',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}
