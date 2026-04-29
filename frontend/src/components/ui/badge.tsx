import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full transition-colors",
  {
    variants: {
      variant: {
        // 待处理 - 警示橙
        pending: "bg-[#FF6B35]/10 text-[#FF6B35] border border-[#FF6B35]/20",
        // 处理中 - 仓储蓝
        processing: "bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/20",
        // 成功/已发货 - 物流绿
        success: "bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20",
        // 警告 - 警示红
        warning: "bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20",
        // 危险/错误
        danger: "bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/20",
        // 默认
        default: "bg-[#0D1117]/10 text-[#0D1117] border border-[#0D1117]/20",
        // 草稿
        draft: "bg-[#78716C]/10 text-[#78716C] border border-[#78716C]/20",
        // 已发布
        published: "bg-[#22C55E]/10 text-[#22C55E] border border-[#22C55E]/20",
        // 归档
        archived: "bg-[#A8A29E]/10 text-[#A8A29E] border border-[#A8A29E]/20",
        // 轮廓
        outline: "bg-transparent border border-[#FF6B35]/50 text-[#FF6B35]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span className={cn(
          "w-1.5 h-1.5 rounded-full",
          variant === "pending" && "bg-[#FF6B35] animate-pulse",
          variant === "success" && "bg-[#22C55E]",
          variant === "warning" && "bg-[#EF4444]",
          variant === "danger" && "bg-[#EF4444]",
          variant === "processing" && "bg-[#3B82F6]",
          !variant && "bg-[#0D1117]"
        )} />
      )}
      {children}
    </div>
  )
}

export { Badge, badgeVariants }
