import { describe, expect, it } from "bun:test"

import {
  canDeleteDocument,
  canEditDocumentContent,
  canManageDocumentShares,
  canReadDocument,
  canRenameDocument,
  resolveDocumentAccess,
} from "@/features/documents/permissions"

describe("Document RBAC permissions", () => {
  it("resolves owner regardless of share state", () => {
    const role = resolveDocumentAccess({
      ownerId: "user_alice",
      userId: "user_alice",
      shareRole: null,
    })
    expect(role).toBe("owner")
    expect(canReadDocument(role)).toBe(true)
    expect(canEditDocumentContent(role)).toBe(true)
    expect(canRenameDocument(role)).toBe(true)
    expect(canDeleteDocument(role)).toBe(true)
    expect(canManageDocumentShares(role)).toBe(true)
  })

  it("allows editors to read and edit body, but blocks rename/delete/share", () => {
    const role = resolveDocumentAccess({
      ownerId: "user_alice",
      userId: "user_bob",
      shareRole: "editor",
    })
    expect(role).toBe("editor")
    expect(canReadDocument(role)).toBe(true)
    expect(canEditDocumentContent(role)).toBe(true)
    expect(canRenameDocument(role)).toBe(false)
    expect(canDeleteDocument(role)).toBe(false)
    expect(canManageDocumentShares(role)).toBe(false)
  })

  it("restricts viewers to read-only access", () => {
    const role = resolveDocumentAccess({
      ownerId: "user_alice",
      userId: "user_carol",
      shareRole: "viewer",
    })
    expect(role).toBe("viewer")
    expect(canReadDocument(role)).toBe(true)
    expect(canEditDocumentContent(role)).toBe(false)
    expect(canRenameDocument(role)).toBe(false)
    expect(canDeleteDocument(role)).toBe(false)
    expect(canManageDocumentShares(role)).toBe(false)
  })

  it("denies all capabilities when user has no share record", () => {
    const role = resolveDocumentAccess({
      ownerId: "user_alice",
      userId: "user_stranger",
      shareRole: null,
    })
    expect(role).toBeNull()
    expect(canReadDocument(role)).toBe(false)
    expect(canEditDocumentContent(role)).toBe(false)
  })
})
