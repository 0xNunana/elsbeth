import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { defineSecret, defineString } from "firebase-functions/params";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { Resend } from "resend";

initializeApp();
const db = getFirestore();

const resendApiKey = defineSecret("RESEND_API_KEY");
// e.g. "Elsbeth's Quill <hello@yourdomain.com>"; the domain must be verified in Resend.
const emailFrom = defineString("EMAIL_FROM");
// Public site URL without a trailing slash, e.g. "https://yourdomain.com".
const siteUrl = defineString("SITE_URL");

// Resend accepts at most 100 messages per batch call.
const BATCH_SIZE = 100;

const escapeHtml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&#39;", '"': "&quot;" })[
        c
      ]!
  );

// Posts are only created on publish (drafts live in a separate collection),
// so a new document here means a new public post.
export const emailSubscribersOnPublish = onDocumentCreated(
  { document: "posts/{postId}", secrets: [resendApiKey] },
  async (event) => {
    const post = event.data?.data();
    if (!post) return;

    const subscribers = await db.collection("notifications").get();
    // One email per address, even if it was stored more than once.
    const recipients = new Map<string, string>();
    for (const sub of subscribers.docs) {
      const email = String(sub.get("email") ?? "").trim().toLowerCase();
      if (email && !recipients.has(email)) recipients.set(email, sub.id);
    }
    if (recipients.size === 0) return;

    const base = siteUrl.value().replace(/\/$/, "");
    const postUrl = `${base}/posts/${event.params.postId}`;
    const title = escapeHtml(String(post.title ?? "A new piece"));
    const excerpt = escapeHtml(String(post.excerpt ?? ""));
    const type = String(post.type ?? "post");

    const messages = [...recipients].map(([email, subscriberId]) => {
      const unsubscribeUrl = `${base}/unsubscribe?id=${subscriberId}`;
      return {
        from: emailFrom.value(),
        to: email,
        subject: `New ${type}: ${post.title ?? "A new piece"}`,
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
        html: `
          <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; color: #222;">
            <p style="color: #666; text-transform: uppercase; font-size: 12px; letter-spacing: 1px;">New ${escapeHtml(type)} on Elsbeth's Quill</p>
            <h1 style="font-size: 26px; margin: 8px 0 16px;">${title}</h1>
            <p style="font-style: italic; color: #444; line-height: 1.6;">${excerpt}</p>
            <p style="margin: 24px 0;"><a href="${postUrl}" style="background: #222; color: #fff; padding: 10px 18px; border-radius: 6px; text-decoration: none;">Read it</a></p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0 16px;" />
            <p style="font-size: 12px; color: #888;">You're receiving this because you subscribed to Elsbeth's Quill. <a href="${unsubscribeUrl}" style="color: #888;">Unsubscribe</a></p>
          </div>`,
      };
    });

    const resend = new Resend(resendApiKey.value());
    for (let i = 0; i < messages.length; i += BATCH_SIZE) {
      const { error } = await resend.batch.send(
        messages.slice(i, i + BATCH_SIZE)
      );
      if (error) {
        logger.error("Resend batch failed", { error, offset: i });
      }
    }
    logger.info(`Notified ${messages.length} subscribers`, {
      postId: event.params.postId,
    });
  }
);

// Subscribers can't read the collection, so they can't check for an existing
// signup themselves; drop duplicates here instead.
export const dedupeSubscriber = onDocumentCreated(
  "notifications/{subscriberId}",
  async (event) => {
    const email = event.data?.get("email");
    if (typeof email !== "string") return;
    const matches = await db
      .collection("notifications")
      .where("email", "==", email)
      .get();
    if (matches.docs.some((doc) => doc.id !== event.params.subscriberId)) {
      await event.data?.ref.delete();
    }
  }
);

// Called from the site's /unsubscribe page. The subscriber id in the email link
// is a random Firestore id, so it works as an unguessable token.
export const unsubscribe = onCall(async (request) => {
  const id = request.data?.id;
  if (typeof id !== "string" || !/^[A-Za-z0-9]{1,64}$/.test(id)) {
    throw new HttpsError("invalid-argument", "Invalid unsubscribe link.");
  }
  const ref = db.collection("notifications").doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) return { ok: true };

  // Remove every signup for this address, not just the one linked.
  const email = snapshot.get("email");
  const all = await db
    .collection("notifications")
    .where("email", "==", email)
    .get();
  const batch = db.batch();
  all.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  return { ok: true };
});
