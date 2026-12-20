"use client"

export function MapLegend() {
  return (
    <aside
      className="mx-3 mb-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs leading-relaxed text-[#b9c4d2]"
      aria-label="Map legend"
    >
      <p className="font-medium text-[#f6ecdc]">Map legend</p>
      <ul className="mt-1 list-disc space-y-1 pl-4">
        <li>
          <span className="text-[#f6ecdc]">?</span> marks a rumored place you have heard of but not visited.
        </li>
        <li>
          <span className="text-[#f6ecdc]">Enter</span> opens the place you are already in.
        </li>
        <li>
          <span className="text-[#f6ecdc]">Travel</span> walks you to a neighboring place.
        </li>
        <li>
          <span className="text-[#f6ecdc]">Go straight there</span> returns to a place you have already visited.
        </li>
      </ul>
    </aside>
  )
}
