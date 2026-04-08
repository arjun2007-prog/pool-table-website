// components/ui/badge.tsx
import { type VariantProps, cva } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-zinc-800 text-zinc-200",
        pending: "bg-zinc-800 text-zinc-400",
        active: "bg-zinc-100 text-zinc-900",
        completed: "bg-zinc-800 text-zinc-500",
        league: "bg-zinc-800 text-zinc-300",
        semi: "bg-zinc-700 text-zinc-200",
        final: "bg-white text-zinc-900",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
