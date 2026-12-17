// TEMPORARY — generates an Ed25519 signing JWK for the jwt() plugin's static
// keyring and appends it to .env.local as JWT_SIGNING_JWK. Prints only the
// public parts (kid + x). Delete after use.
import { appendFileSync, readFileSync } from 'node:fs';
import { generateKeyPairSync, createHash } from 'node:crypto';

const ENV_PATH = '.env.local';
const existing = readFileSync(ENV_PATH, 'utf8');
if (existing.includes('JWT_SIGNING_JWK=')) {
  console.log('JWT_SIGNING_JWK already present — nothing generated.');
  process.exit(0);
}

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const pub = publicKey.export({ format: 'jwk' }); // { kty, crv, x }
const priv = privateKey.export({ format: 'jwk' }); // { kty, crv, d }

// RFC 7638 JWK thumbprint (SHA-256 over the canonical public JWK) — a stable,
// self-validating kid that never changes across deployments for this key.
const canonical = JSON.stringify({ crv: pub.crv, kty: pub.kty, x: pub.x });
const kid = createHash('sha256').update(canonical).digest('base64url');

const jwk = { kty: pub.kty, crv: pub.crv, x: pub.x, d: priv.d };
const value = JSON.stringify({ kid, jwk });

appendFileSync(ENV_PATH, `\n# JWT plugin static signing key (server-only; generate: see AGENTS.md §11)\nJWT_SIGNING_JWK='${value}'\n`);

console.log('generated kid:', kid);
console.log('public x     :', pub.x);
console.log('appended JWT_SIGNING_JWK to', ENV_PATH);
