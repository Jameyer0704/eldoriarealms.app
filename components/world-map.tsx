"use client"

import { commandText } from "@/lib/game/action-commands"
import { chartDestination, mapName, runMapNavigation } from "@/lib/game/explore/map-commands"
import { CommandForm, navigateButtons } from "@/components/game/command-form"
import { placeLabel } from "@/lib/game/place-label"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { WORLD_LOCATIONS } from "@/lib/types"
import { PLACES } from "@/lib/content/places"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { MapPin, X, Castle, Trees, Skull, Crown, Navigation } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import type { DiscoveredLocation } from "@/lib/game/world-map-log"

interface WorldMapProps {
  currentLocation?: string
  onLocationSelect?: (locationId: string) => void
  onClose?: () => void
  discovered?: DiscoveredLocation[]
  onPrefillTravel?: (placeName: string) => void
  travelDisabled?: boolean
}

export function WorldMap({
  currentLocation,
  onLocationSelect,
  onClose,
  discovered,
  onPrefillTravel,
  travelDisabled,
}: WorldMapProps) {
  const [selectedLocation, setSelectedLocation] = useState<(typeof WORLD_LOCATIONS)[0] | null>(null)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [mapView, setMapView] = useState<"map" | "list">("map")
  const selectedPlace = PLACES.find((place) => place.id === selectedPlaceId) ?? null

  function select(location: (typeof WORLD_LOCATIONS)[number]) {
    setSelectedPlaceId(null)
    setSelectedLocation(location)
  }

  function selectPlace(id: string) {
    setSelectedLocation(null)
    setSelectedPlaceId(id)
    setMapView("list")
  }

  function run(text: string) {
    const command = commandText(text)
    if (command === "map" || command === "list") {
      setMapView(command)
      return true
    }
    if (runMapNavigation(text, onClose)) return true
    const { travel, name } = chartDestination(text)
    const landmark = name ? WORLD_LOCATIONS.find(item => mapName(item.name) === name) : selectedLocation
    const place = name ? PLACES.find(item => mapName(placeLabel(item.name)) === name) : selectedPlace
    const region = ELDORIA_REGIONS.find(item => mapName(item.name) === name)
    if (!travel) {
      if (landmark) { select(landmark); return true }
      if (place) { selectPlace(place.id); return true }
    }
    const log = discovered?.find(item => mapName(placeLabel(item.name)) === name)
    const destination = landmark?.name ?? place?.name ?? region?.name
    if (travelDisabled) return "Finish your move or clear your draft to travel."
    if (log?.current || (destination && currentLocation && mapName(placeLabel(currentLocation)) === mapName(destination))) {
      return "You’re already here."
    }
    if (log && onPrefillTravel) onPrefillTravel(placeLabel(log.name))
    else if (destination && onLocationSelect) onLocationSelect(destination)
    else return false
    return true
  }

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
    <Card className="flex min-w-0 flex-col bg-stone-900 text-stone-100 border-stone-800">
      <CardHeader className="pb-2 flex-row flex-wrap justify-between items-center border-b border-stone-800">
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
              className={`rounded-none min-h-11 min-w-11 px-2 ${mapView === "map" ? "bg-stone-700" : ""}`}
              aria-pressed={mapView === "map"}
            >
              Map
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMapView("list")}
              className={`rounded-none min-h-11 min-w-11 px-2 ${mapView === "list" ? "bg-stone-700" : ""}`}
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
      <CommandForm label="Landmark command" run={run}
        hint="Type Map, List, a landmark to inspect it, or Travel to followed by a name to prepare a move." />
      <div className="px-3 pt-0 pb-2 border-b border-stone-800">
        <p className="text-xs uppercase tracking-wide text-stone-300 mb-1.5">Regions of Eldoria</p>
        <div role="group" aria-label="Regions of Eldoria" onKeyDown={event => navigateButtons(event)} className="flex flex-wrap gap-1.5 pb-1">
          {ELDORIA_REGIONS.map((region) => (
            <button
              key={region.id}
              type="button"
              className="rounded-full border border-amber-500/30 bg-stone-800/80 px-2.5 py-1 text-xs text-amber-100/90 hover:border-amber-400/60 min-h-11"
              onClick={() => onLocationSelect?.(region.name)}
              disabled={travelDisabled || !onLocationSelect}
              title={region.mood}
            >
              {region.name}
            </button>
          ))}
        </div>
      </div>
      <CardContent className="flex-1 flex flex-col gap-3 p-3 overflow-hidden">
        {selectedPlace && !selectedLocation ? (
          <div aria-live="polite" className="p-3 rounded-lg border border-stone-700 bg-stone-800/50">
            <p className="font-semibold text-stone-200 text-base break-words">{placeLabel(selectedPlace.name)}</p>
            <p className="text-stone-400 mt-1 break-words">{selectedPlace.mood}</p>
            {onLocationSelect && currentLocation?.toLowerCase() !== selectedPlace.name.toLowerCase() ? (
              <button
                type="button"
                disabled={travelDisabled}
                onClick={() => onLocationSelect(selectedPlace.name)}
                className="mt-3 min-h-11 w-full rounded-lg bg-amber-300 px-3 text-base text-stone-950 disabled:opacity-50"
              >
                Travel to {placeLabel(selectedPlace.name)}
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Location Details */}
        {selectedLocation && (
          <div aria-live="polite" className="p-3 rounded-lg border border-stone-700 bg-stone-800/50 animate-in fade-in slide-in-from-bottom-2">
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
                disabled={travelDisabled}
                className="min-h-11 w-full whitespace-normal bg-amber-300 text-stone-950 hover:bg-amber-200"
              >
                <Navigation className="w-4 h-4 mr-2" />
                Travel to {selectedLocation.name}
              </Button>
            )}
          </div>
        )}

        {mapView === "map" ? (
          <>
            {/* Map Image with Location Markers */}
            <div role="group" aria-label="Landmarks" onKeyDown={event => navigateButtons(event)}
              className="relative w-full aspect-[3/2] rounded-lg overflow-hidden border border-stone-700">
              <Image
                src="/images/world-map.webp"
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
                    onClick={() => select(location)}
                    aria-pressed={selectedLocation?.id === location.id}
                    aria-current={isCurrent ? "location" : undefined}
                    className={`absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-all cursor-pointer
                      ${isCurrent ? "z-20" : ""}
                      ${selectedLocation?.id === location.id ? "z-10" : ""}
                      hover:z-30 focus-visible:z-30 focus-visible:outline-2 focus-visible:outline-white focus-visible:bg-black/65`}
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
            <div role="group" aria-label="Places and landmarks" onKeyDown={event => navigateButtons(event)} className="space-y-2 pr-2">
              <p className="text-xs uppercase tracking-wide text-stone-300 px-1 pt-1">Places</p>
              {PLACES.map((place) => {
                const isCurrent = currentLocation?.toLowerCase() === place.name.toLowerCase()
                return (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => selectPlace(place.id)}
                    aria-current={isCurrent ? "location" : undefined}
                    aria-pressed={selectedPlaceId === place.id}
                    className={cn(
                      "w-full min-h-11 rounded-lg border text-left px-3 py-2 transition-all",
                      isCurrent
                        ? "border-emerald-500/60 bg-emerald-500/10"
                        : selectedPlaceId === place.id
                          ? "border-amber-500 bg-amber-500/10"
                          : "border-stone-700 bg-stone-800/50 hover:border-stone-600",
                    )}
                  >
                    <span className="font-medium text-stone-200 text-base block">{placeLabel(place.name)}</span>
                    <span className="text-xs text-stone-400">{place.mood}</span>
                  </button>
                )
              })}
              <p className="text-xs uppercase tracking-wide text-stone-300 px-1 pt-3">Landmarks</p>
              {WORLD_LOCATIONS.map((location) => {
                const isCurrent = currentLocation?.toLowerCase().replace(/\s+/g, "_") === location.id
                return (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => select(location)}
                    aria-pressed={selectedLocation?.id === location.id}
                    aria-current={isCurrent ? "location" : undefined}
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
                        <Badge className="ml-auto bg-emerald-500/20 text-emerald-300 text-xs">Here</Badge>
                      )}
                    </div>
                    <p className="text-xs text-stone-400 mt-1 ml-7">{location.description}</p>
                  </button>
                )
              })}
            </div>
          </ScrollArea>
        )}

        <div className="min-w-0 max-w-full overflow-x-hidden space-y-2 pt-1">
          <p className="text-xs uppercase tracking-wide text-stone-300">Discovered Places</p>
          {!discovered?.length ? (
            <p className="text-xs text-stone-400">Places you visit will gather here.</p>
          ) : (
            <ul onKeyDown={event => navigateButtons(event)} className="space-y-2">
              {discovered.map((place) => {
                const meta: string[] = []
                if (place.visits > 0) meta.push(`Visited ${place.visits}`)
                if (place.mentions > 0) meta.push(`Mentioned ${place.mentions}`)
                return (
                  <li
                    key={place.name}
                    className="rounded-lg border border-stone-700 bg-stone-800/40 p-3 min-w-0"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-medium text-stone-200 break-words min-w-0">{placeLabel(place.name)}</span>
                      {place.current ? (
                        <Badge className="bg-emerald-500/20 text-emerald-300 text-xs shrink-0">Here</Badge>
                      ) : null}
                    </div>
                    {meta.length > 0 ? (
                      <p className="text-xs text-stone-300 mt-1">{meta.join(" · ")}</p>
                    ) : null}
                    {place.context ? (
                      <p className="text-xs text-stone-400 mt-1 break-words">{place.context}</p>
                    ) : null}
                    {!place.current && onPrefillTravel ? (
                      <button
                        type="button"
                        disabled={travelDisabled}
                        className="mt-2 min-h-[44px] w-full min-w-0 whitespace-normal break-words text-base rounded-lg bg-amber-300 text-stone-950 px-3 py-2 hover:bg-amber-200 disabled:opacity-50"
                        onClick={() => onPrefillTravel(placeLabel(place.name))}
                      >
                        Travel to {placeLabel(place.name)}
                      </button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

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
