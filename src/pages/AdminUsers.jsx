import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search, ShieldCheck, Users } from "lucide-react";

import { supabase } from "../lib/supabase";
import { GlassPanel } from "../components/ui/Premium";

const PAGE_SIZE = 20;
const ALL = "all";

const roleStyles = {
  player: "bg-slate-500/15 text-slate-300 ring-slate-400/20",
  moderator: "bg-cyan-500/15 text-cyan-300 ring-cyan-400/20",
  admin: "bg-violet-500/15 text-violet-300 ring-violet-400/20",
  super_admin: "bg-amber-500/15 text-amber-300 ring-amber-400/20",
};

const selectClass =
  "w-full rounded-xl border border-white/10 bg-[#080f20]/80 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500/70 focus:ring-4 focus:ring-violet-500/15";

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState(ALL);
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      setLoading(true);
      setError("");

      const { data, error: rpcError } = await supabase.rpc("list_admin_users", {
        p_search: search.trim() || null,
        p_institution: null,
        p_role: role === ALL ? null : role,
        p_page: page,
        p_page_size: PAGE_SIZE,
      });

      if (!active) return;

      if (rpcError) {
        console.error("Admin users error:", rpcError);
        setError(
          rpcError.message?.includes("Not authorised")
            ? "You do not have permission to view this page."
            : "Unable to load users. Please try again.",
        );
        setUsers([]);
        setTotalCount(0);
      } else {
        setUsers(data?.users || []);
        setTotalCount(Number(data?.total_count || 0));
      }

      setLoading(false);
    }

    loadUsers();

    return () => {
      active = false;
    };
  }, [search, role, page]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  function handleSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  function handleRole(event) {
    setRole(event.target.value);
    setPage(1);
  }

  return (
    <div className="min-w-0 space-y-8">
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-10 h-56 w-56 rounded-full bg-violet-600/20 blur-[90px]"
        />

        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-violet-300">
              Administration
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Registered users
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Everyone who has signed up, with their institution and role.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-300">
            <Users size={14} className="text-violet-300" aria-hidden="true" />
            {loading ? "Loading..." : `${totalCount} users`}
          </span>
        </div>
      </section>

      <GlassPanel className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr] md:items-end">
          <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Search
            </span>

            <div className="relative">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="search"
                value={search}
                onChange={handleSearch}
                placeholder="Name or username"
                className="w-full rounded-xl border border-white/10 bg-[#080f20]/80 py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-violet-500/70 focus:ring-4 focus:ring-violet-500/15"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Role
            </span>

            <select value={role} onChange={handleRole} className={selectClass}>
              <option value={ALL}>All roles</option>
              <option value="player">Player</option>
              <option value="moderator">Moderator</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super admin</option>
            </select>
          </label>
        </div>
      </GlassPanel>

      {loading && users.length === 0 ? (
        <GlassPanel className="p-6 text-center text-sm text-slate-400">
          Loading users...
        </GlassPanel>
      ) : error ? (
        <GlassPanel className="p-8 text-center">
          <p className="text-sm text-red-300">{error}</p>
        </GlassPanel>
      ) : users.length === 0 ? (
        <GlassPanel className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
            <Search size={22} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold text-white">No users found</h2>
          <p className="mt-2 text-sm text-slate-400">Try a different search or role.</p>
        </GlassPanel>
      ) : (
        <>
          <GlassPanel className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-white/[0.06] text-[11px] uppercase tracking-[0.14em] text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">User</th>
                  <th className="px-5 py-4 font-semibold">Institution</th>
                  <th className="px-5 py-4 font-semibold">Level</th>
                  <th className="px-5 py-4 font-semibold">Role</th>
                  <th className="px-5 py-4 font-semibold">Setup</th>
                  <th className="px-5 py-4 font-semibold">Joined</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.05]">
                {users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-white">
                        {user.display_name || user.username || "Unnamed"}
                      </p>
                      <p className="text-xs text-slate-500">@{user.username}</p>
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {user.institution || "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {user.academic_level ? `${user.academic_level} Level` : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ${
                          roleStyles[user.role] || roleStyles.player
                        }`}
                      >
                        {user.role === "super_admin" || user.role === "admin" ? (
                          <ShieldCheck size={12} aria-hidden="true" />
                        ) : null}
                        {(user.role || "player").replace("_", " ")}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-xs font-semibold ${
                          user.onboarding_completed
                            ? "text-emerald-300"
                            : "text-amber-300"
                        }`}
                      >
                        {user.onboarding_completed ? "Complete" : "Incomplete"}
                      </span>
                    </td>

                    <td className="px-5 py-4 tabular-nums text-slate-400">
                      {formatDate(user.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassPanel>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={page === 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </button>

              <span className="rounded-full bg-white/[0.05] px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-300">
                {page} / {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}