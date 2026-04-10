"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BACKEND_URL } from "@/lib/config"
import { VideoIcon } from "lucide-react"
import { useState } from "react"

export function VideoFeed() {
  const [feedError, setFeedError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  return (
    <Card className="flex h-full flex-col py-4">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <VideoIcon className="h-4 w-4 text-primary" />
          Simulated Live Feed
        </CardTitle>
        <Badge variant="secondary" className="bg-primary/20 text-primary">
          <span className="mr-1.5 h-2 w-2 animate-pulse rounded-full bg-primary" />
          Live
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-1 items-center justify-center p-4">
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-secondary">
          {!feedError ? (
            <img
              src={`${BACKEND_URL}/video`}
              alt="Live warehouse feed"
              className="h-full w-full object-cover"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setFeedError(true)
                setIsLoading(false)
              }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              Simulated Live Feed
            </div>
          )}
          {isLoading && !feedError && (
            <div className="absolute inset-0 flex items-center justify-center bg-secondary/80 text-sm text-muted-foreground">
              Loading stream...
            </div>
          )}
          <div className="absolute bottom-3 left-3 rounded bg-background/80 px-2 py-1 text-xs font-medium backdrop-blur-sm">
            Camera 01 - Loading Dock A
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
