import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { pgLogin, saveSession } from "../src/services/pg.api.service";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    try {
      const auth = require("../scripts/auth-helper.js");
      if (auth && typeof auth.redirectIfAuthenticated === "function") {
        void auth.redirectIfAuthenticated(router);
      }
    } catch (err) {
      console.warn("Auth helper not loaded:", err);
    }
  }, [router.asPath]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (typeof window === "undefined") return;

    try {
      const auth = require("../scripts/auth-helper.js");
      if (!auth || typeof auth.validateCredentials !== "function") {
        throw new Error("Auth helper is unavailable");
      }

      const validation = auth.validateCredentials(username, password);
      if (!validation.ok) {
        setError(validation.message);
        return;
      }

      setLoading(true);

      const response = await pgLogin(validation.username, validation.password);

      if (!response || !response.success) {
        setError(response?.msg || "Login failed. Please try again.");
        return;
      }

      saveSession(response.data.token, response.data.user);
      router.push("/swap");
    } catch (err: any) {
      setError(err?.message || "Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-[#070914] relative">
      <div className="w-full max-w-md rounded-3xl border border-indigo-900/50 bg-[#0b0d1a]/90 p-8 shadow-2xl shadow-indigo-950/30 backdrop-blur-sm">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.3em] text-cyan-400">novaFi</p>
          <h1 className="mt-3 text-3xl font-bold text-white">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">
            Demo account: <span className="text-slate-300">nova-demo-user</span> / <span className="text-slate-300">nova2026</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Username"
            className="w-full rounded-xl border border-indigo-900/50 bg-[#0f1528] px-4 py-3 text-white placeholder:text-slate-500 outline-none ring-0 focus:border-cyan-500/70"
            required
          />

          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border border-indigo-900/50 bg-[#0f1528] px-4 py-3 text-white placeholder:text-slate-500 outline-none ring-0 focus:border-cyan-500/70"
            required
          />

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Please wait..." : "Log in"}
          </button>
        </form>
      </div>
    </div>
  );
}
