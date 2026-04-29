import * as React from "react"
import { cn } from "@/lib/utils"

const NavigationMenu = React.forwardRef<
  HTMLElement,
  React.HTMLAttributes<HTMLElement>
>(({ className, children, ...props }, ref) => (
  <nav
    ref={ref}
    className={cn(
      "relative z-10 flex max-w-max flex-1 items-center justify-center",
      className
    )}
    {...props}
  >
    {children}
  </nav>
))
NavigationMenu.displayName = "NavigationMenu"

const NavigationMenuList = React.forwardRef<
  HTMLUListElement,
  React.HTMLAttributes<HTMLUListElement>
>(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    className={cn(
      "group flex flex-1 list-none items-center justify-center space-x-1",
      className
    )}
    {...props}
  />
))
NavigationMenuList.displayName = "NavigationMenuList"

const NavigationMenuItem = React.forwardRef<
  HTMLLIElement,
  React.HTMLAttributes<HTMLLIElement>
>(({ className, ...props }, ref) => (
  <li ref={ref} className={cn("relative", className)} {...props} />
))
NavigationMenuItem.displayName = "NavigationMenuItem"

// 侧边栏导航
const Sidebar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <aside
    ref={ref}
    className={cn(
      "fixed left-0 top-0 z-40 h-screen w-64 bg-[#0D1117] border-r border-[#21262D]",
      className
    )}
    {...props}
  />
))
Sidebar.displayName = "Sidebar"

// 侧边栏导航链接
interface SidebarLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  active?: boolean
  icon?: React.ReactNode
  as?: React.ElementType
  to?: string
}

const SidebarLink = React.forwardRef<HTMLAnchorElement, SidebarLinkProps>(
  ({ className, active, icon, children, as: Component = 'a', ...props }, ref) => {
    const Comp = Component as any
    return (
      <Comp
        ref={ref}
        className={cn(
          "flex items-center gap-3 px-4 py-3 font-mono text-sm uppercase tracking-wider transition-all duration-200",
          "border-l-2",
          active
            ? "border-l-[#FF6B35] bg-[#FF6B35]/10 text-[#FF6B35]"
            : "border-l-transparent text-[#A8A29E] hover:border-l-[#FF6B35]/50 hover:bg-[#21262D] hover:text-[#FAFAF9]",
          className
        )}
        {...props}
      >
        {icon && <span className="w-5 h-5">{icon}</span>}
        {children}
      </Comp>
    )
  }
)
SidebarLink.displayName = "SidebarLink"

// 顶部导航栏
const Topbar = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <header
    ref={ref}
    className={cn(
      "fixed top-0 right-0 left-64 z-30 h-16 bg-white border-b border-[#E7E5E4] flex items-center justify-between px-6",
      className
    )}
    {...props}
  />
))
Topbar.displayName = "Topbar"

// 面包屑导航
const Breadcrumb = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <nav
    ref={ref}
    className={cn(
      "flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#78716C]",
      className
    )}
    {...props}
  />
))
Breadcrumb.displayName = "Breadcrumb"

const BreadcrumbItem = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement> & { active?: boolean }
>(({ className, active, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      active ? "text-[#FF6B35] font-semibold" : "hover:text-[#1C1917]",
      className
    )}
    {...props}
  />
))
BreadcrumbItem.displayName = "BreadcrumbItem"

const BreadcrumbSeparator = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn("text-[#A8A29E]", className)}
    {...props}
  >
    /
  </span>
))
BreadcrumbSeparator.displayName = "BreadcrumbSeparator"

export {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  Sidebar,
  SidebarLink,
  Topbar,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbSeparator,
}
