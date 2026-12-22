# Elsbeth's Quill

A small Next.js 16 (App Router) site for publishing poems, stories, and blog posts, backed by Firebase Auth and Firestore.

- Public pages (`/`, `/posts/[id]`, `/about`) render on the server and revalidate every 60 seconds.
- `/admin` is a client-side dashboard for users with the `admin` custom claim (email/password or Google sign-in).
- Readers can like/dislike posts (one vote each, via a silent anonymous sign-in on their first vote) and subscribe to new-post emails with double opt-in.

## Setup

1. Install dependencies: `npm install`
2. Create `.env.local` with your Firebase web app config:

   ```dotenv
   NEXT_PUBLIC_API_KEY=
   NEXT_PUBLIC_authDomain=
   NEXT_PUBLIC_projectId=
   NEXT_PUBLIC_storageBucket=
   NEXT_PUBLIC_messagingSenderId=
   NEXT_PUBLIC_appId=
   NEXT_PUBLIC_measurementId=
   NEXT_PUBLIC_SITE_URL=     # e.g. https://example.com, used for sitemap, RSS, canonical and share links
   NEXT_PUBLIC_RECAPTCHA_SITE_KEY=   # optional: turns on App Check (see Security below)
   NEXT_PUBLIC_SUBSCRIPTIONS_ENABLED=   # "true" shows the subscribe form; only once the email functions are deployed
   NEXT_PUBLIC_CONTACT_EMAIL=           # address for data requests, shown on /privacy
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=   # Search Console HTML-tag token (Google OAuth branding)
   ```

3. Enable the **Email/Password**, **Google** and **Anonymous** providers in Firebase (Authentication → Sign-in method). Anonymous sign-in is what lets each reader vote once.
4. Make yourself an admin. There is no sign-up page; admins are users with the `admin` custom claim, which `firestore.rules`, the dashboard and the server actions all check:

   ```sh
   npm --prefix functions install
   gcloud auth application-default login   # once, any account with Firebase Auth admin access
   node functions/scripts/set-admin.mjs --project <projectId> you@example.com
   ```

   Sign out and back in afterwards so your token picks up the claim. Use `--remove` to revoke.
5. Deploy the rules: `firebase deploy --only firestore:rules --project <projectId>`
6. Run `npm run dev` and open <http://localhost:3000>.

## Cover images (Vercel Blob)

Posts can have an optional cover image, shown on the post, its card and its share preview. Images go straight from the editor to [Vercel Blob](https://vercel.com/docs/vercel-blob); `/api/images` only hands out short-lived upload tokens, and deletes images, for signed-in admins.

1. In Vercel: Storage › Create › Blob, then connect the store to this project. That adds `BLOB_READ_WRITE_TOKEN` to its environment variables.
2. For local development, copy `BLOB_READ_WRITE_TOKEN` into `.env.local` (or run `vercel env pull .env.local`, which rewrites the file).

The editor resizes each image to at most 2000px and re-encodes it as JPEG in the browser, which also strips metadata such as GPS location. Covers need alt text before a post can be published. Replacing a cover, or deleting its post, deletes the old file; an image uploaded and then abandoned without saving stays in the store.

## New-post emails (Cloud Functions)

`functions/` handles the mailing list. Emails are sent through [Resend](https://resend.com). The subscribe form stays hidden until `NEXT_PUBLIC_SUBSCRIPTIONS_ENABLED=true`, so set that only after the functions below are deployed.

- `onSubscriberCreated`: drops duplicate signups and emails a confirmation link to `/subscribe/confirm`. An address that is already subscribed, or got a confirmation in the last 24 hours, gets nothing, so the form can't be used to flood someone's inbox.
- `confirmSubscription`, `unsubscribe`: back the `/subscribe/confirm` and `/unsubscribe` pages. Both act only when the reader clicks the button, so mail scanners that open links can't trigger them.
- `unsubscribeOneClick`: the `List-Unsubscribe` target for one-click unsubscribe (RFC 8058), which Gmail and Yahoo require of bulk senders.
- `emailSubscribersOnPublish`: emails confirmed subscribers when a post is published. Subscribers from before double opt-in have no `confirmed` field and still get emails.
- `cleanupPendingSubscribers`: daily, deletes signups left unconfirmed for 7 days.

1. Upgrade the Firebase project to the Blaze (pay-as-you-go) plan; Cloud Functions require it.
2. Create a Resend account, verify your sending domain, and create an API key.
3. Store the key: `firebase functions:secrets:set RESEND_API_KEY --project <projectId>`
4. Deploy: `firebase deploy --only functions --project <projectId>`. On first deploy you'll be asked for:
   - `EMAIL_FROM`, e.g. `Elsbeth's Quill <hello@yourdomain.com>` (must be on the verified domain)
   - `SITE_URL`, e.g. `https://yourdomain.com`

## Security

- `firestore.rules` is the real access control; `npm run test:rules` covers it, including vote stuffing and fake subscriptions.
- Server actions (cache revalidation) verify the caller's Firebase ID token and admin claim (`src/lib/verify-admin.ts`).
- `next.config.mjs` sends a Content-Security-Policy, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`, and `noindex` for `/login`, `/admin` and the email-link pages.
- **App Check** (recommended): register the site with reCAPTCHA Enterprise in Firebase console → App Check, set `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, redeploy, watch the App Check metrics for a few days, then enforce it for Firestore, Authentication and Cloud Functions. Until it's enforced, scripts using the public API key can still create anonymous voters and signups (each one rate-limited by the rules and functions above).
- In Google Cloud console → APIs & Services → Credentials, restrict the browser API key to your site's domains (keep `localhost` for development), and in Firebase → Authentication → Settings turn on **email enumeration protection**.

## Deploying these changes to an existing site

Order matters, because the new rules and the new client expect each other:

1. Enable the Anonymous provider (Setup step 3) and grant your admin claim (step 4), then sign out and back in.
2. `firebase deploy --only functions --project <projectId>`; confirm the deletion of the old `dedupeSubscriber` function when asked.
3. Deploy the site and `firebase deploy --only firestore:rules` back to back: signups and votes fail in the short gap between them.

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: production build (reads posts from Firestore at build time)
- `npm run lint`: run ESLint (flat config in `eslint.config.mjs`)
- `npm run test:rules`: test `firestore.rules` against the Firestore emulator (needs Java)

## Data model

`posts/{id}`: `title`, `excerpt`, `content`, `type` (`poem` | `story` | `blog`), `createdAt` (server timestamp), `likes`, `dislikes`, `cover` (optional: `url`, `pathname`, `alt`, `width`, `height`)

`posts/{id}/votes/{uid}`: `value` (`like` | `dislike`), one per voter, readable only by that voter

`drafts/{id}`: same fields as a post, admin-only

`pages/{slug}`: `content` (Markdown), `updatedAt`

`notifications/{id}`: `email` (lowercase), `createdAt`, `confirmed`, `confirmedAt`
