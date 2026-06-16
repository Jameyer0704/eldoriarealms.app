import { describe, it, expect } from "vitest"
import { resolveLeaveAction } from "@/lib/game/leave"

// The data-loss-sensitive matrix: an owner leaving a populated multiplayer
// campaign must NOT destroy it (host migration), while solo games and a
// last-member owner still delete outright.
describe("resolveLeaveAction", () => {
  it("non-owner always abandons their own row", () => {
    expect(resolveLeaveAction({ isOwner: false, maxPlayers: 1, otherMemberCount: 0 })).toBe("abandon")
    expect(resolveLeaveAction({ isOwner: false, maxPlayers: 4, otherMemberCount: 3 })).toBe("abandon")
  })

  it("owner of a solo game deletes the campaign", () => {
    expect(resolveLeaveAction({ isOwner: true, maxPlayers: 1, otherMemberCount: 0 })).toBe("delete")
  })

  it("owner of a multiplayer game with other members transfers (preserves progress)", () => {
    expect(resolveLeaveAction({ isOwner: true, maxPlayers: 4, otherMemberCount: 1 })).toBe("transfer")
    expect(resolveLeaveAction({ isOwner: true, maxPlayers: 2, otherMemberCount: 1 })).toBe("transfer")
  })

  it("owner who is the last remaining member deletes (nothing to preserve)", () => {
    expect(resolveLeaveAction({ isOwner: true, maxPlayers: 4, otherMemberCount: 0 })).toBe("delete")
  })

  it("never deletes a multiplayer campaign that still has other members", () => {
    for (const max of [2, 3, 4, 6, 8]) {
      for (const others of [1, 2, 5]) {
        expect(
          resolveLeaveAction({ isOwner: true, maxPlayers: max, otherMemberCount: others }),
          `max=${max} others=${others}`,
        ).not.toBe("delete")
      }
    }
  })
})
