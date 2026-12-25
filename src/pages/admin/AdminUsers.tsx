import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";
import { useAdminStore } from "../../stores/adminStore";
import { Modal } from "../../components/ui/Modal";
import { IconBan, IconCheck, IconShield, IconTrash, IconUser } from "../../components/icons";
import { formatDate } from "../../lib/utils";

type UserAction = "ban" | "unban" | "promote" | "demote" | "delete";

export function AdminUsersPage() {
  const users = useAdminStore((s) => s.users);
  const setUserRole = useAdminStore((s) => s.setUserRole);
  const setUserBanned = useAdminStore((s) => s.setUserBanned);
  const deleteUser = useAdminStore((s) => s.deleteUser);
  const loading = useAdminStore((s) => s.loading);
  const init = useAdminStore((s) => s.init);

  useEffect(() => init("users"), [init]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string>("");
  const [action, setAction] = useState<UserAction | null>(null);

  const sortedUsers = [...users].sort((a, b) => b.createdAt - a.createdAt);

  const confirm = () => {
    if (!selectedUid || !action) return;
    switch (action) {
      case "ban":
        setUserBanned(selectedUid, true);
        break;
      case "unban":
        setUserBanned(selectedUid, false);
        break;
      case "promote":
        setUserRole(selectedUid, "admin");
        break;
      case "demote":
        setUserRole(selectedUid, "user");
        break;
      case "delete":
        deleteUser(selectedUid);
        break;
    }
    setSelectedUid(null);
    setAction(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-medium tracking-tight text-cream-50">
            Users
          </h2>
          <p className="mt-1 text-[13px] text-ink-400">
            Manage accounts, roles, and bans.
          </p>
        </div>
        <p className="text-xs font-medium text-ink-500">
          {sortedUsers.length} user{sortedUsers.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="rounded-2xl border border-ink-800 bg-ink-900 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-ink-800 bg-ink-850/50">
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                User
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Role
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Status
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Joined
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedUsers.map((u) => (
              <tr
                key={u.uid}
                className="border-b border-ink-800/50 hover:bg-ink-850/30 transition-colors"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-800 text-xs font-medium text-cream-50">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-cream-50">{u.name}</div>
                      <div className="text-[11px] text-ink-500">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                      u.role === "admin"
                        ? "bg-ink-800/50 border border-ink-700 text-cream-50"
                        : "bg-ink-800 text-ink-400"
                    )}
                  >
                    {u.role === "admin" ? <IconShield className="h-3 w-3" /> : null}
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                      u.isBanned
                        ? "bg-red-500/10 border border-red-500/30 text-red-400"
                        : "bg-ink-800 text-ink-400"
                    )}
                  >
                    {u.isBanned ? <IconBan className="h-3 w-3" /> : <IconCheck className="h-3 w-3" />}
                    {u.isBanned ? "Banned" : "Active"}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-ink-400">
                  {formatDate(new Date(u.createdAt).toISOString().split("T")[0])}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUid(u.uid);
                        setSelectedName(u.name);
                        setAction(u.isBanned ? "unban" : "ban");
                      }}
                      className="h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title={u.isBanned ? "Unban" : "Ban"}
                    >
                      {u.isBanned ? <IconCheck className="h-4 w-4" /> : <IconBan className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUid(u.uid);
                        setSelectedName(u.name);
                        setAction(u.role === "admin" ? "demote" : "promote");
                      }}
                      className="h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:text-cream-50 hover:bg-ink-800 transition-colors"
                      title={u.role === "admin" ? "Demote" : "Promote to admin"}
                    >
                      {u.role === "admin" ? <IconUser className="h-4 w-4" /> : <IconShield className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUid(u.uid);
                        setSelectedName(u.name);
                        setAction("delete");
                      }}
                      className="h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Delete"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {sortedUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-500">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedUid && (
        <Modal open={Boolean(selectedUid)} onClose={() => setSelectedUid(null)}>
          {action === "delete" ? (
            <>
              <h3 className="font-display font-medium text-cream-50 mb-1">
                Delete {selectedName}?
              </h3>
              <p className="mb-4 text-[13px] text-ink-400">
                This will ban the account and remove their event memberships. They
                will be able to sign in again but all their events will be
                orphaned.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedUid(null)}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-ink-800 px-4 py-2 text-sm text-ink-300 hover:text-cream-50"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={loading}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500 disabled:opacity-50"
                >
                  Delete account
                </button>
              </div>
            </>
          ) : (
            <>
              <h3 className="font-display font-medium text-cream-50 mb-1">
                {action === "ban" || action === "unban"
                  ? `${action === "ban" ? "Ban" : "Unban"} {selectedName}?`
                  : `${action === "promote" ? "Promote" : "Demote"} {selectedName}?`}
              </h3>
              <p className="mb-4 text-[13px] text-ink-400">
                {action === "ban"
                  ? "The user will be blocked from signing in and creating events."
                  : action === "unban"
                  ? "The user will be able to sign in again."
                  : action === "promote"
                  ? "The user will gain full admin access across the app."
                  : "The user will lose admin access and become a regular user."}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedUid(null)}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-ink-800 px-4 py-2 text-sm text-ink-300 hover:text-cream-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={loading}
                  className={`flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                    action === "ban"
                      ? "bg-red-600 text-white hover:bg-red-500"
                      : action === "unban"
                      ? "bg-cream-50 text-ink-950 hover:bg-white"
                      : action === "promote"
                      ? "bg-ink-800 text-cream-50 hover:bg-ink-750"
                      : "bg-ink-800 text-cream-50 hover:bg-ink-750"
                  }`}
                >
                  {loading ? "Processing…" : action === "ban" ? "Ban user" : action === "unban" ? "Unban user" : action === "promote" ? "Promote to admin" : "Demote to user"}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
