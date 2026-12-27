"use client"

export function DialogueNameplate({ name, role }: { name: string; role?: string }) {
  return (
    <div
      data-testid="dialogue-nameplate"
      className="inline-flex min-h-[28px] items-baseline gap-2 rounded border border-[#c68a45] bg-[#1e2838] px-2 py-0.5"
    >
      <span className="font-serif text-base text-[#f2be72]">{name}</span>
      {role ? <span className="text-xs text-[#b9c4d2]">{role}</span> : null}
    </div>
  )
}
