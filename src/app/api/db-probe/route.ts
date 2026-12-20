import { createHash } from "node:crypto";
import { connect as tlsConnect } from "node:tls";

import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";

/**
 * TEMPORARY diagnostic — added to pin down why production sign-in 500s
 * (MongoServerSelectionError / ReplicaSetNoPrimary) while the server
 * project connects to the same Atlas cluster fine. REMOVED as soon as
 * the cause is fixed; not part of the app (plan §4 structure rule 2).
 *
 * Answers three questions in one curl:
 *   1. which Node.js runtime the function executes on
 *   2. whether the DEPLOYED DB_URI is byte-identical to the proven-good
 *      value in .env.production.local (SHA-256 only — the value itself
 *      never leaves the server)
 *   3. whether a raw TLS socket and a real MongoClient connect succeed
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// SHA-256 of the DB_URI value in .env.production.local (and .env.vercel.txt —
// hash-compared byte-identical earlier). Never the value itself.
const PROVEN_FILE_SHA256 =
  "a994457573ab65c241eaff3882615a90772f6354cb22c0838452be5594af0c71";

const CLUSTER_HOST = "ac-1axf4wz-shard-00-00.tdx6bvv.mongodb.net";

/** Never let a driver error echo credentials back out. */
function sanitize(message: string): string {
  return message.replace(/\/\/[^@\s]+@/g, "//<redacted>@").slice(0, 300);
}

/** Plain TLS handshake against the cluster — no driver involved. */
function tlsProbe(): Promise<string> {
  return new Promise((resolve) => {
    const socket = tlsConnect(
      { host: CLUSTER_HOST, port: 27017, servername: CLUSTER_HOST, timeout: 5000 },
      () => {
        resolve("ok");
        socket.end();
      },
    );
    socket.on("error", (err) => resolve(`error: ${sanitize(err.message)}`));
    socket.on("timeout", () => {
      resolve("timeout after 5000ms");
      socket.destroy();
    });
  });
}

/** The exact connection path Better Auth uses, on a 5-second budget. */
async function mongoProbe(uri: string): Promise<string> {
  if (!uri) return "skipped: DB_URI not set";
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });
  try {
    await client.connect();
    await client.close();
    return "connected";
  } catch (err) {
    return `fail: ${sanitize((err as Error).message)}`;
  }
}

export async function GET() {
  const uri = process.env.DB_URI ?? "";
  const sha = uri ? createHash("sha256").update(uri, "utf8").digest("hex") : null;

  const [rawTls, mongoConnect] = await Promise.all([tlsProbe(), mongoProbe(uri)]);

  return NextResponse.json({
    node: process.version,
    dbUriSet: uri.length > 0,
    dbUriLength: uri.length,
    sha256Prefix: sha ? sha.slice(0, 16) : null,
    matchesProvenFile: sha === PROVEN_FILE_SHA256,
    hasSslParam: /[?&](ssl|tls)=true/.test(uri),
    rawTls,
    mongoConnect,
  });
}
