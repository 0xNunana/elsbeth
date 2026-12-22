import { del } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { assertAdmin } from "@/lib/verify-admin";

// Cover images go straight from the admin's browser to Vercel Blob. This route
// only hands out short-lived upload tokens, and deletes images, for callers
// with a valid admin ID token (Authorization: Bearer <Firebase ID token>).

const MAX_BYTES = 5 * 1024 * 1024;
// Matches what the editor uploads; addRandomSuffix makes each name unique.
const UPLOAD_PATH = /^covers\/[A-Za-z0-9_-]+\.jpg$/;
const BLOB_URL =
  /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/covers\/[A-Za-z0-9_-]+\.jpg$/;

const bearer = (request: Request) =>
  request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];

const unauthorized = () => Response.json({ error: "Unauthorized" }, { status: 401 });

export async function POST(request: Request) {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  // Token requests come from the editor and must be from an admin. Upload
  // completion callbacks come from Vercel and are signature-checked by
  // handleUpload itself.
  if (body.type === "blob.generate-client-token") {
    try {
      await assertAdmin(bearer(request));
    } catch {
      return unauthorized();
    }
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!UPLOAD_PATH.test(pathname)) throw new Error("Invalid image path");
        return {
          allowedContentTypes: ["image/jpeg"],
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    console.error("Image upload token failed", error);
    return Response.json({ error: "Upload not allowed" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await assertAdmin(bearer(request));
  } catch {
    return unauthorized();
  }
  let url: unknown;
  try {
    ({ url } = await request.json());
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  if (typeof url !== "string" || !BLOB_URL.test(url)) {
    return Response.json({ error: "Not one of this site's images" }, { status: 400 });
  }
  try {
    await del(url);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Image delete failed", error);
    return Response.json({ error: "Delete failed" }, { status: 502 });
  }
}
