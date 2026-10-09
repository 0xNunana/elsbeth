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
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

// Must be one of the UIDs listed in isAdmin() in firestore.rules.
const ADMIN_UID = "k8YHtjSpl8MG0OzeFV1GBKxgPKD2";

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
const admin = () => env.authenticatedContext(ADMIN_UID).firestore();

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
    await setDoc(doc(db, "notifications/n1"), { email: "reader@example.com" });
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

  it("anyone can vote by one", async () => {
    await assertSucceeds(updateDoc(doc(anon(), "posts/p1"), { likes: increment(1) }));
    await assertSucceeds(
      updateDoc(doc(anon(), "posts/p1"), {
        likes: increment(-1),
        dislikes: increment(1),
      })
    );
  });

  it("votes can't jump, go negative, or touch other fields", async () => {
    const ref = doc(anon(), "posts/p1");
    await assertFails(updateDoc(ref, { likes: increment(5) }));
    await assertFails(updateDoc(ref, { dislikes: increment(-2) }));
    await assertFails(updateDoc(ref, { likes: increment(1), title: "Hacked" }));
    await env.withSecurityRulesDisabled((ctx) =>
      updateDoc(doc(ctx.firestore(), "posts/p1"), { dislikes: 0 })
    );
    await assertFails(updateDoc(ref, { dislikes: increment(-1) }));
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
  const signup = (email: string) => ({ email, createdAt: serverTimestamp() });

  it("anyone can subscribe with a valid email", async () => {
    await assertSucceeds(
      addDoc(collection(anon(), "notifications"), signup("new@example.com"))
    );
  });

  it("rejects bad emails, extra fields and client-chosen timestamps", async () => {
    const col = collection(anon(), "notifications");
    await assertFails(addDoc(col, signup("not-an-email")));
    await assertFails(addDoc(col, { ...signup("a@b.co"), admin: true }));
    await assertFails(addDoc(col, { email: "a@b.co", createdAt: new Date(0) }));
  });

  it("subscriber list is admin-only", async () => {
    for (const db of [anon(), stranger()]) {
      await assertFails(getDocs(collection(db, "notifications")));
      await assertFails(deleteDoc(doc(db, "notifications/n1")));
    }
    await assertSucceeds(getDocs(collection(admin(), "notifications")));
  });
});
