import * as React from "react"
import { cn } from "@/lib/utils"

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <div className="w-full overflow-auto">
    <table
      ref={ref}
      className={cn(
        "w-full caption-bottom font-mono text-sm",
        className
      )}
      {...props}
    />
  </div>
))
Table.displayName = "Table"

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("bg-[#0D1117] text-[#FAFAF9]", className)}
    {...props}
  />
))
TableHeader.displayName = "TableHeader"

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("divide-y divide-[#E7E5E4]", className)}
    {...props}
  />
))
TableBody.displayName = "TableBody"

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      "border-t border-[#E7E5E4] bg-[#F5F5F4] font-mono font-semibold",
      className
    )}
    {...props}
  />
))
TableFooter.displayName = "TableFooter"

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement> & { status?: 'pending' | 'success' | 'error' | 'warning' }
>(({ className, status, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "transition-colors hover:bg-[#F5F5F4] data-[state=selected]:bg-[#F5F5F4]",
      // 状态指示条
      status === 'pending' && "border-l-2 border-l-[#FF6B35]",
      status === 'success' && "border-l-2 border-l-[#22C55E]",
      status === 'error' && "border-l-2 border-l-[#EF4444]",
      status === 'warning' && "border-l-2 border-l-[#3B82F6]",
      className
    )}
    {...props}
  />
))
TableRow.displayName = "TableRow"

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-12 px-4 text-left align-middle font-mono text-xs font-semibold uppercase tracking-wider text-[#FAFAF9]",
      "first:rounded-tl-lg last:rounded-tr-lg",
      "[&[align=center]]:text-center [&[align=right]]:text-right",
      className
    )}
    {...props}
  />
))
TableHead.displayName = "TableHead"

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "p-4 align-middle font-sans text-sm text-[#1C1917]",
      "[&[align=center]]:text-center [&[align=right]]:text-right",
      "first:pl-6 last:pr-6",
      className
    )}
    {...props}
  />
))
TableCell.displayName = "TableCell"

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn(
      "mt-4 font-mono text-xs text-[#78716C] uppercase tracking-wider",
      className
    )}
    {...props}
  />
))
TableCaption.displayName = "TableCaption"

// 数据表格 - 带斑马纹
const DataTable = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement> & { striped?: boolean }
>(({ className, striped, ...props }, ref) => (
  <div className="w-full overflow-hidden rounded-lg border border-[#E7E5E4]">
    <Table
      ref={ref}
      className={cn(
        striped && "[&_tbody_tr:nth-child(even)]:bg-[#FAFAF9]",
        className
      )}
      {...props}
    />
  </div>
))
DataTable.displayName = "DataTable"

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  DataTable,
}
