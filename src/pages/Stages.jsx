import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowUp, ArrowDown, Pencil, Trash2, Plus } from "lucide-react";
import {
  getLeadStages,
  createLeadStage,
  updateLeadStage,
  reorderLeadStages,
  deleteLeadStage,
} from "@/lib/api";
import { errMsg } from "@/lib/http";
import { ModuleHeader } from "@/components/Layout";
import { Modal, Input, ConfirmDialog, Spinner } from "@/components/ui";

const PALETTE = [
  "#1E8F99", "#0D9488", "#2563EB", "#0284C7", "#6B4A9E", "#7C3AED",
  "#9333EA", "#2F7D4A", "#16A34A", "#B7791F", "#D97706", "#C2410C",
  "#DC2626", "#E11D48", "#64748B", "#94A3B8",
];

function StageForm({ open, onClose, initial, onSubmit, busy }) {
  const editing = !!initial;
  const [label, setLabel] = useState(initial?.label ?? "");
  const [color, setColor] = useState(initial?.color ?? PALETTE[0]);
  const [isOpen, setIsOpen] = useState(initial ? !!initial.is_open : true);

  const submit = () => {
    const name = label.trim();
    if (!name) return toast.error("Stage name is required.");
    onSubmit({ label: name, color, is_open: isOpen });
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit stage" : "Add stage"}>
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-slate-600">
            Stage name
          </label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Not Interested"
            autoFocus
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-slate-600">
            Colour
          </label>
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={c}
                className="h-7 w-7 rounded-full ring-offset-2 transition"
                style={{
                  background: c,
                  boxShadow: color === c ? `0 0 0 2px #fff, 0 0 0 4px ${c}` : "none",
                }}
              />
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={isOpen}
            onChange={(e) => setIsOpen(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-teal-600"
          />
          <span className="text-[13px] text-slate-700">
            Counts as an <b>open / active</b> lead (uncheck for closed outcomes
            like Junk or Not Interested)
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button className="btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn-primary" onClick={submit} disabled={busy}>
            {editing ? "Save" : "Add stage"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function Stages() {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const q = useQuery({ queryKey: ["lead_stages"], queryFn: getLeadStages });
  const stages = q.data ?? [];

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["lead_stages"] });

  const createM = useMutation({
    mutationFn: createLeadStage,
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      toast.success("Stage added");
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const updateM = useMutation({
    mutationFn: ({ id, patch }) => updateLeadStage(id, patch),
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      setEditing(null);
      toast.success("Stage updated");
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const reorderM = useMutation({
    mutationFn: reorderLeadStages,
    onMutate: async (order) => {
      // optimistic reorder so the arrows feel instant
      await qc.cancelQueries({ queryKey: ["lead_stages"] });
      const prev = qc.getQueryData(["lead_stages"]);
      if (Array.isArray(prev)) {
        const byId = Object.fromEntries(prev.map((s) => [s.id, s]));
        qc.setQueryData(["lead_stages"], order.map((id) => byId[id]).filter(Boolean));
      }
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["lead_stages"], ctx.prev);
      toast.error(errMsg(e));
    },
    onSettled: invalidate,
  });
  const deleteM = useMutation({
    mutationFn: deleteLeadStage,
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      toast.success("Stage deleted");
    },
    onError: (e) => {
      toast.error(errMsg(e));
      setDeleting(null);
    },
  });

  const move = (index, dir) => {
    const next = [...stages];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    reorderM.mutate(next.map((s) => s.id));
  };

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (s) => {
    setEditing(s);
    setFormOpen(true);
  };

  return (
    <>
      <ModuleHeader
        moduleKey="stages"
        title="Lead Stages"
        subtitle="Build your pipeline — add, rename, recolour and reorder stages."
        actions={
          <button className="btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add stage
          </button>
        }
      />

      {q.isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="overflow-hidden rounded-2xl border border-mist-2 bg-white shadow-card">
            {stages.map((s, i) => (
              <div
                key={s.id}
                className="flex items-center gap-3 border-b border-mist-2 px-4 py-3 last:border-b-0"
              >
                <div className="flex flex-col">
                  <button
                    className="text-slate-300 hover:text-slate-600 disabled:opacity-30"
                    disabled={i === 0 || reorderM.isPending}
                    onClick={() => move(i, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    className="text-slate-300 hover:text-slate-600 disabled:opacity-30"
                    disabled={i === stages.length - 1 || reorderM.isPending}
                    onClick={() => move(i, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                <span
                  className="h-4 w-4 shrink-0 rounded-full"
                  style={{ background: s.color || "#64748B" }}
                />

                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-ink">
                    {s.label}
                  </div>
                  <div className="text-[11.5px] text-slate-400">
                    {s.is_open ? "Open / active" : "Closed outcome"}
                    {s.role ? ` · ${s.role}` : ""}
                  </div>
                </div>

                <button
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-ink"
                  onClick={() => openEdit(s)}
                  aria-label={`Edit ${s.label}`}
                >
                  <Pencil size={15} />
                </button>
                <button
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  onClick={() => setDeleting(s)}
                  aria-label={`Delete ${s.label}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          <p className="mt-3 px-1 text-[12px] leading-relaxed text-slate-400">
            Renaming or recolouring a stage keeps every lead on it — nothing is
            lost. A stage can only be deleted once no leads are using it.
          </p>
        </div>
      )}

      {formOpen && (
        <StageForm
          key={editing?.id ?? "new"}
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          initial={editing}
          busy={createM.isPending || updateM.isPending}
          onSubmit={(data) =>
            editing
              ? updateM.mutate({ id: editing.id, patch: data })
              : createM.mutate(data)
          }
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteM.mutate(deleting.id)}
        busy={deleteM.isPending}
        title="Delete stage?"
        message={
          deleting
            ? `Delete the "${deleting.label}" stage? If any leads are still on it, you'll need to move them first.`
            : ""
        }
      />
    </>
  );
}
