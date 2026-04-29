import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  scanAnimation?: boolean
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, scanAnimation, ...props }, ref) => {
    return (
      <div className="relative">
        <input
          type={type}
          className={cn(
            "flex h-11 w-full rounded-md border-2 border-[#E7E5E4] bg-white px-4 py-2 font-mono text-sm text-[#1C1917] transition-all duration-200",
            "placeholder:text-[#A8A29E]",
            "focus:border-[#FF6B35] focus:outline-none focus:ring-4 focus:ring-[#FF6B35]/10",
            "disabled:cursor-not-allowed disabled:bg-[#F5F5F4] disabled:opacity-50",
            className
          )}
          ref={ref}
          {...props}
        />
        {scanAnimation && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[#FF6B35] animate-[scan_2s_infinite]" />
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

// 搜索输入框 - 带扫描效果
const SearchInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <div className="relative group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A8A29E] group-focus-within:text-[#FF6B35] transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.3-4.3"></path>
          </svg>
        </div>
        <input
          type="text"
          className={cn(
            "flex h-11 w-full rounded-lg border-2 border-[#E7E5E4] bg-white pl-11 pr-4 font-mono text-sm text-[#1C1917] transition-all duration-200",
            "placeholder:text-[#A8A29E]",
            "focus:border-[#FF6B35] focus:outline-none focus:ring-4 focus:ring-[#FF6B35]/10",
            className
          )}
          ref={ref}
          {...props}
        />
        {/* 扫描线效果 */}
        <div className="absolute left-11 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-[#FF6B35] opacity-0 group-focus-within:opacity-100 animate-[scan_2s_infinite]" />
      </div>
    )
  }
)
SearchInput.displayName = "SearchInput"

// URL 输入框 - 带链接图标
const UrlInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <div className="relative group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A8A29E] group-focus-within:text-[#FF6B35] transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
          </svg>
        </div>
        <input
          type="url"
          className={cn(
            "flex h-11 w-full rounded-lg border-2 border-[#E7E5E4] bg-white pl-11 pr-4 font-mono text-sm text-[#1C1917] transition-all duration-200",
            "placeholder:text-[#A8A29E]",
            "focus:border-[#FF6B35] focus:outline-none focus:ring-4 focus:ring-[#FF6B35]/10",
            className
          )}
          ref={ref}
          {...props}
        />
      </div>
    )
  }
)
UrlInput.displayName = "UrlInput"

// 数字输入框 - 用于价格
const NumberInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-[#78716C] text-sm">¥</span>
        <input
          type="number"
          className={cn(
            "flex h-11 w-full rounded-lg border-2 border-[#E7E5E4] bg-white pl-8 pr-4 font-mono text-sm text-[#1C1917] transition-all duration-200",
            "placeholder:text-[#A8A29E]",
            "focus:border-[#FF6B35] focus:outline-none focus:ring-4 focus:ring-[#FF6B35]/10",
            "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
            className
          )}
          ref={ref}
          {...props}
        />
      </div>
    )
  }
)
NumberInput.displayName = "NumberInput"

export { Input, SearchInput, UrlInput, NumberInput }
