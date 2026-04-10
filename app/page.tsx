"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { VideoFeed } from "@/components/dashboard/video-feed"
import { ActivityLogs, type ActivityLogEntry } from "@/components/dashboard/activity-logs"
import { ThroughputChart, type ThroughputPoint } from "@/components/dashboard/throughput-chart"
import { BACKEND_URL, MAX_CHART_POINTS, MAX_LOGS, THROUGHPUT_BUCKET_MS, WS_URL } from "@/lib/config"
import { WarehouseIcon } from "lucide-react"

type InventoryState = {
  inbound: number
  outbound: number
  total: number
}

type WsUpdate = {
  type?: "update" | "event" | string
  inbound?: number
  outbound?: number
  total?: number
  event_type?: string
  object_id?: number | string
  timestamp?: string
}

const defaultInventory: InventoryState = { inbound: 0, outbound: 0, total: 0 }

function formatTimeLabel(input?: string): string {
  if (!input) return new Date().toLocaleTimeString([], { hour12: false })
  const parsed = new Date(input)
  if (Number.isNaN(parsed.getTime())) return input
  return parsed.toLocaleTimeString([], { hour12: false })
}

function normalizeLogEntry(raw: unknown): ActivityLogEntry | null {
  if (!raw || typeof raw !== "object") return null
  const value = raw as Record<string, unknown>

  const eventType = String(value.eventType ?? value.event_type ?? value.type ?? "UNKNOWN").toUpperCase()
  const objectId = String(value.objectId ?? value.object_id ?? value.id ?? "N/A")
  const rawTs = value.time ?? value.timestamp
  const timestamp = typeof rawTs === "string" ? rawTs : undefined
  const time = formatTimeLabel(timestamp)
  const idSeed = `${eventType}-${objectId}-${timestamp ?? Date.now()}`

  return { id: idSeed, time, eventType, objectId, timestamp }
}

