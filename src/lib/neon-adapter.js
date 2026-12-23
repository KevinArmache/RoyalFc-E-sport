import net from "node:net";
import { setTimeout as wait } from "node:timers/promises";
import { PrismaNeon } from "@prisma/adapter-neon";

// Neon répond sur plusieurs adresses. Node abandonne chaque essai au bout de 250 ms : trop court
// depuis un pays éloigné de la base, où un aller-retour prend déjà ce temps.
net.setDefaultAutoSelectFamilyAttemptTimeout(1_000);

const RETRY_DELAYS = [200, 800];

// Une coupure du réseau arrive en ErrorEvent (WebSocket), qui n'est pas une Error. Un refus de la
// base ou un délai dépassé sont des Error : recommencer n'y changerait rien.
const isNetworkFailure = (error) =>
  !(error instanceof Error) || error.message === "Connection terminated unexpectedly";

// Ouvre une connexion, avec deux nouveaux essais : une coupure d'un instant ne doit pas afficher
// une page d'erreur. Rien n'a encore été envoyé à la base, recommencer est donc sans risque.
export async function openWithRetry(open, delays = RETRY_DELAYS) {
  for (const delay of [...delays, null]) {
    try {
      return await open();
    } catch (error) {
      if (!isNetworkFailure(error)) throw error;
      if (delay === null) throw new Error("Connexion à la base impossible.", { cause: error?.error ?? error });
      await wait(delay);
    }
  }
}

// L'adaptateur de Prisma, dont les connexions s'ouvrent avec openWithRetry.
export class SteadyNeon extends PrismaNeon {
  async connect() {
    const adapter = await super.connect();
    const pool = adapter.underlyingDriver();
    const open = pool.connect.bind(pool);
    // Appelée avec une promesse (transactions) ou une fonction de rappel (requêtes simples).
    pool.connect = (callback) => {
      const opening = openWithRetry(open);
      if (!callback) return opening;
      opening.then((client) => callback(undefined, client, client.release), callback);
    };
    return adapter;
  }
}
