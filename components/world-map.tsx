"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { WORLD_LOCATIONS } from "@/lib/types"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { MapPin, X, Castle, Trees, Skull, Crown, Navigation } from "lucide-react"
import Image from "next/image"

interface WorldMapProps {
  currentLocation?: string
  onLocationSelect?: (locationId: string) => void
  onClose?: () => void
}

export function WorldMap({ currentLocation, onLocationSelect, onClose }: WorldMapProps) {
  const [selectedLocation, setSelectedLocation] = useState<(typeof WORLD_LOCATIONS)[0] | null>(null)
  const [mapView, setMapView] = useState<"map" | "list">("map")

  const getLocationIcon = (type: string) => {
    switch (type) {
      case "town":
        return <Castle className="w-4 h-4" />
      case "forest":
        return <Trees className="w-4 h-4" />
      case "dungeon":
        return <Skull className="w-4 h-4" />
      case "boss":
        return <Crown className="w-4 h-4" />
      default:
        return <MapPin className="w-4 h-4" />
    }
  }

  const getLocationColor = (type: string) => {
    switch (type) {
      case "town":
        return "bg-emerald-500 hover:bg-emerald-400"
      case "forest":
        return "bg-green-600 hover:bg-green-500"
      case "dungeon":
        return "bg-red-500 hover:bg-red-400"
      case "boss":
        return "bg-amber-500 hover:bg-amber-400"
      default:
        return "bg-blue-500 hover:bg-blue-400"
    }
  }

  const getLocationBadgeColor = (type: string) => {
    switch (type) {
      case "town":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
      case "forest":
        return "bg-green-500/20 text-green-300 border-green-500/30"
      case "dungeon":
        return "bg-red-500/20 text-red-300 border-red-500/30"
      case "boss":
        return "bg-amber-500/20 text-amber-300 border-amber-500/30"
      default:
        return "bg-blue-500/20 text-blue-300 border-blue-500/30"
    }
  }

  // Map position percentages for each location (matching the uploaded map)
  const locationPositions: Record<string, { x: number; y: number }> = {
    frosthold: { x: 10, y: 12 },
    dragonspire: { x: 40, y: 8 },
    emberforge: { x: 78, y: 8 },
    treegnome: { x: 24, y: 18 },
    silvergale: { x: 10, y: 35 },
    rivervale: { x: 50, y: 28 },
    sunfire_citadel: { x: 82, y: 22 },
    silkwood: { x: 20, y: 48 },
    llerivalen: { x: 40, y: 45 },
    crestcaven: { x: 68, y: 42 },
    ravenshadow: { x: 88, y: 48 },
    deadhoven: { x: 14, y: 65 },
    darkhoile: { x: 50, y: 62 },
    shadowcren: { x: 35, y: 78 },
    darenshold: { x: 55, y: 88 },
    sambelln: { x: 80, y: 72 },
  }

  const currentLoc = WORLD_LOCATIONS.find((l) => l.id === currentLocation?.toLowerCase().replace(/\s+/g, "_"))

  return (
    <Card className="h-full flex flex-col bg-stone-900 border-stone-800">
      <CardHeader className="pb-2 flex-row justify-between items-center border-b border-stone-800">
        <div>
          <CardTitle className="flex items-center gap-2 text-amber-100">
            <MapPin className="w-5 h-5 text-amber-500" />
            World of Eldoria
          </CardTitle>
          {currentLoc && (
            <div className="flex items-center gap-2 mt-1">
              <Navigation className="w-3 h-3 text-emerald-500" />
              <span className="text-xs text-stone-400">
                Currently at: <span className="text-emerald-400">{currentLoc.name}</span>
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg overflow-hidden border border-stone-700">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMapView("map")}
              className={`rounded-none min-h-11 px-2 ${mapView === "map" ? "bg-stone-700" : ""}`}
              aria-pressed={mapView === "map"}
            >
              Map
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMapView("list")}
              className={`rounded-none min-h-11 px-2 ${mapView === "list" ? "bg-stone-700" : ""}`}
              aria-pressed={mapView === "list"}
            >
              List
            </Button>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose} className="min-h-11 min-w-11" aria-label="Close world map">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <div className="px-3 pt-0 pb-2 border-b border-stone-800">
        <p className="text-[10px] uppercase tracking-wide text-stone-500 mb-1.5">Regions of Eldoria</p>
        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          {ELDORIA_REGIONS.map((region) => (
            <button
              key={region.id}
              type="button"
              className="shrink-0 rounded-full border border-amber-500/30 bg-stone-800/80 px-2.5 py-1 text-[10px] text-amber-100/90 hover:border-amber-400/60 min-h-11"
              onClick={() => onLocationSelect?.(region.name)}
              title={region.mood}
            >
              {region.name}
            </button>
          ))}
        </div>
      </div>
      <CardContent className="flex-1 flex flex-col gap-3 p-3 overflow-hidden">
        {mapView === "map" ? (
          <>
            {/* Map Image with Location Markers */}
            <div className="relative w-full aspect-[3/2] rounded-lg overflow-hidden border border-stone-700">
              <Image
                src="/images/world-map.png"
                alt="World Map of Eldoria"
                fill
                loading="lazy"
                sizes="(max-width: 768px) 100vw, 720px"
                className="object-cover"
              />

              {/* Location markers */}
              {WORLD_LOCATIONS.map((location) => {
                const pos = locationPositions[location.id]
                if (!pos) return null
                const isCurrent = currentLocation?.toLowerCase().replace(/\s+/g, "_") === location.id

                return (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => setSelectedLocation(location)}
                    className={`absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-all cursor-pointer
                      ${isCurrent ? "z-20" : ""}
                      ${selectedLocation?.id === location.id ? "z-10" : ""}
                      hover:z-10`}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    title={location.name}
                    aria-label={`${location.name}${isCurrent ? " (current location)" : ""}`}
                  >
                    <span
                      className={`size-4 rounded-full ${getLocationColor(location.type)}
                      ${isCurrent ? "ring-2 ring-white ring-offset-1 ring-offset-stone-900 scale-150" : ""}
                      ${selectedLocation?.id === location.id ? "ring-2 ring-amber-400 scale-125" : ""}
                      hover:scale-150 shadow-lg`}
                    />
                    {isCurrent && (
                      <span className="absolute -top-1 -right-1 size-2 rounded-full bg-white animate-ping" />
                    )}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <ScrollArea className="flex-1">
            <div className="space-y-2 pr-2">
              {WORLD_LOCATIONS.map((location) => {
                const isCurrent = currentLocation?.toLowerCase().replace(/\s+/g, "_") === location.id
                return (
                  <button
                    key={location.id}
                    onClick={() => setSelectedLocation(location)}
                    className={`w-full p-3 rounded-lg border text-left transition-all
                      ${
                        selectedLocation?.id === location.id
                          ? "border-amber-500 bg-amber-500/10"
                          : "border-stone-700 bg-stone-800/50 hover:border-stone-600"
                      }
                      ${isCurrent ? "ring-1 ring-emerald-500" : ""}
                    `}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`p-1 rounded ${getLocationBadgeColor(location.type)}`}>
                        {getLocationIcon(location.type)}
                      </span>
                      <span className="font-medium text-stone-200">{location.name}</span>
                      {isCurrent && (
                        <Badge className="ml-auto bg-emerald-500/20 text-emerald-300 text-[10px]">Here</Badge>
                      )}
                    </div>
                    <p className="text-xs text-stone-400 mt-1 ml-7">{location.description}</p>
                  </button>
                )
              })}
            </div>
          </ScrollArea>
        )}

        {/* Location Details */}
        {selectedLocation && (
          <div className="p-3 rounded-lg border border-stone-700 bg-stone-800/50 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center gap-2 mb-2">
              <span className={`p-1.5 rounded ${getLocationBadgeColor(selectedLocation.type)}`}>
                {getLocationIcon(selectedLocation.type)}
              </span>
              <span className="font-semibold text-stone-200">{selectedLocation.name}</span>
              <Badge variant="outline" className={`text-xs capitalize ${getLocationBadgeColor(selectedLocation.type)}`}>
                {selectedLocation.type}
              </Badge>
              {currentLocation?.toLowerCase().replace(/\s+/g, "_") === selectedLocation.id && (
                <Badge className="bg-emerald-500/20 text-emerald-300 text-xs">You are here</Badge>
              )}
            </div>
            <p className="text-sm text-stone-400 mb-3">{selectedLocation.description}</p>
            {onLocationSelect && currentLocation?.toLowerCase().replace(/\s+/g, "_") !== selectedLocation.id && (
              <Button
                size="sm"
                onClick={() => onLocationSelect(selectedLocation.name)}
                className="w-full bg-amber-600 hover:bg-amber-700"
              >
                <Navigation className="w-4 h-4 mr-2" />
                Travel to {selectedLocation.name}
              </Button>
            )}
          </div>
        )}

        {/* Legend */}
        <div className="flex flex-wrap gap-2 text-xs pt-2 border-t border-stone-800">
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-stone-400">Town</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-full bg-green-600" />
            <span className="text-stone-400">Forest</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-stone-400">Dungeon</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-stone-400">Boss</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
