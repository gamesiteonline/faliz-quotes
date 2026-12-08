import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Timestamp,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import type { Quote } from "@/lib/quotes";
import { auth, db } from "@/lib/firebase";
import { fingerprintQuote } from "@/lib/quote-utils";
import { isModerator } from "@/lib/firebase-auth";

export type SubmittedQuote = Quote & {
  uid: string;
  status: "pending" | "approved" | "rejected";
  fingerprint: string;
  createdAt?: Timestamp;
};

export function listenApprovedQuotes(
  onQuotes: (quotes: Quote[]) => void,
  onError: (error: Error) => void,
): () => void {
  const approvedQuery = query(
    collection(db, "publicQuotes"),
    where("status", "==", "approved"),
    orderBy("createdAt", "desc"),
    limit(100),
  );
  return onSnapshot(
    approvedQuery,
    (snapshot) => {
      onQuotes(
        snapshot.docs.map((item) => {
          const data = item.data();
          return {
            id: item.id,
            text: String(data.text ?? ""),
            author: String(data.author ?? "Unknown"),
            category: String(data.category ?? "Wisdom"),
          };
        }),
      );
    },
    (error) => onError(error),
  );
}

export async function createQuoteSubmission(input: {
  uid: string;
  text: string;
  author: string;
  category: string;
}): Promise<void> {
  const text = input.text.trim();
  const author = input.author.trim();
  const category = input.category.trim();
  if (text.length < 5 || text.length > 500) {
    throw new Error("Quote text must be between 5 and 500 characters.");
  }
  if (author.length < 1 || author.length > 80) {
    throw new Error("Author must be between 1 and 80 characters.");
  }
  if (category.length < 2 || category.length > 40) {
    throw new Error("Choose a category between 2 and 40 characters.");
  }
  if (!auth.currentUser || auth.currentUser.uid !== input.uid) {
    throw new Error("Sign in again before submitting a quote.");
  }
  if (!auth.currentUser.emailVerified) {
    throw new Error("Verify your email before submitting a quote.");
  }

  const fingerprint = await fingerprintQuote(text);
  const submissionRef = doc(collection(db, "quoteSubmissions"));
  const fingerprintRef = doc(db, "quoteFingerprints", fingerprint);

  await runTransaction(db, async (transaction) => {
    const fingerprintClaim = await transaction.get(fingerprintRef);
    if (fingerprintClaim.exists()) {
      throw new Error("This quote has already been submitted or approved.");
    }
    transaction.set(submissionRef, {
      uid: input.uid,
      text,
      author,
      category,
      fingerprint,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    transaction.set(fingerprintRef, {
      uid: input.uid,
      submissionId: submissionRef.id,
      fingerprint,
    });
  });
}

export async function getPendingSubmissions(): Promise<SubmittedQuote[]> {
  const currentUser = auth.currentUser;
  if (!isModerator(currentUser)) {
    throw new Error("Only the verified moderator can review submissions.");
  }
  const pendingQuery = query(
    collection(db, "quoteSubmissions"),
    where("status", "==", "pending"),
    orderBy("createdAt", "asc"),
    limit(100),
  );
  const { getDocs } = await import("firebase/firestore");
  const snapshot = await getDocs(pendingQuery);
  return snapshot.docs.map((item) => {
    const data = item.data();
    return {
      id: item.id,
      uid: String(data.uid ?? ""),
      text: String(data.text ?? ""),
      author: String(data.author ?? "Unknown"),
      category: String(data.category ?? "Wisdom"),
      status: data.status,
      fingerprint: String(data.fingerprint ?? ""),
      createdAt: data.createdAt,
    };
  });
}

export async function reviewSubmission(
  moderator: User,
  submissionId: string,
  decision: "approved" | "rejected",
): Promise<void> {
  if (!isModerator(moderator)) {
    throw new Error("Only the verified moderator can approve or reject quotes.");
  }

  const submissionRef = doc(db, "quoteSubmissions", submissionId);
  const initial = await import("firebase/firestore").then(({ getDoc }) => getDoc(submissionRef));
  if (!initial.exists()) throw new Error("This submission no longer exists.");
  const initialData = initial.data();
  const canonicalFingerprint = await fingerprintQuote(String(initialData.text ?? ""));
  const storedFingerprint = String(initialData.fingerprint ?? "");
  const claimFingerprint = decision === "approved" ? canonicalFingerprint : storedFingerprint;
  const claimRef = doc(db, "quoteFingerprints", claimFingerprint);
  const publicQuoteRef = doc(db, "publicQuotes", canonicalFingerprint);

  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(submissionRef);
    const claim = await transaction.get(claimRef);
    const published = decision === "approved"
      ? await transaction.get(publicQuoteRef)
      : null;

    if (!current.exists()) throw new Error("This submission no longer exists.");
    const data = current.data();
    if (data.status !== "pending") throw new Error("This quote has already been reviewed.");
    if (decision === "approved") {
      if (storedFingerprint !== canonicalFingerprint) {
        throw new Error("The submission fingerprint is invalid; reject it and ask the user to resubmit.");
      }
      if (!claim.exists() || claim.data().submissionId !== submissionId) {
        throw new Error("The unique quote claim is missing or belongs to another submission.");
      }
      if (published?.exists()) {
        throw new Error("This quote is already in the approved library.");
      }
      transaction.set(publicQuoteRef, {
        text: String(data.text),
        author: String(data.author),
        category: String(data.category),
        status: "approved",
        sourceSubmissionId: submissionId,
        fingerprint: canonicalFingerprint,
        createdAt: data.createdAt,
      });
    } else if (claim.exists() && claim.data().submissionId !== submissionId) {
      throw new Error("The fingerprint claim belongs to another submission.");
    }

    transaction.update(submissionRef, {
      status: decision,
      reviewedBy: moderator.uid,
      reviewedAt: serverTimestamp(),
    });
    if (decision === "rejected" && claim.exists()) {
      transaction.delete(claimRef);
    }
  });
}
