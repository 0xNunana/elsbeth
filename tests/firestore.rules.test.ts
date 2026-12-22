import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  runTransaction,
  type Firestore,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

// Admins are recognised by the `admin` custom claim, not by UID.
const ADMIN_UID = "the-admin";

let env: RulesTestEnvironment;

const post = {
  title: "A poem",
  excerpt: "An excerpt",
  content: "Line one\nLine two",
  type: "poem",
  likes: 3,
  dislikes: 1,
};

const anon = () => env.unauthenticatedContext().firestore();
const stranger = () => env.authenticatedContext("some-google-user").firestore();
const admin = () =>
  env.authenticatedContext(ADMIN_UID, { admin: true }).firestore();
// A visitor signed in anonymously to vote.
const voter = (uid = "voter-1") =>
  env.authenticatedContext(uid, { firebase: { sign_in_provider: "anonymous" } }).firestore();

// What the Voting component does: vote doc and counters in one write.
// rules-unit-testing hands back the compat Firestore type; the modular API
// accepts it at runtime.
type TestDb = ReturnType<typeof anon>;
const modular = (db: TestDb) => db as unknown as Firestore;

const vote = (
  testDb: TestDb,
  uid: string,
  next: "like" | "dislike" | null,
  delta: { likes?: number; dislikes?: number }
) => {
  const db = modular(testDb);
  const batch = writeBatch(db);
  const ref = doc(db, `posts/p1/votes/${uid}`);
  if (next) batch.set(ref, { value: next });
  else batch.delete(ref);
  const changes: Record<string, ReturnType<typeof increment>> = {};
  if (delta.likes) changes.likes = increment(delta.likes);
  if (delta.dislikes) changes.dislikes = increment(delta.dislikes);
  if (Object.keys(changes).length) batch.update(doc(db, "posts/p1"), changes);
  return batch.commit();
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-elsbeth",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "posts/p1"), post);
    await setDoc(doc(db, "drafts/d1"), { ...post, title: "Unfinished" });
    await setDoc(doc(db, "notifications/n1"), {
      email: "reader@example.com",
      confirmed: true,
    });
    await setDoc(doc(db, "pages/about"), { content: "Bio" });
  });
});

describe("posts", () => {
  it("anyone can read", async () => {
    await assertSucceeds(getDoc(doc(anon(), "posts/p1")));
    await assertSucceeds(getDocs(collection(anon(), "posts")));
  });

  it("only admins can create, edit or delete", async () => {
    for (const db of [anon(), stranger()]) {
      await assertFails(setDoc(doc(db, "posts/new"), post));
      await assertFails(updateDoc(doc(db, "posts/p1"), { title: "Hacked" }));
      await assertFails(deleteDoc(doc(db, "posts/p1")));
    }
    await assertSucceeds(setDoc(doc(admin(), "posts/new"), post));
    await assertSucceeds(updateDoc(doc(admin(), "posts/p1"), { title: "Edited" }));
    await assertSucceeds(deleteDoc(doc(admin(), "posts/p1")));
  });

  it("admin writes must still be a well-formed post", async () => {
    await assertFails(setDoc(doc(admin(), "posts/bad"), { ...post, type: "essay" }));
    await assertFails(setDoc(doc(admin(), "posts/bad"), { ...post, likes: "3" }));
    await assertFails(updateDoc(doc(admin(), "posts/p1"), { title: 42 }));
  });

  it("a UID that isn't flagged admin gets nothing", async () => {
    const lookalike = env.authenticatedContext(ADMIN_UID).firestore();
    await assertFails(setDoc(doc(lookalike, "posts/new"), post));
    await assertFails(getDocs(collection(lookalike, "drafts")));
  });
});

describe("cover images", () => {
  const cover = {
    url: "https://abc123store.public.blob.vercel-storage.com/covers/cover-XyZ12.jpg",
    pathname: "covers/cover-XyZ12.jpg",
    alt: "A candle burning low on a windowsill",
    width: 2000,
    height: 1333,
  };

  it("admins can add, change and remove a cover", async () => {
    await assertSucceeds(setDoc(doc(admin(), "posts/withcover"), { ...post, cover }));
    await assertSucceeds(updateDoc(doc(admin(), "posts/withcover"), { cover: { ...cover, alt: "New alt" } }));
    await assertSucceeds(updateDoc(doc(admin(), "posts/withcover"), { cover: null }));
  });

  it("covers must be this site's Blob uploads, with alt text", async () => {
    const bad = [
      { ...cover, url: "https://evil.example.com/covers/x.jpg" },
      { ...cover, url: "https://abc.public.blob.vercel-storage.com/other/x.jpg" },
      { ...cover, url: "https://abc.public.blob.vercel-storage.com/covers/x.svg" },
      { ...cover, url: "javascript:alert(1)" },
      { ...cover, alt: "" },
      { ...cover, width: "2000" },
      { ...cover, onerror: "x" },
    ];
    for (const c of bad) {
      await assertFails(setDoc(doc(admin(), "posts/badcover"), { ...post, cover: c }));
    }
  });

  it("readers can't touch a cover", async () => {
    await assertFails(updateDoc(doc(voter(), "posts/p1"), { cover }));
  });
});

