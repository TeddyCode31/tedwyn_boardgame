import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

const buttonVariants = cva(
  // No dark mode exists in this app (`.dark` is never applied anywhere), so
  // there are deliberately no `dark:` utilities here.
  //
  // Every Button in the app currently sits on the "paper" surface
  // (--paper #F2E9D3), inside a PaperCard. These variants therefore set their
  // text colour explicitly against paper rather than inheriting it — the body
  // is `text-paper` on felt, so an inherited colour renders cream-on-cream.
  // For a button placed directly on the felt background, use the `btn-brass` /
  // `btn-brass-solid` utilities in globals.css instead of this component.
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // brass #C08A2E on #211708 → 7.4:1
        default:
          "bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-primary/40 disabled:text-primary-foreground/70",
        // #A3392B on white → 6.4:1
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 disabled:bg-destructive/40 disabled:text-white/80",
        // Transparent fill: inherits whichever surface it sits on, while the
        // explicit ink text + 35% ink border keep it legible and perceivable
        // on paper (12.9:1 text, 3.4:1 border). Previously this set
        // `bg-background` (= paper) with no text colour at all, which rendered
        // cream-on-cream on the felt body and borderless inside paper cards.
        outline:
          "border border-ink/35 bg-transparent text-ink shadow-xs hover:bg-ink/8 hover:text-ink disabled:border-ink/15 disabled:text-ink-faint",
        secondary:
          "border border-ink/15 bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:text-ink-faint disabled:border-ink/10",
        ghost:
          "text-ink hover:bg-ink/8 hover:text-ink disabled:text-ink-faint disabled:hover:bg-transparent",
        link: "text-primary underline-offset-4 hover:underline disabled:text-ink-faint",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
