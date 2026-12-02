"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ChevronDownIcon } from "@hugeicons/core-free-icons"

import { Badge } from "@/components/ui/badge"
import { SidebarGroup, SidebarGroupContent } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

interface CollapsibleSidebarSectionProps {
  id: string
  title: string
  icon?: ReactNode
  count: number
  countTitle?: string
  itemCount: number
  visibleThreshold?: number
  maxHeightClass?: string
  collapsed: boolean
  onToggleCollapse: () => void
  headerAction?: ReactNode
  hideWhenIconCollapsed?: boolean
  children: ReactNode
}

export function CollapsibleSidebarSection({
  id,
  title,
  icon,
  count,
  countTitle,
  itemCount,
  visibleThreshold = 4,
  maxHeightClass = "max-h-[11.5rem]",
  collapsed,
  onToggleCollapse,
  headerAction,
  hideWhenIconCollapsed = false,
  children,
}: CollapsibleSidebarSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [showAll, setShowAll] = useState(false)
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    canScrollUp: false,
    canScrollDown: false,
  })

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current
    if (!el || collapsed) {
      setScrollState({
        hasOverflow: false,
        canScrollUp: false,
        canScrollDown: false,
      })
      return
    }
    const overflow = el.scrollHeight - el.clientHeight > 4
    const up = el.scrollTop > 4
    const down = el.scrollHeight - el.scrollTop - el.clientHeight > 4
    setScrollState({
      hasOverflow: overflow,
      canScrollUp: up,
      canScrollDown: down,
    })
  }, [collapsed])

  useEffect(() => {
    const el = scrollRef.current
    if (!el || collapsed) return

    updateScrollState()
    const observer = new ResizeObserver(() => updateScrollState())
    observer.observe(el)
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild)
    }
    return () => observer.disconnect()
  }, [collapsed, itemCount, showAll, updateScrollState])

  const moreCount = Math.max(0, itemCount - visibleThreshold)

  return (
    <SidebarGroup
      className={cn(hideWhenIconCollapsed && "group-data-[collapsible=icon]:hidden")}
    >
      <div className="flex h-8 items-center justify-between gap-1 px-1.5 group-data-[collapsible=icon]:hidden">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-controls={`sidebar-section-${id}`}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1.5 py-1 text-start text-xs font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          <HugeiconsIcon
            icon={ChevronDownIcon}
            strokeWidth={2}
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
              collapsed && "-rotate-90 rtl:rotate-90"
            )}
          />
          {icon}
          <span className="truncate">{title}</span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <Badge
            variant="secondary"
            title={countTitle ?? `${count} items`}
            className="h-4.5 min-w-5 px-1.5 text-[11px] font-medium tabular-nums"
          >
            {count}
          </Badge>
          {headerAction}
        </div>
      </div>

      {!collapsed && (
        <SidebarGroupContent
          id={`sidebar-section-${id}`}
          className="animate-fade-in relative mt-0.5"
        >
          <div className="relative">
            {scrollState.canScrollUp && !showAll && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-gradient-to-b from-sidebar to-transparent"
              />
            )}

            <div
              ref={scrollRef}
              onScroll={updateScrollState}
              className={cn(
                "pe-0.5 group-data-[collapsible=icon]:max-h-none group-data-[collapsible=icon]:overflow-visible",
                !showAll && `${maxHeightClass} overflow-y-auto overscroll-contain`
              )}
            >
              {children}
            </div>

            {scrollState.canScrollDown && !showAll && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 bg-gradient-to-t from-sidebar via-sidebar/85 to-transparent"
              />
            )}
          </div>

          {(scrollState.hasOverflow || showAll) && (
            <div className="mt-1 flex items-center justify-between gap-2 px-2 text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">
              {showAll ? (
                <span>Showing all ({itemCount})</span>
              ) : scrollState.canScrollDown ? (
                <button
                  type="button"
                  onClick={() => {
                    scrollRef.current?.scrollBy({ top: 120, behavior: "smooth" })
                  }}
                  className="group/more inline-flex items-center gap-1 text-primary/90 hover:text-primary"
                >
                  <HugeiconsIcon
                    icon={ArrowDown01Icon}
                    strokeWidth={2}
                    className="size-3 transition-transform duration-150 group-hover/more:translate-y-0.5"
                  />
                  <span>
                    {moreCount > 0 ? `+${moreCount} more · Scroll` : "More below · Scroll"}
                  </span>
                </button>
              ) : (
                <span>End of list</span>
              )}

              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="font-medium text-foreground/75 underline-offset-2 hover:text-primary hover:underline"
              >
                {showAll ? "Collapse" : "Show all"}
              </button>
            </div>
          )}
        </SidebarGroupContent>
      )}
    </SidebarGroup>
  )
}
