"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowDownIcon, ArrowUpIcon, PackageIcon } from "lucide-react"

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
}

type InventoryProps = {
  inventory: {
    inbound: number
    outbound: number
    total: number
  }
}

function StatCard({ title, value, icon }: StatCardProps) {
  return (
    <Card className="py-4">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="text-primary">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold tracking-tight transition-all duration-300 ease-out">
          {value}
        </div>
      </CardContent>
    </Card>
  )
}

export function StatsCards({ inventory }: InventoryProps) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatCard
        title="Inbound Count"
        value={inventory.inbound.toLocaleString()}
        icon={<ArrowDownIcon className="h-5 w-5" />}
      />
      <StatCard
        title="Outbound Count"
        value={inventory.outbound.toLocaleString()}
        icon={<ArrowUpIcon className="h-5 w-5" />}
      />
      <StatCard
        title="Current Inventory"
        value={inventory.total.toLocaleString()}
        icon={<PackageIcon className="h-5 w-5" />}
      />
    </div>
  )
}
