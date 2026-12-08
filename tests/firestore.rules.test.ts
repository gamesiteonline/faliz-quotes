import { afterAll, afterEach, beforeAll, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { readFileSync } from "node:fs";

const PROJECT_ID = "demo-faliz-quotes";
const FINGERPRINT = "a".repeat(64);
const rulesSuite = process.env.FIRESTORE_RULES_EMULATOR === "1" ? describe : describe.skip;
let testEnv: RulesTestEnvironment | undefined;

function profileData(uid: string, email: string, username: string) {
  return {
    uid,
    email,
    displayName: username,
    photoURL: "",
    username,
    usernameLower: username,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

async function createUsernameClaim(uid: string, email: string, username: string) {
  const firestore = testEnv!.authenticatedContext(uid, {
    email,
    email_verified: true,
  }).firestore();
  const batch = writeBatch(firestore);
  batch.set(doc(firestore, "usernames", username), { uid, username });
  batch.set(doc(firestore, "users", uid), profileData(uid, email, username));
  await batch.commit();
}

async function seedPendingSubmission() {
  await testEnv!.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore();
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, "quoteSubmissions", "submission-1"), {
      uid: "author-1",
      text: "A quiet thought worth keeping.",
      author: "FALIZ",
      category: "Wisdom",
      fingerprint: FINGERPRINT,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    batch.set(doc(firestore, "quoteFingerprints", FINGERPRINT), {
      uid: "author-1",
      submissionId: "submission-1",
      fingerprint: FINGERPRINT,
    });
    await batch.commit();
  });
}

rulesSuite("Firestore access rules", () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: "127.0.0.1",
        port: 8080,
        rules: readFileSync("firestore.rules", "utf8"),
      },
    });
  });

  afterEach(async () => {
    await testEnv!.clearFirestore();
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  it("allows a verified user to claim an unused username atomically", async () => {
    await assertSucceeds(createUsernameClaim("user-1", "one@example.com", "quiet_writer"));
  });

  it("prevents a second account from taking an existing username", async () => {
    await createUsernameClaim("user-1", "one@example.com", "quiet_writer");
    await assertFails(createUsernameClaim("user-2", "two@example.com", "quiet_writer"));
  });

  it("allows verified users to submit pending quotes and reserves a unique fingerprint", async () => {
    const firestore = testEnv!.authenticatedContext("author-1", {
      email: "author@example.com",
      email_verified: true,
    }).firestore();
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, "quoteSubmissions", "submission-1"), {
      uid: "author-1",
      text: "A quiet thought worth keeping.",
      author: "FALIZ",
      category: "Wisdom",
      fingerprint: FINGERPRINT,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    batch.set(doc(firestore, "quoteFingerprints", FINGERPRINT), {
      uid: "author-1",
      submissionId: "submission-1",
      fingerprint: FINGERPRINT,
    });
    await assertSucceeds(batch.commit());

    const duplicate = writeBatch(firestore);
    duplicate.set(doc(firestore, "quoteSubmissions", "submission-2"), {
      uid: "author-1",
      text: "Another phrasing with the same fingerprint.",
      author: "FALIZ",
      category: "Wisdom",
      fingerprint: FINGERPRINT,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    duplicate.set(doc(firestore, "quoteFingerprints", FINGERPRINT), {
      uid: "author-1",
      submissionId: "submission-2",
      fingerprint: FINGERPRINT,
    });
    await assertFails(duplicate.commit());
  });

  it("rejects submissions from unverified email accounts", async () => {
    const firestore = testEnv!.authenticatedContext("author-1", {
      email: "author@example.com",
      email_verified: false,
    }).firestore();
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, "quoteSubmissions", "submission-1"), {
      uid: "author-1",
      text: "A quiet thought worth keeping.",
      author: "FALIZ",
      category: "Wisdom",
      fingerprint: FINGERPRINT,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    batch.set(doc(firestore, "quoteFingerprints", FINGERPRINT), {
      uid: "author-1",
      submissionId: "submission-1",
      fingerprint: FINGERPRINT,
    });
    await assertFails(batch.commit());
  });

  it("denies approval by any account except the verified specified email", async () => {
    await seedPendingSubmission();
    const firestore = testEnv!.authenticatedContext("author-2", {
      email: "someone@example.com",
      email_verified: true,
    }).firestore();
    await assertFails(updateDoc(doc(firestore, "quoteSubmissions", "submission-1"), {
      status: "approved",
      reviewedBy: "author-2",
      reviewedAt: serverTimestamp(),
    }));
  });

  it("allows the verified specified email to approve atomically and exposes approved quotes", async () => {
    await seedPendingSubmission();
    const firestore = testEnv!.authenticatedContext("moderator-1", {
      email: "12345678demox@gmail.com",
      email_verified: true,
    }).firestore();
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, "publicQuotes", FINGERPRINT), {
      text: "A quiet thought worth keeping.",
      author: "FALIZ",
      category: "Wisdom",
      status: "approved",
      sourceSubmissionId: "submission-1",
      fingerprint: FINGERPRINT,
      createdAt: new Date(),
    });
    batch.update(doc(firestore, "quoteSubmissions", "submission-1"), {
      status: "approved",
      reviewedBy: "moderator-1",
      reviewedAt: serverTimestamp(),
    });
    await assertSucceeds(batch.commit());

    const anonymousFirestore = testEnv!.unauthenticatedContext().firestore();
    const approved = query(
      collection(anonymousFirestore, "publicQuotes"),
      where("status", "==", "approved"),
    );
    await assertSucceeds(getDocs(approved));
  });

  it("does not expose a pending submission to another user", async () => {
    await seedPendingSubmission();
    const firestore = testEnv!.authenticatedContext("unrelated-user", {
      email: "reader@example.com",
      email_verified: true,
    }).firestore();
    await assertFails(getDoc(doc(firestore, "quoteSubmissions", "submission-1")));
  });
});
