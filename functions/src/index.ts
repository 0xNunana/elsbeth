import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { defineSecret, defineString } from "firebase-functions/params";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { Resend } from "resend";

initializeApp();
const db = getFirestore();
const subscribers = db.collection("notifications");

const resendApiKey = defineSecret("RESEND_API_KEY");
// e.g. "Elsbeth's Quill <hello@yourdomain.com>"; the domain must be verified in Resend.
const emailFrom = defineString("EMAIL_FROM");
// Public site URL without a trailing slash, e.g. "https://yourdomain.com".
const siteUrl = defineString("SITE_URL");

// Resend accepts at most 100 messages per batch call.
const BATCH_SIZE = 100;
// How long a pending signup blocks another confirmation email to the same address.
const RESEND_COOLDOWN_MS = 24 * 60 * 60 * 1000;
// Unconfirmed signups older than this are deleted.
const PENDING_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Subscriber ids are random Firestore ids, sent only to the subscriber, so
// they work as unguessable tokens for the confirm and unsubscribe links.
const isSubscriberId = (id: unknown): id is string =>
  typeof id === "string" && /^[A-Za-z0-9]{1,64}$/.test(id);

const base = () => siteUrl.value().replace(/\/$/, "");

// Gmail and Yahoo require RFC 8058 one-click unsubscribe for bulk senders: the
// List-Unsubscribe URL must accept a POST that unsubscribes with no further step.
const oneClickUrl = (id: string) =>
  `https://us-central1-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/unsubscribeOneClick?id=${id}`;

const escapeHtml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&#39;", '"': "&quot;" })[
        c
      ]!
  );

const emailLayout = (body: string, footer: string) => `
  <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; color: #222;">
    ${body}
    <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0 16px;" />
    <p style="font-size: 12px; color: #888;">${footer}</p>
  </div>`;

const button = (href: string, label: string) =>
  `<p style="margin: 24px 0;"><a href="${href}" style="background: #222; color: #fff; padding: 10px 18px; border-radius: 6px; text-decoration: none;">${label}</a></p>`;

