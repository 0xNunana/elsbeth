import { createRemoteJWKSet, jwtVerify } from "jose";

// Verifies a Firebase ID token on the server without firebase-admin, following
// https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
const jwks = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
  )
);

const projectId = process.env.NEXT_PUBLIC_projectId ?? "";

export async function assertAdmin(idToken: unknown): Promise<void> {
  if (typeof idToken !== "string" || !projectId) {
    throw new Error("Unauthorized");
  }
  try {
    const { payload } = await jwtVerify(idToken, jwks, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    // Same `admin` custom claim that firestore.rules checks.
    if (payload.admin === true) return;
  } catch {
    // Fall through: expired, malformed or forged tokens are all just unauthorized.
  }
  throw new Error("Unauthorized");
}
