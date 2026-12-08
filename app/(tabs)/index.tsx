import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { onAuthStateChanged, reload, type User } from "firebase/auth";
import * as Clipboard from "expo-clipboard";
import { ScreenContainer } from "@/components/screen-container";
import { categories, getDailyQuote, quotes, type Quote } from "@/lib/quotes";
import { auth } from "@/lib/firebase";
import {
  APPROVER_EMAIL,
  getUserProfile,
  isModerator,
  registerWithEmail,
  saveUserProfile,
  sendPasswordReset,
  sendVerificationEmail,
  signInWithEmail,
  signOutFirebase,
  type UserProfile,
} from "@/lib/firebase-auth";
import { signInWithGoogle, signOutGoogleProvider } from "@/lib/firebase-google-sign-in";
import {
  createQuoteSubmission,
  getPendingSubmissions,
  listenApprovedQuotes,
  reviewSubmission,
  type SubmittedQuote,
} from "@/lib/firebase-quotes";
import { normalizeQuoteText } from "@/lib/quote-utils";

const C = {
  bg: "#0B102B",
  glass: "rgba(255,255,255,.085)",
  line: "rgba(222,225,255,.18)",
  ink: "#F5F3FF",
  muted: "#B2B7D4",
  lilac: "#A99BFF",
  teal: "#8BE0E0",
  danger: "#F7A9B7",
};

type Page = "home" | "discover" | "submit" | "profile" | "moderation";