export default function Dashboard() {
  const [inventory, setInventory] = useState<InventoryState>(defaultInventory)
  const [logs, setLogs] = useState<ActivityLogEntry[]>([])
  const [throughput, setThroughput] = useState<ThroughputPoint[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [socketConnected, setSocketConnected] = useState(false)
  const reconnectAttempts = useRef(0)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const socketRef = useRef<WebSocket | null>(null)
  const throughputBucketRef = useRef<Record<number, number>>({})

  const addThroughputEvent = useCallback((timestamp?: string) => {
    const ts = timestamp ? new Date(timestamp).getTime() : Date.now()
    const safeTs = Number.isFinite(ts) ? ts : Date.now()
    const bucket = Math.floor(safeTs / THROUGHPUT_BUCKET_MS) * THROUGHPUT_BUCKET_MS

    throughputBucketRef.current[bucket] = (throughputBucketRef.current[bucket] ?? 0) + 1

    const points = Object.entries(throughputBucketRef.current)
      .map(([bucketKey, count]) => {
        const bucket = Number(bucketKey)
        return {
          bucket,
          time: formatTimeLabel(new Date(bucket).toISOString()),
          movement: count,
        }
      })
      .sort((a, b) => a.bucket - b.bucket)
      .map(({ time, movement }) => ({ time, movement }))

    setThroughput(points.slice(-MAX_CHART_POINTS))
  }, [])

  const addLog = useCallback((entry: ActivityLogEntry) => {
    setLogs((prev) => {
      if (prev.some((item) => item.id === entry.id)) {
        return prev
      }
      return [entry, ...prev].slice(0, MAX_LOGS)
    })
  }, [])

  useEffect(() => {
    let isMounted = true

    const loadInitialData = async () => {
      setIsLoading(true)
      setApiError(null)
      try {
        const [inventoryRes, logsRes] = await Promise.all([
          fetch(`${BACKEND_URL}/inventory`),
          fetch(`${BACKEND_URL}/logs`),
        ])

        if (!inventoryRes.ok) {
          throw new Error("Failed to load inventory")
        }

        const inventoryData = (await inventoryRes.json()) as InventoryState
        if (isMounted) {
          setInventory({
            inbound: Number(inventoryData.inbound ?? 0),
            outbound: Number(inventoryData.outbound ?? 0),
            total: Number(inventoryData.total ?? 0),
          })
        }

        if (logsRes.ok) {
          const logsData = (await logsRes.json()) as unknown[]
          if (isMounted && Array.isArray(logsData)) {
            const normalized = logsData
              .map(normalizeLogEntry)
              .filter((entry): entry is ActivityLogEntry => entry !== null)
              .slice(0, MAX_LOGS)
            setLogs(normalized)
            throughputBucketRef.current = {}
            normalized.forEach((entry) => addThroughputEvent(entry.timestamp))
          }
        }
      } catch (error) {
        if (isMounted) {
          setApiError(error instanceof Error ? error.message : "Failed to fetch API data")
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadInitialData()

    return () => {
      isMounted = false
    }
  }, [addThroughputEvent])

  useEffect(() => {
    let active = true

    const connect = () => {
      if (!active) return
      const socket = new WebSocket(WS_URL)
      socketRef.current = socket

      socket.onopen = () => {
        reconnectAttempts.current = 0
        setSocketConnected(true)
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as WsUpdate
          const messageType = String(data.type ?? "").toLowerCase()

          if (messageType === "update") {
            const inbound = Number(data.inbound)
            const outbound = Number(data.outbound)
            const total = Number(data.total)
            setInventory((prev) => ({
              inbound: Number.isFinite(inbound) ? inbound : prev.inbound,
              outbound: Number.isFinite(outbound) ? outbound : prev.outbound,
              total: Number.isFinite(total) ? total : prev.total,
            }))
            return
          }

          if (messageType === "event") {
            const eventType = String(data.event_type ?? "UNKNOWN").toUpperCase()
            const objectId = String(data.object_id ?? "N/A")
            const timestamp = typeof data.timestamp === "string" ? data.timestamp : undefined
            if (eventType === "INBOUND" || eventType === "OUTBOUND") {
              addLog({
                id: `${eventType}-${objectId}-${timestamp ?? Date.now()}`,
                time: formatTimeLabel(timestamp),
                eventType,
                objectId,
                timestamp,
              })
              addThroughputEvent(timestamp)
            }
          }
        } catch {
          // Ignore malformed websocket payloads to keep UI responsive.
        }
      }

      socket.onerror = () => {
        setSocketConnected(false)
      }

      socket.onclose = () => {
        setSocketConnected(false)
        if (!active) return
        reconnectAttempts.current += 1
        const delay = Math.min(1000 * 2 ** reconnectAttempts.current, 15000)
        reconnectTimer.current = setTimeout(connect, delay)
      }
    }

    connect()

    return () => {
      active = false
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      socketRef.current?.close()
    }
  }, [addLog, addThroughputEvent])

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20">
            <WarehouseIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Warehouse Monitor</h1>
            <p className="text-xs text-muted-foreground">Real-time operations dashboard</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-6">
        <div className="flex flex-col gap-6">
          {(isLoading || apiError || !socketConnected) && (
            <div className="rounded-md border border-border bg-card px-4 py-2 text-sm text-muted-foreground">
              {isLoading && "Loading warehouse data..."}
              {!isLoading && apiError && `API warning: ${apiError}`}
              {!isLoading && !apiError && !socketConnected && "Reconnecting..."}
            </div>
          )}

          {/* Stats Cards Section */}
          <section>
            <StatsCards inventory={inventory} />
          </section>

          {/* Video Feed and Activity Logs Section */}
          <section className="grid gap-6 lg:grid-cols-2">
            <VideoFeed />
            <ActivityLogs logs={logs} />
          </section>

          {/* Throughput Chart Section */}
          <section>
            <ThroughputChart data={throughput} />
          </section>
        </div>
      </main>
    </div>
  )
}
