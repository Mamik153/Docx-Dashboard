"use client"

import { useMemo } from "react"
import { Cell, Pie, PieChart } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import type { WorkspaceCounts } from "@/types"

interface WorkspaceChartCardProps {
  counts: WorkspaceCounts
  totalWords: number
}

const chartConfig = {
  owned: {
    label: "Owned by you",
    color: "oklch(0.511 0.262 276.966)",
  },
  shared: {
    label: "Shared with you",
    color: "oklch(0.696 0.17 162.48)",
  },
  imported: {
    label: "Imported files",
    color: "oklch(0.769 0.188 70.08)",
  },
} satisfies ChartConfig

export function WorkspaceChartCard({
  counts,
  totalWords,
}: WorkspaceChartCardProps) {
  const data = useMemo(() => {
    const items = [
      {
        name: "owned",
        label: "Owned by you",
        value: counts.owned,
        fill: "var(--color-owned)",
      },
      {
        name: "shared",
        label: "Shared with you",
        value: counts.shared,
        fill: "var(--color-shared)",
      },
      {
        name: "imported",
        label: "Imported files",
        value: counts.imported,
        fill: "var(--color-imported)",
      },
    ]
    return items.some((i) => i.value > 0)
      ? items
      : [{ name: "owned", label: "No docs yet", value: 1, fill: "var(--muted)" }]
  }, [counts])

  return (
    <Card className="animate-fade-up rounded-3xl shadow-xs" style={{ animationDelay: "200ms" }}>
      <CardHeader className="pb-2">
        <CardTitle className="font-heading text-base font-semibold">
          Workspace Overview
        </CardTitle>
        <CardDescription>
          Document ownership &amp; import mix
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative mx-auto h-40 w-full max-w-[240px]">
          <ChartContainer config={chartConfig} className="h-40 w-full">
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                startAngle={180}
                endAngle={0}
                innerRadius={56}
                outerRadius={78}
                paddingAngle={4}
                cornerRadius={6}
                cy="78%"
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center text-center">
            <span className="font-heading text-2xl font-bold leading-none">
              {counts.all}
            </span>
            <span className="mt-1 text-xs text-muted-foreground">
              {totalWords.toLocaleString()} total words
            </span>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full bg-[oklch(0.511_0.262_276.966)]" />
              Owned by you
            </span>
            <span className="font-medium tabular-nums">{counts.owned} docs</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full bg-[oklch(0.696_0.17_162.48)]" />
              Shared with you
            </span>
            <span className="font-medium tabular-nums">{counts.shared} docs</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full bg-[oklch(0.769_0.188_70.08)]" />
              Imported drafts
            </span>
            <span className="font-medium tabular-nums">
              {counts.imported} files
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
