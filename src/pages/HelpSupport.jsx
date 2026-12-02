/**
 * HelpSupport.jsx  —  /help-support
 *
 * Workspace user (super_admin / admin / employee) yahan se support ticket
 * raise kar sakta hai — title, description aur ek optional image.
 * Submit ke baad ticket CRM Admin panel mein dikhai deta hai.
 */
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { LifeBuoy, Plus, X, Upload, Loader2, ChevronRight, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { getMyTickets, createTicket } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ModuleHeader } from "@/components/Layout";

/* ── Status badge ──────────────────────────────────────────── */
const STATUS_MAP = {
  OPEN:        { label: "Open",        cls: "bg-yellow-100 text-yellow-700" },
  IN_PROGRESS: { label: "In Progress", cls: "bg-blue-100 text-blue-700" },
  RESOLVED:    { label: "Resolved",    cls: "bg-green-100 text-green-700" },
  CLOSED:      { label: "Closed",      cls: "bg-gray-100 text-gray-500" },
};

function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || STATUS_MAP.OPEN;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
}

/* ── New ticket form ───────────────────────────────────────── */
function NewTicketForm({ onClose }) {
  const qc = useQueryClient();
  const fileRef = useRef(null);

  const [title, setTitle]       = useState("");
  const [desc, setDesc]         = useState("");
  const [preview, setPreview]   = useState(null);  // data-url for preview
  const [file, setFile]         = useState(null);

  const mutation = useMutation({
    mutationFn: (fd) => createTicket(fd),
    onSuccess: () => {
      toast.success("Ticket raised! We'll get back to you soon.");
      qc.invalidateQueries({ queryKey: ["my-tickets"] });
      onClose();
    },
    onError: (e) => toast.error(e?.message || "Failed to raise ticket"),
  });

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast.error("Please select an image file"); return; }
    if (f.size > 5 * 1024 * 1024)    { toast.error("Image must be under 5 MB"); return; }
    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("Title is required"); return; }
    if (!desc.trim())  { toast.error("Description is required"); return; }

    const fd = new FormData();
    fd.append("title", title.trim());
    fd.append("description", desc.trim());
    fd.append("route", window.location.pathname);
    if (file) fd.append("attachment", file);

    mutation.mutate(fd);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50">
              <LifeBuoy size={18} className="text-cyan-600" />
            </span>
            <div>
              <p className="text-sm font-bold text-gray-900">New Support Ticket</p>
              <p className="text-xs text-gray-400">Describe your issue clearly</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Can't export leads"
              maxLength={120}
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none focus:ring-4 focus:ring-cyan-500/10"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={4}
              placeholder="Explain the issue in detail — what you expected, what happened…"
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 resize-none focus:border-cyan-400 focus:outline-none focus:ring-4 focus:ring-cyan-500/10"
            />
          </div>

          {/* Image upload */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Screenshot / Attachment <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

            {preview ? (
              <div className="relative inline-block">
                <img src={preview} alt="preview" className="max-h-36 rounded-xl border border-gray-200 object-contain" />
                <button type="button"
                  onClick={() => { setPreview(null); setFile(null); if (fileRef.current) fileRef.current.value = ""; }}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition">
                  <X size={12} />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 py-4 text-sm text-gray-400 hover:border-cyan-300 hover:text-cyan-600 transition">
                <Upload size={16} />
                Click to upload image
              </button>
            )}
          </div>

          {/* Footer */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 h-10 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={mutation.isPending}
              className="flex-[2] h-10 rounded-xl bg-[#0c3b73] hover:bg-[#0a2f5c] text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed">
              {mutation.isPending ? <><Loader2 size={14} className="animate-spin" /> Submitting…</> : <><Plus size={14} /> Raise Ticket</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Ticket card ───────────────────────────────────────────── */
function TicketCard({ ticket }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Summary row */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-gray-50 transition"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50">
          <LifeBuoy size={18} className="text-cyan-600" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-gray-900 truncate">{ticket.title}</p>
            <StatusBadge status={ticket.status} />
          </div>
          <p className="text-xs text-gray-400 mt-0.5 font-mono">{ticket.ticketNo}</p>
        </div>
        <ChevronRight size={16} className={`text-gray-300 transition-transform shrink-0 ${open ? "rotate-90" : ""}`} />
      </button>

      {/* Detail panel */}
      {open && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-3 bg-gray-50">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Description</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
          </div>

          {ticket.attachment && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Attachment</p>
              <a href={ticket.attachment} target="_blank" rel="noreferrer">
                <img src={ticket.attachment} alt="attachment"
                  className="max-h-48 rounded-xl border border-gray-200 object-contain cursor-pointer hover:opacity-90 transition" />
              </a>
            </div>
          )}

          {ticket.adminReply && (
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
              <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider mb-1">Admin Reply</p>
              <p className="text-sm text-blue-800 whitespace-pre-wrap">{ticket.adminReply}</p>
            </div>
          )}

          <p className="text-xs text-gray-400">
            Raised on {new Date(ticket.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </div>
      )}
    </div>
  );
}

/* ── Main page ─────────────────────────────────────────────── */
export default function HelpSupport() {
  const { profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  // ?new=1 from header button opens form immediately
  const [showForm, setShowForm] = useState(searchParams.get("new") === "1");

  const closeForm = () => {
    setShowForm(false);
    searchParams.delete("new");
    setSearchParams(searchParams, { replace: true });
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["my-tickets"],
    queryFn: () => getMyTickets(),
    staleTime: 30_000,
  });

  const tickets = data?.tickets ?? [];

  return (
    <>
      <ModuleHeader
        moduleKey="help-support"
        title="Help & Support"
        subtitle="Raise a ticket for any issue — our team will respond shortly"
        actions={
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
          >
            <Plus size={16} />
            New Ticket
          </button>
        }      />

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-cyan-600" />
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="flex items-center gap-3 rounded-2xl bg-red-50 border border-red-100 p-5">
          <AlertCircle size={20} className="text-red-500 shrink-0" />
          <p className="text-sm text-red-700">Failed to load tickets. Please refresh the page.</p>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !isError && tickets.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50">
            <LifeBuoy size={32} className="text-cyan-500" />
          </span>
          <div className="text-center">
            <p className="text-base font-bold text-gray-700">No tickets yet</p>
            <p className="text-sm text-gray-400 mt-1">Facing an issue? Raise a support ticket and we'll help you out.</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold mt-2">
            <Plus size={15} />
            Raise your first ticket
          </button>
        </div>
      )}

      {/* Ticket list */}
      {tickets.length > 0 && (
        <div className="space-y-3">
          {tickets.map((t) => <TicketCard key={t._id} ticket={t} />)}
        </div>
      )}

      {/* New ticket form modal */}
      {showForm && <NewTicketForm onClose={closeForm} />}
    </>
  );
}