function QuoteCard({
  quote,
  featured,
  copy,
  share,
}: {
  quote: Quote;
  featured?: boolean;
  copy: (quote: Quote) => void;
  share: (quote: Quote) => void;
}) {
  return (
    <View style={[styles.card, featured && styles.featured]}>
      <View style={styles.row}>
        <Text style={styles.kicker}>{quote.category.toUpperCase()}</Text>
        <Text style={styles.mark}>“</Text>
      </View>
      <Text style={[styles.quote, featured && styles.bigQuote]}>{quote.text}</Text>
      <View style={styles.row}>
        <Text style={styles.muted}>— {quote.author}</Text>
        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={() => copy(quote)}>
            <Text style={styles.action}>▢ Copy</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => share(quote)}>
            <Text style={styles.action}>↗ Share</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Field({
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  autoCapitalize = "sentences",
  multiline,
  maxLength,
  keyboardType,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  maxLength?: number;
  keyboardType?: "default" | "email-address";
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#8990B2"
      secureTextEntry={secureTextEntry}
      autoCapitalize={autoCapitalize}
      autoCorrect={!secureTextEntry}
      keyboardType={keyboardType}
      multiline={multiline}
      maxLength={maxLength}
      style={[styles.input, multiline && styles.multilineInput]}
    />
  );
}

export default function HomeScreen() {
  const [page, setPage] = useState<Page>("home");
  const [category, setCategory] = useState("All");
  const [queryText, setQueryText] = useState("");
  const [notice, setNotice] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [communityQuotes, setCommunityQuotes] = useState<Quote[]>([]);
  const [pendingQuotes, setPendingQuotes] = useState<SubmittedQuote[]>([]);
  const [busy, setBusy] = useState(false);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [reviewingId, setReviewingId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [registerMode, setRegisterMode] = useState(false);
  const [submissionText, setSubmissionText] = useState("");
  const [submissionAuthor, setSubmissionAuthor] = useState("");
  const [submissionCategory, setSubmissionCategory] = useState(
    categories.find((item) => item !== "All") ?? "Wisdom",
  );

  const moderator = isModerator(user);
  const catalogCategories = useMemo(() => {
    const values = [...categories.filter((item) => item !== "All"), ...communityQuotes.map((item) => item.category)];
    return ["All", ...Array.from(new Set(values))];
  }, [communityQuotes]);
  const catalog = useMemo(() => {
    const seen = new Set(quotes.map((item) => normalizeQuoteText(item.text)));
    const uniqueCommunity = communityQuotes.filter((item) => {
      const key = normalizeQuoteText(item.text);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return [...quotes, ...uniqueCommunity];
  }, [communityQuotes]);
  const shownQuotes = useMemo(
    () => catalog.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesSearch = `${item.text} ${item.author} ${item.category}`
        .toLocaleLowerCase("en-US")
        .includes(queryText.toLocaleLowerCase("en-US"));
      return matchesCategory && matchesSearch;
    }),
    [catalog, category, queryText],
  );

  const notify = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(""), 2400);
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setProfile(null);
        setUsername("");
        setDisplayName("");
        return;
      }
      setEmail(currentUser.email ?? "");
      setDisplayName(currentUser.displayName ?? "");
      try {
        const currentProfile = await getUserProfile(currentUser.uid);
        setProfile(currentProfile);
        setUsername(currentProfile?.username ?? "");
        setDisplayName(currentProfile?.displayName ?? currentUser.displayName ?? "");
      } catch {
        setProfile(null);
      }
    });
  }, []);

  useEffect(() => {
    return listenApprovedQuotes(
      setCommunityQuotes,
      () => notify("Community quotes are temporarily unavailable."),
    );
  }, []);

  useEffect(() => {
    if (page !== "moderation" || !moderator) return;
    let active = true;
    setPendingLoading(true);
    getPendingSubmissions()
      .then((items) => {
        if (active) setPendingQuotes(items);
      })
      .catch(() => {
        if (active) notify("Pending submissions could not be loaded.");
      })
      .finally(() => {
        if (active) setPendingLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, moderator]);

  const copy = async (quote: Quote) => {
    try {
      await Clipboard.setStringAsync(`“${quote.text}” — ${quote.author}`);
      notify("Copied to clipboard");
    } catch {
      notify("Clipboard unavailable");
    }
  };

  const share = async (quote: Quote) => {
    try {
      await Share.share({ message: `“${quote.text}” — ${quote.author}` });
    } catch {
      notify("Sharing unavailable");
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    try {
      const credential = await signInWithGoogle();
      const currentProfile = await getUserProfile(credential.user.uid);
      setProfile(currentProfile);
      setUsername(currentProfile?.username ?? "");
      setDisplayName(currentProfile?.displayName ?? credential.user.displayName ?? "");
      setPage(currentProfile?.username ? "home" : "profile");
      notify(currentProfile?.username ? "Signed in with Google" : "Choose your unique username to finish setup");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Google sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async () => {
    setBusy(true);
    try {
      const signedInUser = await signInWithEmail(email, password);
      const currentProfile = await getUserProfile(signedInUser.uid);
      setProfile(currentProfile);
      setUsername(currentProfile?.username ?? "");
      setDisplayName(currentProfile?.displayName ?? signedInUser.displayName ?? "");
      setPage(currentProfile?.username ? "home" : "profile");
      notify("Signed in");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Email sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    setBusy(true);
    try {
      const created = await registerWithEmail(email, password, username);
      const currentProfile = await getUserProfile(created.uid);
      setProfile(currentProfile);
      setUsername(currentProfile?.username ?? username);
      setDisplayName(currentProfile?.displayName ?? username);
      setPage("profile");
      notify("Account created. Check your email to verify it.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Account creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const saved = await saveUserProfile(user, username, displayName);
      setProfile(saved);
      notify("Profile saved");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await sendVerificationEmail(user);
      notify("Verification email sent");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Verification email could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await reload(user);
      setUser(auth.currentUser);
      notify(auth.currentUser?.emailVerified ? "Email verified" : "Email is not verified yet");
    } catch {
      notify("Verification status could not be refreshed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      try {
        await signOutGoogleProvider();
      } catch {
        // The Firebase session is still cleared even if the Google provider has no cached account.
      }
      await signOutFirebase();
      setPage("home");
      notify("Signed out");
    } catch {
      notify("Sign-out failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      await sendPasswordReset(email);
      notify("If the account exists, a password reset email is on its way.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Password reset could not be sent.");
    }
  };

  const handleSubmission = async () => {
    if (!user) {
      setPage("profile");
      notify("Sign in before submitting a quote.");
      return;
    }
    if (!profile?.username) {
      setPage("profile");
      notify("Save a unique username before submitting a quote.");
      return;
    }
    if (!user.emailVerified) {
      notify("Verify your email before submitting a quote.");
      return;
    }
    setBusy(true);
    try {
      await createQuoteSubmission({
        uid: user.uid,
        text: submissionText,
        author: submissionAuthor,
        category: submissionCategory,
      });
      setSubmissionText("");
      setSubmissionAuthor("");
      setPage("home");
      notify("Quote submitted for review");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Quote submission failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleReview = async (item: SubmittedQuote, decision: "approved" | "rejected") => {
    if (!user || !moderator) return;
    setReviewingId(item.id);
    try {
      await reviewSubmission(user, item.id, decision);
      setPendingQuotes((current) => current.filter((quote) => quote.id !== item.id));
      notify(decision === "approved" ? "Quote approved and published" : "Quote rejected");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Review action failed.");
    } finally {
      setReviewingId("");
    }
  };

  const pageTitle = {
    home: "Let a good thought\nfind you.",
    discover: "Find your words.",
    submit: "Share a line.",
    profile: "Your profile.",
    moderation: "Review the queue.",
  }[page];
  const pageKicker = {
    home: "A LITTLE CLARITY FOR TODAY",
    discover: "A LIBRARY OF LITTLE LIGHTS",
    submit: "ADD TO THE COMMONPLACE",
    profile: "YOUR QUIET CORNER",
    moderation: "PRIVATE MODERATION",
  }[page];

  return (
    <ScreenContainer style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.cloud} />
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logo}><Text style={styles.logoMark}>❝</Text></View>
            <View>
              <Text style={styles.brand}>FALIZ <Text style={{ color: C.lilac }}>QUOTES</Text></Text>
              <Text style={styles.brandSub}>WORDS FOR YOUR EVERYDAY</Text>
            </View>
          </View>
          <Pressable style={styles.avatar} onPress={() => setPage("profile")} accessibilityLabel="Open profile">
            <Text style={styles.avatarText}>{user?.displayName?.[0]?.toUpperCase() ?? "✦"}</Text>
          </Pressable>
        </View>

        <Text style={styles.kicker}>{pageKicker}</Text>
        <Text style={styles.title}>{pageTitle}</Text>

        {page === "home" && (
          <>
            <View style={[styles.row, styles.sectionRow]}>
              <Text style={styles.section}>Today’s note</Text>
              <Text style={styles.muted}>{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</Text>
            </View>
            <QuoteCard quote={getDailyQuote()} featured copy={copy} share={share} />
            <View style={[styles.row, styles.sectionRow]}>
              <Text style={styles.section}>Take a moment</Text>
              <Pressable onPress={() => setPage("submit")}><Text style={styles.action}>Share a quote →</Text></Pressable>
            </View>
            <HorizontalCategories value={category} items={catalogCategories} onSelect={setCategory} />
            {shownQuotes.map((item) => <QuoteCard key={item.id} quote={item} copy={copy} share={share} />)}
            <Text style={styles.note}>The starter collection is small and curated. Approved community quotes appear here; the one-million-quote library is still a growth goal.</Text>
          </>
        )}

        {page === "discover" && (
          <>
            <View style={styles.search}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                value={queryText}
                onChangeText={setQueryText}
                placeholder="Search words, authors, or themes"
                placeholderTextColor="#8990B2"
                style={styles.searchInput}
              />
            </View>
            <HorizontalCategories value={category} items={catalogCategories} onSelect={setCategory} />
            {shownQuotes.map((item) => <QuoteCard key={item.id} quote={item} copy={copy} share={share} />)}
            {shownQuotes.length === 0 && <Text style={styles.note}>No quotes match this search yet.</Text>}
            <Text style={styles.note}>Approved community quotes join the curated starter collection. This is not yet a one-million-quote catalog.</Text>
          </>
        )}

        {page === "profile" && (
          <View style={[styles.card, styles.profileCard]}>
            <Text style={styles.profileTitle}>{user ? `Hello, ${profile?.displayName || user.displayName || "there"}` : "Make this space yours"}</Text>
            {!user ? (
              <>
                <Text style={styles.muted}>Sign in with Google or your email to save a profile and submit quotes.</Text>
                <Field value={email} onChangeText={setEmail} placeholder="Email address" autoCapitalize="none" keyboardType="email-address" />
                {registerMode && <Field value={username} onChangeText={setUsername} placeholder="Unique username (3–20 characters)" autoCapitalize="none" maxLength={20} />}
                <Field value={password} onChangeText={setPassword} placeholder="Password (at least 8 characters)" secureTextEntry autoCapitalize="none" />
                <Pressable style={styles.signButton} disabled={busy} onPress={() => void (registerMode ? handleRegister() : handleEmailSignIn())}>
                  <Text style={styles.signButtonText}>{busy ? "Please wait…" : registerMode ? "Create account" : "Sign in with email"}</Text>
                </Pressable>
                <Pressable style={styles.secondaryButton} disabled={busy} onPress={() => void handleGoogleSignIn()}>
                  <Text style={styles.secondaryButtonText}>{busy ? "Connecting…" : "Continue with Google"}</Text>
                </Pressable>
                {!registerMode && <Pressable style={styles.inlineButton} onPress={() => void handlePasswordReset()}><Text style={styles.action}>Forgot password?</Text></Pressable>}
                <Pressable style={styles.inlineButton} onPress={() => setRegisterMode((current) => !current)}>
                  <Text style={styles.muted}>{registerMode ? "Already have an account? Sign in" : "New here? Create an account"}</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.muted}>{user.email ?? "Signed in with Google"}</Text>
                <Text style={[styles.smallLabel, { marginTop: 18 }]}>DISPLAY NAME</Text>
                <Field value={displayName} onChangeText={setDisplayName} placeholder="Display name" maxLength={60} />
                <Text style={styles.smallLabel}>UNIQUE USERNAME</Text>
                <Field value={username} onChangeText={setUsername} placeholder="3–20 letters, numbers, or underscores" autoCapitalize="none" maxLength={20} />
                <Pressable style={styles.signButton} disabled={busy} onPress={() => void handleProfileSave()}>
                  <Text style={styles.signButtonText}>{busy ? "Saving…" : "Save profile"}</Text>
                </Pressable>
                {user.email && !user.emailVerified && (
                  <View style={styles.verificationPanel}>
                    <Text style={styles.muted}>Verify your email to submit quotes. The moderator account must also be verified.</Text>
                    <Pressable style={styles.secondaryButton} disabled={busy} onPress={() => void handleVerifyEmail()}><Text style={styles.secondaryButtonText}>Send verification email</Text></Pressable>
                    <Pressable style={styles.inlineButton} disabled={busy} onPress={() => void handleRefreshVerification()}><Text style={styles.action}>I verified it — refresh status</Text></Pressable>
                  </View>
                )}
                {moderator && <Text style={styles.adminBadge}>Moderator access is active for {APPROVER_EMAIL}</Text>}
                <Pressable style={styles.secondaryButton} disabled={busy} onPress={() => void handleSignOut()}><Text style={styles.secondaryButtonText}>{busy ? "Signing out…" : "Sign out"}</Text></Pressable>
              </>
            )}
          </View>
        )}

        {page === "submit" && (
          <View style={styles.card}>
            {!user ? (
              <>
                <Text style={styles.muted}>Sign in to send a quote to the review queue.</Text>
                <Pressable style={styles.signButton} onPress={() => setPage("profile")}><Text style={styles.signButtonText}>Open sign-in</Text></Pressable>
              </>
            ) : !profile?.username ? (
              <>
                <Text style={styles.muted}>Choose and save a unique username before submitting.</Text>
                <Pressable style={styles.signButton} onPress={() => setPage("profile")}><Text style={styles.signButtonText}>Finish your profile</Text></Pressable>
              </>
            ) : !user.emailVerified ? (
              <>
                <Text style={styles.muted}>Verify your email before submitting quotes.</Text>
                <Pressable style={styles.signButton} disabled={busy} onPress={() => void handleVerifyEmail()}><Text style={styles.signButtonText}>Send verification email</Text></Pressable>
                <Pressable style={styles.inlineButton} disabled={busy} onPress={() => void handleRefreshVerification()}><Text style={styles.action}>I verified it — refresh status</Text></Pressable>
              </>
            ) : (
              <>
                <Text style={styles.muted}>Submissions stay private until the moderator reviews them.</Text>
                <Text style={[styles.smallLabel, { marginTop: 14 }]}>QUOTE</Text>
                <Field value={submissionText} onChangeText={setSubmissionText} placeholder="Write the quote" multiline maxLength={500} />
                <Text style={styles.muted}>{submissionText.length}/500 characters</Text>
                <Text style={styles.smallLabel}>AUTHOR</Text>
                <Field value={submissionAuthor} onChangeText={setSubmissionAuthor} placeholder="Author or source" maxLength={80} />
                <Text style={styles.smallLabel}>CATEGORY</Text>
                <HorizontalCategories value={submissionCategory} items={catalogCategories.filter((item) => item !== "All")} onSelect={setSubmissionCategory} />
                <Pressable style={styles.signButton} disabled={busy} onPress={() => void handleSubmission()}><Text style={styles.signButtonText}>{busy ? "Submitting…" : "Send for review"}</Text></Pressable>
              </>
            )}
          </View>
        )}

        {page === "moderation" && moderator && (
          <View>
            <View style={styles.card}>
              <Text style={styles.profileTitle}>Pending quotes</Text>
              <Text style={styles.muted}>Only the verified {APPROVER_EMAIL} account can approve or reject a submission.</Text>
            </View>
            {pendingLoading ? <ActivityIndicator color={C.lilac} style={{ marginVertical: 24 }} /> : null}
            {!pendingLoading && pendingQuotes.length === 0 && <Text style={styles.note}>No pending quotes right now.</Text>}
            {pendingQuotes.map((item) => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.kicker}>{item.category.toUpperCase()}</Text>
                <Text style={styles.quote}>{item.text}</Text>
                <Text style={styles.muted}>— {item.author}</Text>
                <View style={[styles.row, { marginTop: 18 }]}>
                  <Pressable style={[styles.reviewButton, styles.rejectButton]} disabled={Boolean(reviewingId)} onPress={() => void handleReview(item, "rejected")}>
                    <Text style={styles.reviewText}>{reviewingId === item.id ? "Saving…" : "Reject"}</Text>
                  </Pressable>
                  <Pressable style={[styles.reviewButton, styles.approveButton]} disabled={Boolean(reviewingId)} onPress={() => void handleReview(item, "approved")}>
                    <Text style={styles.approveText}>{reviewingId === item.id ? "Saving…" : "Approve"}</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {notice ? <View style={styles.toast}><Text style={styles.toastText}>{notice}</Text></View> : null}
      <View style={styles.nav}>
        {([
          { id: "home" as const, label: "Home", icon: "⌂" },
          { id: "discover" as const, label: "Discover", icon: "⌕" },
          { id: "submit" as const, label: "Submit", icon: "+" },
          { id: "profile" as const, label: "Profile", icon: "◉" },
          ...(moderator ? [{ id: "moderation" as const, label: "Review", icon: "✓" }] : []),
        ]).map((item) => (
          <Pressable key={item.id} onPress={() => setPage(item.id)} style={styles.navItem} accessibilityRole="button">
            <Text style={[styles.navIcon, page === item.id && styles.navActive]}>{item.icon}</Text>
            <Text style={[styles.navLabel, page === item.id && styles.navLabelActive]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </ScreenContainer>
  );
}

function HorizontalCategories({
  value,
  items,
  onSelect,
}: {
  value: string;
  items: string[];
  onSelect: (value: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipList}>
      {items.map((item) => (
        <Pressable key={item} onPress={() => onSelect(item)} style={[styles.chip, value === item && styles.chipOn]}>
          <Text style={[styles.chipText, value === item && styles.chipTextOn]}>{item}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  cloud: { position: "absolute", width: 250, height: 180, borderRadius: 100, backgroundColor: "rgba(99,113,201,.15)", top: -90, right: -90 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 28 },
  brandRow: { flexDirection: "row", alignItems: "center" },
  logo: { width: 42, height: 42, borderRadius: 15, backgroundColor: "rgba(169,155,255,.18)", borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", marginRight: 10 },
  logoMark: { fontSize: 22, color: C.lilac },
  brand: { color: C.ink, fontSize: 15, fontWeight: "800", letterSpacing: 1 },
  brandSub: { color: C.muted, fontSize: 8, letterSpacing: 1.5, marginTop: 3 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.glass, borderColor: C.line, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  avatarText: { color: C.lilac, fontSize: 18 },
  kicker: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5, color: C.teal, marginBottom: 8 },
  title: { fontSize: 30, lineHeight: 37, fontWeight: "600", color: C.ink, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  sectionRow: { marginTop: 18, marginBottom: 10 },
  card: { padding: 17, marginBottom: 11, borderRadius: 22, backgroundColor: C.glass, borderWidth: 1, borderColor: C.line },
  featured: { padding: 20, backgroundColor: "rgba(116,113,184,.20)", borderColor: "rgba(190,183,255,.36)" },
  mark: { fontSize: 32, color: C.lilac },
  quote: { fontSize: 17, lineHeight: 26, color: C.ink, fontWeight: "500", marginTop: 4, marginBottom: 14 },
  bigQuote: { fontSize: 21, lineHeight: 31 },
  muted: { fontSize: 11, lineHeight: 17, color: C.muted },
  action: { fontSize: 11, color: C.lilac, paddingLeft: 8 },
  section: { fontSize: 16, fontWeight: "700", color: C.ink },
  chipList: { paddingBottom: 14, paddingTop: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: "rgba(255,255,255,.04)", marginRight: 8 },
  chipOn: { backgroundColor: C.lilac, borderColor: C.lilac },
  chipText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  chipTextOn: { color: C.bg },
  search: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: C.glass, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, marginTop: 14, marginBottom: 12 },
  searchIcon: { color: C.lilac, fontSize: 20 },
  searchInput: { color: C.ink, flex: 1, paddingVertical: 12 },
  note: { fontSize: 10, lineHeight: 16, color: "#858BAE", textAlign: "center", marginTop: 9, marginBottom: 16 },
  profileCard: { alignItems: "stretch", marginTop: 12 },
  profileTitle: { fontSize: 21, fontWeight: "700", color: C.ink, marginTop: 2, marginBottom: 8 },
  input: { color: C.ink, backgroundColor: "rgba(255,255,255,.045)", borderRadius: 13, borderWidth: 1, borderColor: C.line, paddingHorizontal: 13, paddingVertical: 12, marginTop: 10 },
  multilineInput: { minHeight: 116, textAlignVertical: "top" },
  smallLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 1.2, color: C.teal, marginTop: 14 },
  signButton: { width: "100%", padding: 15, alignItems: "center", borderRadius: 14, backgroundColor: C.lilac, marginTop: 14 },
  signButtonText: { color: C.bg, fontWeight: "800", fontSize: 13 },
  secondaryButton: { width: "100%", padding: 14, alignItems: "center", borderRadius: 14, backgroundColor: "rgba(255,255,255,.10)", borderWidth: 1, borderColor: C.line, marginTop: 10 },
  secondaryButtonText: { color: C.ink, fontWeight: "700", fontSize: 12 },
  inlineButton: { alignSelf: "center", paddingVertical: 12 },
  verificationPanel: { marginTop: 14, padding: 13, borderRadius: 14, backgroundColor: "rgba(139,224,224,.08)", borderWidth: 1, borderColor: "rgba(139,224,224,.18)" },
  adminBadge: { color: C.teal, fontSize: 11, lineHeight: 16, textAlign: "center", marginTop: 18 },
  reviewButton: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 13, borderWidth: 1 },
  rejectButton: { borderColor: "rgba(247,169,183,.38)", backgroundColor: "rgba(247,169,183,.08)" },
  approveButton: { borderColor: "rgba(139,224,224,.42)", backgroundColor: "rgba(139,224,224,.14)" },
  reviewText: { color: C.danger, fontWeight: "700" },
  approveText: { color: C.teal, fontWeight: "800" },
  nav: { flexDirection: "row", justifyContent: "space-around", paddingTop: 9, paddingBottom: Platform.OS === "web" ? 10 : 16, backgroundColor: "rgba(14,19,47,.96)", borderTopWidth: 1, borderTopColor: "rgba(222,225,255,.12)" },
  navItem: { alignItems: "center", gap: 3, minWidth: 55 },
  navIcon: { fontSize: 19, color: "#7C83A8" },
  navActive: { color: C.lilac },
  navLabel: { fontSize: 9, color: "#7C83A8" },
  navLabelActive: { color: C.ink },
  toast: { position: "absolute", bottom: 72, alignSelf: "center", maxWidth: "92%", paddingHorizontal: 14, paddingVertical: 11, borderRadius: 22, backgroundColor: "#262F56", borderColor: C.line, borderWidth: 1 },
  toastText: { color: C.ink, fontSize: 12, textAlign: "center" },
});