describe("voting", () => {
  it("a signed-in visitor can like, switch, and take back a vote", async () => {
    const db = voter();
    await assertSucceeds(vote(db, "voter-1", "like", { likes: 1 }));
    await assertSucceeds(vote(db, "voter-1", "dislike", { likes: -1, dislikes: 1 }));
    await assertSucceeds(vote(db, "voter-1", null, { dislikes: -1 }));
    const after = await getDoc(doc(db, "posts/p1"));
    if (after.get("likes") !== 3 || after.get("dislikes") !== 1) {
      throw new Error(`counts drifted: ${JSON.stringify(after.data())}`);
    }
  });

  it("can't vote twice or bump counters without a matching vote doc", async () => {
    const db = voter();
    await assertSucceeds(vote(db, "voter-1", "like", { likes: 1 }));
    // Already liked: liking again can't add another one.
    await assertFails(vote(db, "voter-1", "like", { likes: 1 }));
    // Bare counter changes, the old exploit.
    await assertFails(updateDoc(doc(db, "posts/p1"), { likes: increment(1) }));
    await assertFails(updateDoc(doc(db, "posts/p1"), { dislikes: increment(-1) }));
    // Vote doc without the counter, or the wrong counter.
    await assertFails(vote(voter("voter-2"), "voter-2", "like", {}));
    await assertFails(vote(voter("voter-2"), "voter-2", "like", { dislikes: 1 }));
    await assertFails(vote(voter("voter-2"), "voter-2", "like", { likes: 2 }));
  });

  it("the Voting component's transaction passes (read own vote, then write)", async () => {
    const db = modular(voter());
    const toggleLike = () =>
      runTransaction(db, async (tx) => {
        const ref = doc(db, "posts/p1/votes/voter-1");
        const liked = (await tx.get(ref)).get("value") === "like";
        if (liked) tx.delete(ref);
        else tx.set(ref, { value: "like" });
        tx.update(doc(db, "posts/p1"), { likes: increment(liked ? -1 : 1) });
      });
    await assertSucceeds(toggleLike());
    await assertSucceeds(toggleLike());
  });

  it("signed-out visitors can't vote, and nobody can vote as someone else", async () => {
    await assertFails(vote(anon(), "voter-1", "like", { likes: 1 }));
    await assertFails(vote(voter("voter-1"), "voter-2", "like", { likes: 1 }));
  });

  it("vote docs are private and can't carry extra fields", async () => {
    await assertSucceeds(vote(voter(), "voter-1", "like", { likes: 1 }));
    await assertSucceeds(getDoc(doc(voter(), "posts/p1/votes/voter-1")));
    await assertFails(getDoc(doc(voter("voter-2"), "posts/p1/votes/voter-1")));
    const db = modular(voter("voter-3"));
    const batch = writeBatch(db);
    batch.set(doc(db, "posts/p1/votes/voter-3"), { value: "like", weight: 100 });
    batch.update(doc(db, "posts/p1"), { likes: increment(1) });
    await assertFails(batch.commit());
  });
});

describe("drafts", () => {
  it("are invisible to everyone but admins", async () => {
    for (const db of [anon(), stranger()]) {
      await assertFails(getDoc(doc(db, "drafts/d1")));
      await assertFails(getDocs(collection(db, "drafts")));
      await assertFails(setDoc(doc(db, "drafts/x"), post));
    }
    await assertSucceeds(getDocs(collection(admin(), "drafts")));
    await assertSucceeds(setDoc(doc(admin(), "drafts/x"), post));
  });
});

describe("pages", () => {
  it("anyone can read, only admins can write", async () => {
    await assertSucceeds(getDoc(doc(anon(), "pages/about")));
    await assertFails(setDoc(doc(stranger(), "pages/about"), { content: "x" }));
    await assertSucceeds(setDoc(doc(admin(), "pages/about"), { content: "x" }));
  });
});

describe("notifications", () => {
  const signup = (email: string) => ({
    email,
    createdAt: serverTimestamp(),
    confirmed: false,
  });

  it("anyone can subscribe with a valid email", async () => {
    await assertSucceeds(
      addDoc(collection(anon(), "notifications"), signup("new@example.com"))
    );
  });

  it("rejects bad emails, extra fields and client-chosen timestamps", async () => {
    const col = collection(anon(), "notifications");
    await assertFails(addDoc(col, signup("not-an-email")));
    await assertFails(addDoc(col, { ...signup("a@b.co"), admin: true }));
    await assertFails(addDoc(col, { ...signup("a@b.co"), createdAt: new Date(0) }));
    // Can't skip the confirmation email by claiming to be confirmed already.
    await assertFails(addDoc(col, { ...signup("a@b.co"), confirmed: true }));
    await assertFails(addDoc(col, { email: "a@b.co", createdAt: serverTimestamp() }));
    await assertFails(addDoc(col, signup("Mixed@Example.com")));
  });

  it("subscriber list is admin-only", async () => {
    for (const db of [anon(), stranger()]) {
      await assertFails(getDocs(collection(db, "notifications")));
      await assertFails(deleteDoc(doc(db, "notifications/n1")));
    }
    await assertSucceeds(getDocs(collection(admin(), "notifications")));
  });
});
