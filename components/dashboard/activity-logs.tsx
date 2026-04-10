"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ActivityIcon } from "lucide-react"

export type ActivityLogEntry = {
  time: string
  eventType: string
  objectId: string
  id: string
  timestamp?: string
}

type ActivityLogsProps = {
  logs: ActivityLogEntry[]
}

function getEventBadge(type: string) {
  switch (type.toUpperCase()) {
    case "INBOUND":
      return <Badge variant="secondary" className="bg-primary/20 text-primary text-xs">Inbound</Badge>
    case "OUTBOUND":
      return <Badge variant="secondary" className="bg-chart-2/20 text-chart-2 text-xs">Outbound</Badge>
    default:
      return <Badge variant="secondary" className="text-xs">{type}</Badge>
  }
}

export function ActivityLogs({ logs }: ActivityLogsProps) {
  const [highlightedId, setHighlightedId] = useState<string | null>(null)

  useEffect(() => {
    if (!logs[0]?.id) return
    setHighlightedId(logs[0].id)
    const timer = setTimeout(() => setHighlightedId(null), 1200)
    return () => clearTimeout(timer)
  }, [logs])

  return (
    <Card className="flex h-full flex-col py-4">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <ActivityIcon className="h-4 w-4 text-primary" />
          Activity Logs
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-0 px-4">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[100px]">Time</TableHead>
              <TableHead>Event</TableHead>
              <TableHead className="text-right">ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((row, index) => (
              <TableRow
                key={row.id ?? index}
                className={`border-border/50 transition-colors duration-700 ${
                  highlightedId === row.id ? "bg-primary/10" : ""
                }`}
              >
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {row.time}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{row.eventType}</span>
                    {getEventBadge(row.eventType)}
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono text-xs">
                  {row.objectId}
                </TableCell>
              </TableRow>
            ))}
            {logs.length === 0 && (
              <TableRow className="border-border/50">
                <TableCell colSpan={3} className="py-6 text-center text-xs text-muted-foreground">
                  Waiting for activity events...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
