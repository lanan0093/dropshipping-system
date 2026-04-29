import * as React from "react"
import { cn } from "@/lib/utils"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { dataLabel?: string }
>(({ className, dataLabel, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "bg-white border border-[#E7E5E4] rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.05)] transition-all duration-200 hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:border-[#A8A29E]",
      dataLabel && "relative pt-6",
      className
    )}
    {...props}
  >
    {dataLabel && (
      <span className="absolute top-0 left-0 bg-[#FF6B35] text-white font-mono text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-tl-lg rounded-br-lg">
        {dataLabel}
      </span>
    )}
    {props.children}
  </div>
))
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "font-mono text-lg font-semibold uppercase tracking-wide text-[#1C1917]",
      className
    )}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-[#78716C] font-sans", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

// 统计卡片 - 工业风特殊样式
const StatCard = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    icon: React.ReactNode
    value: string
    label: string
    trend?: string
    trendUp?: boolean
  }
>(({ className, icon, value, label, trend, trendUp, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "bg-white border border-[#E7E5E4] rounded-lg p-6 relative overflow-hidden transition-all duration-200 hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:-translate-y-0.5",
      className
    )}
    {...props}
  >
    {/* 左侧橙色指示条 */}
    <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#FF6B35]" />

    <div className="flex items-start justify-between">
      <div className="w-12 h-12 bg-[#0D1117] rounded-lg flex items-center justify-center text-[#FF6B35]">
        {icon}
      </div>
      {trend && (
        <span className={cn(
          "font-mono text-xs font-semibold",
          trendUp ? "text-[#22C55E]" : "text-[#EF4444]"
        )}>
          {trend}
        </span>
      )}
    </div>

    <div className="mt-4">
      <div className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
        {value}
      </div>
      <div className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
        {label}
      </div>
    </div>
  </div>
))
StatCard.displayName = "StatCard"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, StatCard }