// Deletes every signup for the address behind this subscriber id.
async function removeSubscriber(id: string): Promise<void> {
  const snapshot = await subscribers.doc(id).get();
  if (!snapshot.exists) return;
  const all = await subscribers.where("email", "==", snapshot.get("email")).get();
  const batch = db.batch();
  all.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

// Posts are only created on publish (drafts live in a separate collection),
// so a new document here means a new public post.
export const emailSubscribersOnPublish = onDocumentCreated(
  { document: "posts/{postId}", secrets: [resendApiKey] },
  async (event) => {
    const post = event.data?.data();
    if (!post) return;

    const snapshot = await subscribers.get();
    // One email per confirmed address. Signups from before double opt-in have
    // no `confirmed` field and are treated as confirmed.
    const recipients = new Map<string, string>();
    for (const sub of snapshot.docs) {
      if (sub.get("confirmed") === false) continue;
      const email = String(sub.get("email") ?? "").trim().toLowerCase();
      if (email && !recipients.has(email)) recipients.set(email, sub.id);
    }
    if (recipients.size === 0) return;

    const postUrl = `${base()}/posts/${event.params.postId}`;
    const title = escapeHtml(String(post.title ?? "A new piece"));
    const excerpt = escapeHtml(String(post.excerpt ?? ""));
    const type = String(post.type ?? "post");

    const messages = [...recipients].map(([email, subscriberId]) => {
      const unsubscribeUrl = `${base()}/unsubscribe?id=${subscriberId}`;
      return {
        from: emailFrom.value(),
        to: email,
        subject: `New ${type}: ${post.title ?? "A new piece"}`,
        headers: {
          "List-Unsubscribe": `<${oneClickUrl(subscriberId)}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        html: emailLayout(
          `<p style="color: #666; text-transform: uppercase; font-size: 12px; letter-spacing: 1px;">New ${escapeHtml(type)} on Elsbeth's Quill</p>
           <h1 style="font-size: 26px; margin: 8px 0 16px;">${title}</h1>
           <p style="font-style: italic; color: #444; line-height: 1.6;">${excerpt}</p>
           ${button(postUrl, "Read it")}`,
          `You're receiving this because you subscribed to Elsbeth's Quill. <a href="${unsubscribeUrl}" style="color: #888;">Unsubscribe</a>`
        ),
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

// Runs on every signup: drops duplicates, then emails a confirmation link.
// Anyone can type any address into the form, so an address that is already
// subscribed, or was sent a confirmation in the last day, gets no new email.
export const onSubscriberCreated = onDocumentCreated(
  { document: "notifications/{subscriberId}", secrets: [resendApiKey] },
  async (event) => {
    const email = event.data?.get("email");
    if (typeof email !== "string" || !event.data) return;
    const id = event.params.subscriberId;

    const others = (await subscribers.where("email", "==", email).get()).docs.filter(
      (doc) => doc.id !== id
    );
    const now = Date.now();
    const isRecentPending = (doc: FirebaseFirestore.QueryDocumentSnapshot) =>
      doc.get("confirmed") === false &&
      now - ((doc.get("createdAt") as Timestamp | undefined)?.toMillis() ?? 0) <
        RESEND_COOLDOWN_MS;

    if (others.some((doc) => doc.get("confirmed") !== false || isRecentPending(doc))) {
      await event.data.ref.delete();
      return;
    }
    // Only stale, unconfirmed signups are left; this one replaces them.
    await Promise.all(others.map((doc) => doc.ref.delete()));

    const confirmUrl = `${base()}/subscribe/confirm?id=${id}`;
    const resend = new Resend(resendApiKey.value());
    const { error } = await resend.emails.send({
      from: emailFrom.value(),
      to: email,
      subject: "Confirm your subscription to Elsbeth's Quill",
      html: emailLayout(
        `<h1 style="font-size: 24px; margin: 8px 0 16px;">One more step</h1>
         <p style="line-height: 1.6;">Confirm that you'd like an email whenever a new poem, story or post is published on Elsbeth's Quill.</p>
         ${button(confirmUrl, "Confirm subscription")}`,
        "If you didn't sign up, ignore this email and you won't hear from us again."
      ),
    });
    if (error) logger.error("Confirmation email failed", { error });
  }
);

// Called from the site's /subscribe/confirm page.
export const confirmSubscription = onCall(async (request) => {
  const id = request.data?.id;
  if (!isSubscriberId(id)) {
    throw new HttpsError("invalid-argument", "Invalid confirmation link.");
  }
  const ref = subscribers.doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) {
    throw new HttpsError("not-found", "This confirmation link has expired.");
  }
  if (snapshot.get("confirmed") === false) {
    await ref.update({ confirmed: true, confirmedAt: FieldValue.serverTimestamp() });
  }
  return { ok: true };
});

// Called from the site's /unsubscribe page.
export const unsubscribe = onCall(async (request) => {
  const id = request.data?.id;
  if (!isSubscriberId(id)) {
    throw new HttpsError("invalid-argument", "Invalid unsubscribe link.");
  }
  await removeSubscriber(id);
  return { ok: true };
});

// The List-Unsubscribe target. Mail providers POST here when the reader
// clicks their built-in "Unsubscribe" button (RFC 8058). A plain visit (GET),
// e.g. from a link scanner, only redirects to the page with a confirm button.
export const unsubscribeOneClick = onRequest(async (req, res) => {
  const id = req.query.id;
  if (!isSubscriberId(id)) {
    res.status(400).send("Invalid unsubscribe link.");
    return;
  }
  if (req.method !== "POST") {
    res.redirect(303, `${base()}/unsubscribe?id=${id}`);
    return;
  }
  await removeSubscriber(id);
  res.status(200).send("You're unsubscribed.");
});

// Daily: forget addresses that never confirmed.
export const cleanupPendingSubscribers = onSchedule("every 24 hours", async () => {
  const cutoff = Date.now() - PENDING_TTL_MS;
  const pending = await subscribers.where("confirmed", "==", false).get();
  const stale = pending.docs.filter(
    (doc) => ((doc.get("createdAt") as Timestamp | undefined)?.toMillis() ?? 0) < cutoff
  );
  for (let i = 0; i < stale.length; i += 500) {
    const batch = db.batch();
    stale.slice(i, i + 500).forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
  if (stale.length) logger.info(`Removed ${stale.length} unconfirmed signups`);
});
