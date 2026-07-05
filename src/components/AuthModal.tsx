import React, { useState } from "react";
import { auth } from "../lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  User,
} from "firebase/auth";
import { LogIn, LogOut, UserPlus, Key, Mail, Lock, X, AlertTriangle, CheckCircle } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export default function AuthModal({ isOpen, onClose, currentUser }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isReset, setIsReset] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (isReset) {
        await sendPasswordResetEmail(auth, email);
        setMessage("Password reset email sent! Check your inbox.");
      } else if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
        setMessage("Account created successfully!");
        setTimeout(() => onClose(), 1500);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        setMessage("Signed in successfully!");
        setTimeout(() => onClose(), 1000);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        setError("Invalid email or password.");
      } else if (err.code === "auth/email-already-in-use") {
        setError("This email is already in use.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else {
        setError(err.message || "An authentication error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await signOut(auth);
      setMessage("Signed out successfully.");
      setTimeout(() => onClose(), 1000);
    } catch (err: any) {
      setError(err.message || "Failed to sign out.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in">
      <div id="auth-modal-card" className="w-full max-w-md glass-card rounded-2xl shadow-2xl overflow-hidden transition-all duration-300 border border-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <h3 className="text-lg font-semibold text-slate-100 flex items-center gap-2 font-display">
            {currentUser ? (
              <>
                <LogIn className="w-5 h-5 text-indigo-400" />
                Account Profile
              </>
            ) : isReset ? (
              <>
                <Key className="w-5 h-5 text-indigo-400" />
                Reset Password
              </>
            ) : isSignUp ? (
              <>
                <UserPlus className="w-5 h-5 text-indigo-400" />
                Create Team Account
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5 text-indigo-400" />
                Sign In to Cloud
              </>
            )}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-950/20 border border-red-500/20 rounded-lg flex items-start gap-2.5 text-xs text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-lg flex items-start gap-2.5 text-xs text-indigo-300">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          )}

          {currentUser ? (
            <div className="space-y-4">
              <div className="p-4 bg-white/[0.02] rounded-lg border border-white/[0.05] space-y-2">
                <p className="text-xs text-slate-400">Logged in as:</p>
                <p className="text-sm font-semibold text-indigo-300 truncate">{currentUser.email}</p>
                <p className="text-xs text-slate-500">ID: {currentUser.uid}</p>
              </div>

              <div className="pt-2 flex justify-between gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 bg-white/5 hover:bg-white/10 border border-white/[0.07] rounded-lg transition-all cursor-pointer"
                >
                  Close Window
                </button>
                <button
                  onClick={handleSignOut}
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium text-white bg-red-600/80 hover:bg-red-600 border border-white/10 rounded-lg transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-450">Corporate Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-10 pr-4 py-2 text-sm glass-input rounded-lg text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 placeholder-slate-500"
                  />
                </div>
              </div>

              {!isReset && (
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-medium text-slate-450">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsReset(true);
                        setError("");
                        setMessage("");
                      }}
                      className="text-[11px] text-indigo-400 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2 text-sm glass-input rounded-lg text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 placeholder-slate-500"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600/80 hover:bg-indigo-600 disabled:bg-white/[0.02] text-white border border-white/10 font-medium text-sm rounded-lg transition-all cursor-pointer shadow-md mt-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : isReset ? (
                  "Send Reset Code"
                ) : isSignUp ? (
                  "Sign Up"
                ) : (
                  "Sign In"
                )}
              </button>

              <div className="pt-2 text-center text-xs text-slate-500">
                {isReset ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsReset(false);
                      setError("");
                      setMessage("");
                    }}
                    className="text-indigo-400 hover:underline font-medium cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                ) : isSignUp ? (
                  <>
                    Already have a collaborator account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setIsSignUp(false);
                        setError("");
                        setMessage("");
                      }}
                      className="text-indigo-400 hover:underline font-medium cursor-pointer"
                    >
                      Sign In
                    </button>
                  </>
                ) : (
                  <>
                    New team member?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setIsSignUp(true);
                        setError("");
                        setMessage("");
                      }}
                      className="text-indigo-400 hover:underline font-medium cursor-pointer"
                    >
                      Create Account
                    </button>
                  </>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
