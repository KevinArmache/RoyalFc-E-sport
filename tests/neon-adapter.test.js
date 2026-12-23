import { describe, expect, it, vi } from "vitest";
import { openWithRetry, SteadyNeon } from "@/lib/neon-adapter";

// Ce que renvoie une WebSocket quand le réseau coupe : un évènement, pas une Error.
const outage = () => ({ type: "error", error: new Error("getaddrinfo ENOTFOUND") });
const NOW = [0, 0];

describe("ouverture d'une connexion", () => {
  it("recommence après une coupure du réseau", async () => {
    const open = vi.fn().mockRejectedValueOnce(outage()).mockRejectedValueOnce(outage()).mockResolvedValue("connexion");
    await expect(openWithRetry(open, NOW)).resolves.toBe("connexion");
    expect(open).toHaveBeenCalledTimes(3);
  });

  it("abandonne après trois essais, avec la vraie cause", async () => {
    const open = vi.fn().mockImplementation(() => Promise.reject(outage()));
    const error = await openWithRetry(open, NOW).catch((reason) => reason);
    expect(open).toHaveBeenCalledTimes(3);
    expect(error).toBeInstanceOf(Error);
    expect(error.cause.message).toContain("ENOTFOUND");
  });

  it("n'insiste pas quand la base refuse", async () => {
    const refusal = Object.assign(new Error("password authentication failed"), { code: "28P01" });
    const open = vi.fn().mockRejectedValue(refusal);
    await expect(openWithRetry(open, NOW)).rejects.toBe(refusal);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("sert les transactions comme les requêtes simples", async () => {
    const factory = new SteadyNeon({ connectionString: "postgresql://nobody:x@localhost/none" });
    const adapter = await factory.connect();
    const pool = adapter.underlyingDriver();
    const client = { release: () => {} };
    // Remplace l'ouverture réelle, que SteadyNeon a déjà enveloppée.
    pool.newClient = (item) => item.callback(undefined, client, client.release);

    await expect(pool.connect()).resolves.toBe(client);
    const received = await new Promise((resolve) => pool.connect((error, value, release) => resolve({ error, value, release })));
    expect(received).toEqual({ error: undefined, value: client, release: client.release });
  });
});
