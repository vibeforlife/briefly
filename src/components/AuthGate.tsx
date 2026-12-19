import { useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  type User,
} from "@firebase/auth";
import { auth } from "../firebase";

export function AuthGate({
  children,
}: {
  children: (uid: string) => ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState(
    () => sessionStorage.getItem("demo-briefly-email") || "",
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setReady(true);
      }),
    [],
  );
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  };
  const completing = isSignInWithEmailLink(auth, location.href);
  if (!ready) return <p>Checking session…</p>;
  if (user && !completing)
    return (
      <>
        <div
          style={{
            padding: 12,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>{user.email}</span>
          <button onClick={() => void run(() => signOut(auth))}>
            Sign out
          </button>
        </div>
        {message && <p role="alert">{message}</p>}
        {children(user.uid)}
      </>
    );
  return (
    <main className="signin">
      <h1>Briefly4U</h1>
      <strong>Local Firebase emulator</strong>
      <p>Your personal news briefing.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            if (completing) {
              await signInWithEmailLink(auth, email, location.href);
              sessionStorage.removeItem("demo-briefly-email");
              history.replaceState(null, "", location.pathname);
            } else {
              await sendSignInLinkToEmail(auth, email, {
                url: location.origin + location.pathname,
                handleCodeInApp: true,
              });
              sessionStorage.setItem("demo-briefly-email", email);
              setMessage("Check your email for the sign-in link.");
            }
          });
        }}
      >
        <label>
          Email{" "}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <button disabled={busy}>
          {completing ? "Complete sign-in" : "Send sign-in link"}
        </button>
      </form>
      {!completing && (
        <button
          disabled={busy}
          onClick={() =>
            void run(() => signInWithPopup(auth, new GoogleAuthProvider()))
          }
        >
          Continue with Google
        </button>
      )}
      <p role="status">{message}</p>
    </main>
  );
}
