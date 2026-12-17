"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  onIdTokenChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

// Admins carry an `admin: true` custom claim (set with
// functions/scripts/set-admin.mjs). firestore.rules checks the same claim and
// is what actually enforces access; this only decides what the UI shows.
export async function isAdminUser(user: User | null): Promise<boolean> {
  if (!user || user.isAnonymous) return false;
  const { claims } = await user.getIdTokenResult();
  return claims.admin === true;
}

// Voting needs a signed-in user so firestore.rules can allow one vote each.
// Readers never see a login: they get an anonymous account on their first vote.
export async function ensureVoter(): Promise<User> {
  return auth.currentUser ?? (await signInAnonymously(auth)).user;
}

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signInWithGoogle: () => Promise<User>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // onIdTokenChanged (not onAuthStateChanged) so a newly granted claim shows
    // up as soon as the token refreshes.
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      const admin = await isAdminUser(user).catch(() => false);
      setUser(user);
      setIsAdmin(admin);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const withLoading = async <T,>(action: () => Promise<T>): Promise<T> => {
    setLoading(true);
    try {
      return await action();
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const signIn = (email: string, password: string) =>
    withLoading(async () => {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      return user;
    });

  const signInWithGoogle = () =>
    withLoading(async () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const { user } = await signInWithPopup(auth, provider);
      return user;
    });

  const signOut = () => withLoading(() => firebaseSignOut(auth));

  const value = {
    user,
    isAdmin,
    loading,
    signIn,
    signInWithGoogle,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
