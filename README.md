# Elsbeth's Quill

A small Next.js 14 (App Router) site for publishing poems, stories, and blog posts, backed by Firebase Auth and Firestore.

- Public pages (`/`, `/posts/[id]`, `/about`) render on the server and revalidate every 60 seconds.
- `/admin` is a client-side dashboard gated by Firebase email/password sign-in.
- Readers can like/dislike posts and subscribe for notifications (stored in the `notifications` collection).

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
   NEXT_PUBLIC_ADMIN_UIDS=   # comma-separated, must match isAdmin() in firestore.rules
   NEXT_PUBLIC_SITE_URL=     # e.g. https://example.com, used for sitemap, RSS and share links
   ```

3. Enable the Email/Password and Google providers in Firebase (Authentication → Sign-in method). There is no sign-up page; admins are whoever is listed in `NEXT_PUBLIC_ADMIN_UIDS` and `firestore.rules`.
4. Put the admin UIDs (Authentication → Users) in `firestore.rules` (`isAdmin()`), then deploy the rules:
   `firebase deploy --only firestore:rules --project <projectId>`
5. Run `npm run dev` and open <http://localhost:3000>.

## New-post emails (Cloud Functions)

`functions/` emails every subscriber when a post is published, removes duplicate signups, and backs the `/unsubscribe` page linked from each email. Emails are sent through [Resend](https://resend.com).

1. Upgrade the Firebase project to the Blaze (pay-as-you-go) plan; Cloud Functions require it.
2. Create a Resend account, verify your sending domain, and create an API key.
3. Store the key: `firebase functions:secrets:set RESEND_API_KEY --project <projectId>`
4. Deploy: `firebase deploy --only functions --project <projectId>`. On first deploy you'll be asked for:
   - `EMAIL_FROM`, e.g. `Elsbeth's Quill <hello@yourdomain.com>` (must be on the verified domain)
   - `SITE_URL`, e.g. `https://yourdomain.com`

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: production build (reads posts from Firestore at build time)
- `npm run lint`: run ESLint
- `npm run test:rules`: test `firestore.rules` against the Firestore emulator (needs Java)

## Data model

`posts/{id}`: `title`, `excerpt`, `content`, `type` (`poem` | `story` | `blog`), `createdAt` (server timestamp), `likes`, `dislikes`

`notifications/{id}`: `email`, `createdAt`
