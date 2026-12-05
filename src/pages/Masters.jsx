import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowUp, ArrowDown, Pencil, Trash2, Plus } from "lucide-react";
import {
  getMasters,
  createMaster,
  updateMaster,
  reorderMasters,
  deleteMaster,
} from "@/lib/api";
import { errMsg } from "@/lib/http";
import { ModuleHeader } from "@/components/Layout";
import { Modal, Input, ConfirmDialog, Spinner } from "@/components/ui";

const PALETTE = [
  "#1E8F99", "#0D9488", "#2563EB", "#0284C7", "#6B4A9E", "#7C3AED",
  "#9333EA", "#2F7D4A", "#16A34A", "#B7791F", "#D97706", "#C2410C",
  "#DC2626", "#E11D48", "#64748B", "#94A3B8",
];

function MasterForm({ open, onClose, initial, onSubmit, busy, cfg }) {
  const editing = !!initial;
  const [label, setLabel] = useState(initial?.label ?? "");
  const [color, setColor] = useState(initial?.color ?? PALETTE[0]);

  const submit = () => {
    const name = label.trim();
    if (!name) return toast.error(`${cfg.singular} name is required.`);
    onSubmit(cfg.withColor ? { label: name, color } : { label: name });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${cfg.singularLower}` : `Add ${cfg.singularLower}`}
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-slate-600">
            {cfg.singular} name
          </label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={cfg.placeholder}
            autoFocus
          />
        </div>

        {cfg.withColor && (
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
                    boxShadow:
                      color === c ? `0 0 0 2px #fff, 0 0 0 4px ${c}` : "none",
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button className="btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn-primary" onClick={submit} disabled={busy}>
            {editing ? "Save" : `Add ${cfg.singularLower}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Generic admin-managed list page (Lead Sources, Designations, Follow-up Types).
 * Same look and behaviour as the Lead Stages page: add, rename, recolour
 * (where enabled), reorder and delete.
 */
export function MastersManager({ cfg }) {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const key = ["masters", cfg.type];
  const q = useQuery({ queryKey: key, queryFn: () => getMasters(cfg.type) });
  const rows = q.data ?? [];

  const invalidate = () => qc.invalidateQueries({ queryKey: key });

  const createM = useMutation({
    mutationFn: (data) => createMaster({ type: cfg.type, ...data }),
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      toast.success(`${cfg.singular} added`);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const updateM = useMutation({
    mutationFn: ({ id, patch }) => updateMaster(id, patch),
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      setEditing(null);
      toast.success(`${cfg.singular} updated`);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const reorderM = useMutation({
    mutationFn: (order) => reorderMasters(cfg.type, order),
    onMutate: async (order) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData(key);
      if (Array.isArray(prev)) {
        const byId = Object.fromEntries(prev.map((s) => [s.id, s]));
        qc.setQueryData(
          key,
          order.map((id) => byId[id]).filter(Boolean),
        );
      }
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      toast.error(errMsg(e));
    },
    onSettled: invalidate,
  });
  const deleteM = useMutation({
    mutationFn: deleteMaster,
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      toast.success(`${cfg.singular} deleted`);
    },
    onError: (e) => {
      toast.error(errMsg(e));
      setDeleting(null);
    },
  });

  const move = (index, dir) => {
    const next = [...rows];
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
        moduleKey={cfg.moduleKey}
        title={cfg.title}
        subtitle={cfg.subtitle}
        actions={
          <button className="btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add {cfg.singularLower}
          </button>
        }
      />

      {q.isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : rows.length === 0 ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-mist-2 bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-ink">
            No {cfg.pluralLower} yet
          </p>
          <p className="mt-1 text-[13px] text-slate-400">
            Add your first {cfg.singularLower} to get started.
          </p>
          <button className="btn-primary mx-auto mt-4" onClick={openAdd}>
            <Plus size={16} /> Add {cfg.singularLower}
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="overflow-hidden rounded-2xl border border-mist-2 bg-white shadow-card">
            {rows.map((s, i) => (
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
                    disabled={i === rows.length - 1 || reorderM.isPending}
                    onClick={() => move(i, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                {cfg.withColor && (
                  <span
                    className="h-4 w-4 shrink-0 rounded-full"
                    style={{ background: s.color || "#64748B" }}
                  />
                )}

                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-ink">
                    {s.label}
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
            Renaming a {cfg.singularLower} keeps every record already using it —
            nothing is lost. New records can be set to any {cfg.singularLower} in
            this list.
          </p>
        </div>
      )}

      {formOpen && (
        <MasterForm
          key={editing?.id ?? "new"}
          open={formOpen}
          cfg={cfg}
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
        title={`Delete ${cfg.singularLower}?`}
        message={
          deleting
            ? `Delete "${deleting.label}"? Records already using it keep their value, but it won't be available for new records.`
            : ""
        }
      />
    </>
  );
}

// ---- One config per master type (keys match EXTRA_NAV + backend `type`) ----
const CONFIG = {
  lead_source: {
    type: "lead_source",
    moduleKey: "lead-sources",
    title: "Lead Sources",
    subtitle: "Where your leads come from — add, rename, recolour and reorder.",
    singular: "Source",
    singularLower: "source",
    pluralLower: "sources",
    placeholder: "e.g. LinkedIn",
    withColor: true,
  },
  designation: {
    type: "designation",
    moduleKey: "designations",
    title: "Designations",
    subtitle: "Job titles you assign to team members.",
    singular: "Designation",
    singularLower: "designation",
    pluralLower: "designations",
    placeholder: "e.g. Senior Sales Executive",
    withColor: false,
  },
  followup_type: {
    type: "followup_type",
    moduleKey: "followup-types",
    title: "Follow-up Types",
    subtitle: "The kinds of follow-up your team logs against a lead.",
    singular: "Follow-up type",
    singularLower: "follow-up type",
    pluralLower: "follow-up types",
    placeholder: "e.g. Site Visit",
    withColor: true,
  },
};

export function LeadSources() {
  return <MastersManager cfg={CONFIG.lead_source} />;
}
export function Designations() {
  return <MastersManager cfg={CONFIG.designation} />;
}
export function FollowupTypes() {
  return <MastersManager cfg={CONFIG.followup_type} />;
}
