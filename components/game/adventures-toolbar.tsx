"use client"

import { ADVENTURE_FILTERS, ADVENTURE_SORTS, type AdventureFilter, type AdventureSort } from "@/lib/game/adventures-filter"

export function AdventuresToolbar({
  query,
  filter,
  sort,
  onQuery,
  onFilter,
  onSort,
  onClear,
  showClear,
}: {
  query: string
  filter: AdventureFilter
  sort: AdventureSort
  onQuery: (value: string) => void
  onFilter: (value: AdventureFilter) => void
  onSort: (value: AdventureSort) => void
  onClear: () => void
  showClear: boolean
}) {
  return (
    <div className="min-w-0 max-w-full space-y-3 overflow-x-hidden">
      <input
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={80}
        aria-label="Search adventures"
        placeholder="Search adventures"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        className="min-h-[44px] w-full min-w-0 rounded-md border border-border bg-background px-3 text-base"
      />
      <div role="group" aria-label="Filter adventures" className="flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden">
        {ADVENTURE_FILTERS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            aria-pressed={filter === chip.id}
            onClick={() => onFilter(chip.id)}
            className="inline-flex min-h-[44px] items-center rounded-full border border-border px-3 text-base aria-pressed:border-primary/50 aria-pressed:bg-primary/10"
          >
            {chip.label}
          </button>
        ))}
      </div>
      <select
        aria-label="Sort adventures"
        value={sort}
        onChange={(e) => onSort(e.target.value as AdventureSort)}
        className="min-h-[44px] w-full rounded-md border border-border bg-background px-3 text-base"
      >
        {ADVENTURE_SORTS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      {showClear ? (
        <button type="button" onClick={onClear} className="min-h-[44px] w-full text-base text-primary">
          Clear filters
        </button>
      ) : null}
    </div>
  )
}