import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";
import { useAdminStore } from "../../stores/adminStore";
import { Modal } from "../../components/ui/Modal";
import { IconTrash, IconLock } from "../../components/icons";
import { formatDate } from "../../lib/utils";

export function AdminEventsPage() {
  const events = useAdminStore((s) => s.events);
  const deleteEvent = useAdminStore((s) => s.deleteEvent);
  const loading = useAdminStore((s) => s.loading);
  const init = useAdminStore((s) => s.init);

  useEffect(() => init("events"), [init]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string>("");
  const [action, setAction] = useState<"delete" | "toggle-private" | null>(null);

  const sortedEvents = [...events].sort((a, b) => b.createdAt - a.createdAt);

  const confirm = () => {
    if (!selectedId || !action) return;
    if (action === "delete") {
      deleteEvent(selectedId);
    } else if (action === "toggle-private") {
      // Handled via UI toggle directly
    }
    setSelectedId(null);
    setAction(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-medium tracking-tight text-cream-50">
            Events
          </h2>
          <p className="mt-1 text-[13px] text-ink-400">
            Manage all event spaces across the platform.
          </p>
        </div>
        <p className="text-xs font-medium text-ink-500">
          {sortedEvents.length} event{sortedEvents.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="rounded-2xl border border-ink-800 bg-ink-900 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-ink-800 bg-ink-850/50">
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Event
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Organizer
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Date
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500">
                Access
              </th>
              <th className="px-4 py-3 text-[11px] font-medium tracking-wider uppercase text-ink-500 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedEvents.map((e) => {
              const isPrivate = Boolean(e.joinCodeHash);
              return (
                <tr
                  key={e.id}
                  className="border-b border-ink-800/50 hover:bg-ink-850/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-800 text-xs font-medium text-cream-50">
                        {e.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-cream-50 truncate w-32">
                          {e.name}
                        </div>
                        <div className="text-[11px] text-ink-500 truncate w-32">
                          /e/{e.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-400">
                    {e.organizerName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-ink-400">
                    {e.date ? formatDate(e.date) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(e.id);
                        setSelectedName(e.name);
                        setAction("toggle-private");
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                        isPrivate
                          ? "bg-ink-800/50 border border-ink-700 text-ink-300 hover:bg-ink-800"
                          : "bg-ink-900/50 border border-ink-700 text-ink-400 hover:bg-ink-800/50"
                      )}
                    >
                      {isPrivate ? <IconLock className="h-3 w-3" /> : null}
                      {isPrivate ? "Private" : "Public"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(e.id);
                        setSelectedName(e.name);
                        setAction("delete");
                      }}
                      className="h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Delete event"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {sortedEvents.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-500">
                  No events found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedId && action === "delete" && (
        <Modal open={Boolean(selectedId)} onClose={() => setSelectedId(null)}>
          <h3 className="font-display font-medium text-cream-50 mb-1">
            Delete "{selectedName}"?
          </h3>
          <p className="mb-4 text-[13px] text-ink-400">
            This will permanently remove the event space and all its media. Guest
            memberships will be cleared. This cannot be undone.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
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
              Delete event
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
