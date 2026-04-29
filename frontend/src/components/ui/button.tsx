import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap font-mono text-sm font-semibold uppercase tracking-wider ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-br from-[#FF6B35] to-[#E55A2B] text-white shadow-[0_2px_8px_rgba(255,107,53,0.3)] hover:shadow-[0_4px_12px_rgba(255,107,53,0.4)] hover:-translate-y-0.5 relative overflow-hidden",
        secondary:
          "bg-[#0D1117] text-[#FAFAF9] border border-[#57534E] hover:border-[#FF6B35] hover:shadow-[0_0_20px_rgba(255,107,53,0.15)]",
        ghost:
          "bg-transparent border-2 border-[#E7E5E4] text-[#1C1917] hover:border-[#FF6B35] hover:text-[#FF6B35]",
        danger:
          "bg-[#EF4444] text-white shadow-[0_2px_8px_rgba(239,68,68,0.3)] hover:shadow-[0_4px_12px_rgba(239,68,68,0.4)]",
        outline:
          "bg-transparent border-2 border-[#0D1117] text-[#0D1117] hover:bg-[#0D1117] hover:text-[#FAFAF9]",
      },
      size: {
        default: "h-11 px-6 py-2",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
