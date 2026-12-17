// Grants or revokes the `admin` custom claim that firestore.rules and the site
// use to recognise admins.
//
//   node functions/scripts/set-admin.mjs --project <projectId> <email-or-uid> [--remove]
//
// Needs Google credentials with Firebase Auth admin access, e.g. run
// `gcloud auth application-default login` first. The user must sign out and
// back in (or wait up to an hour) before the change reaches their token.
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const projectFlag = args.indexOf("--project");
const projectId = projectFlag >= 0 ? args[projectFlag + 1] : undefined;
const who = args.find(
  (arg, i) => !arg.startsWith("--") && (projectFlag < 0 || i !== projectFlag + 1)
);

if (!projectId || !who) {
  console.error(
    "Usage: node functions/scripts/set-admin.mjs --project <projectId> <email-or-uid> [--remove]"
  );
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId });
const auth = getAuth();

const user = who.includes("@")
  ? await auth.getUserByEmail(who)
  : await auth.getUser(who);

const claims = { ...(user.customClaims ?? {}) };
if (remove) delete claims.admin;
else claims.admin = true;

await auth.setCustomUserClaims(user.uid, claims);
console.log(
  `${remove ? "Removed admin from" : "Granted admin to"} ${user.email ?? user.uid} (uid ${user.uid}).`
);
