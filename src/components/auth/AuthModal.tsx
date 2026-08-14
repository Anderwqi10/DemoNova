import React, { useState } from "react";
import { pgLogin, saveSession, PgUser } from "../../services/pg.api.service";

export default function AuthModal({
  onClose,
  onAuth,
}: {
  onClose: () => void;
  onAuth: (user: PgUser) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await pgLogin(username, password);
      if (res.success) {
        saveSession(res.data.token, res.data.user);
        onAuth(res.data.user);
        onClose();
      } else {
        setError(res.msg || "Unknown error");
      }
    } catch {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-[#080818] border border-indigo-900/50 rounded-2xl p-8 w-full max-w-sm shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-slate-100 font-bold text-xl">Sign in</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 transition-all text-lg">✕</button>
        </div>
        <p className="text-slate-500 text-xs mb-6">
          Demo account: <span className="text-slate-300">nova-demo-user</span> / <span className="text-slate-300">nova2026</span>
        </p>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required
            className="bg-[#0c0c24] border border-indigo-900/40 rounded-xl px-4 py-3 text-slate-100 text-sm outline-none placeholder-slate-600 focus:border-cyan-500/50 transition-all"
          />
          <input type="password" placeholder="Password (min. 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required
            className="bg-[#0c0c24] border border-indigo-900/40 rounded-xl px-4 py-3 text-slate-100 text-sm outline-none placeholder-slate-600 focus:border-cyan-500/50 transition-all"
          />
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button type="submit" disabled={loading}
            className="mt-2 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white font-semibold text-sm hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-cyan-500/15"
          >
            {loading ? "Loading..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
