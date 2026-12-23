import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/redirect";

describe("destination après connexion", () => {
  it.each(["/admin", "/admin/members", "/admin/members?page=2#liste"])("accepte %s", (path) => {
    expect(safeRedirectPath(path)).toBe(path);
  });

  it.each([
    "https://exemple.com",
    "//exemple.com",
    "/\\exemple.com",
    "/\t/exemple.com",
    "/\n/exemple.com",
    "\\\\exemple.com",
    "javascript:alert(1)",
    "admin",
    "",
    undefined,
    null,
    ["/admin/members"],
  ])("refuse %j", (value) => {
    expect(safeRedirectPath(value)).toBe("/admin");
  });
});
