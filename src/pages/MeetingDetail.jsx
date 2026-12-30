import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  DollarSign,
  FileText,
  Loader2,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Tag,
  Trash2,
  UserCheck,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import {
  getFollowUp,
  updateFollowUp,
  deleteFollowUp,
  getContractsForLead,
  getProfiles,
} from "@/lib/api";
import { errMsg } from "@/lib/http";
import { useAuth } from "@/lib/auth";
import { useStages } from "@/lib/stages";
import {
  Avatar,
  ConfirmDialog,
  fmtDate,
  fmtDateTime,
  fmtRelative,
  isOverdue,
  Modal,
  Spinner,
} from "@/components/ui";
import { FollowUpForm } from "@/components/forms";

export default function MeetingDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { isAdmin, profile } = useAuth();
  const { byKey: stagesByKey } = useStages();
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  const isStanstead =
    profile?.workspace?.software === "Stanstead Immigration" ||
    profile?.workspace?.subdomain === "stanstead" ||
    profile?.workspace?.name?.toLowerCase().includes("stanstead");

  // Fetch meeting
  const {
    data: meeting,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["follow-up", id],
    queryFn: () => getFollowUp(id),
  });

  // Fetch profiles for attendee names
  const profilesQ = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
    enabled: isAdmin,
  });
  const profileMap = {};
  (profilesQ.data || []).forEach((p) => {
    profileMap[p._id || p.id] = p.full_name || p.name || "Team member";
  });

  // Fetch contracts if lead exists (stanstead only)
  const leadId = meeting?.lead?._id || meeting?.lead?.id || meeting?.lead_id;
  const contractsQ = useQuery({
    queryKey: ["contracts", "lead", leadId],
    queryFn: () => getContractsForLead(leadId).catch(() => ({ contracts: [] })),
    enabled: !!leadId && isStanstead,
    retry: false,
  });
  const contracts = contractsQ.data?.contracts ?? [];

  // Mark done
  const doneMut = useMutation({
    mutationFn: () => updateFollowUp(id, { status: "done" }),
    onSuccess: () => {
      toast.success("Meeting marked as done");
      qc.invalidateQueries({ queryKey: ["follow-up", id] });
      qc.invalidateQueries({ queryKey: ["follow-ups"] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  // Delete
  const delMut = useMutation({
    mutationFn: () => deleteFollowUp(id),
    onSuccess: () => {
      toast.success("Meeting deleted");
      qc.invalidateQueries({ queryKey: ["follow-ups"] });
      nav("/meetings");
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  if (isLoading)
    return (
      <div className="flex items-center justify-center py-32">
        <Spinner />
      </div>
    );
  if (error)
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <p className="text-red-500 font-semibold">Failed to load meeting.</p>
        <Link
          to="/meetings"
          className="text-sm text-orange-600 hover:underline font-medium"
        >
          Back to Meetings
        </Link>
      </div>
    );

  const f = meeting;
  const lead = f.lead;
  const client = f.client;
  const pending = f.status === "pending";
  const done = f.status === "done";
  const late = pending && isOverdue(f.due_at);
  const dueDate = new Date(f.due_at);
  const attendeeNames = (f.attendees || []).map(
    (aid) => profileMap[aid] || "Team member",
  );

  const statusColor = late
    ? {
        bg: "bg-amber-50",
        border: "border-amber-200",
        text: "text-amber-700",
        badge: "bg-amber-100 text-amber-700",
      }
    : done
      ? {
          bg: "bg-emerald-50/50",
          border: "border-emerald-200",
          text: "text-emerald-700",
          badge: "bg-emerald-100 text-emerald-700",
        }
      : {
          bg: "bg-blue-50/40",
          border: "border-blue-200",
          text: "text-blue-700",
          badge: "bg-blue-100 text-blue-700",
        };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-400 mb-6">
        <Link
          to="/meetings"
          className="font-semibold hover:text-orange-600 transition"
        >
          Meetings
        </Link>
        <ChevronRight size={14} />
        <span className="font-semibold text-slate-700 truncate max-w-[300px]">
          {f.title}
        </span>
      </nav>

      {/* Hero header */}
      <div
        className={clsx(
          "rounded-2xl border p-6 sm:p-8 mb-8",
          statusColor.border,
          statusColor.bg,
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
          <div className="flex-1 min-w-0">
            {/* Status + type badges */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                  statusColor.badge,
                )}
              >
                {late ? "Overdue" : done ? "Completed" : "Upcoming"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/80 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600">
                <Calendar size={12} /> Meeting
              </span>
            </div>

            {/* Title */}
            <h1
              className={clsx(
                "text-2xl sm:text-3xl font-extrabold leading-tight",
                pending
                  ? "text-slate-900"
                  : "text-slate-400 line-through decoration-slate-300",
              )}
            >
              {f.title}
            </h1>

            {/* Quick date/time inline */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Calendar size={15} className={statusColor.text} />
                {dueDate.toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock size={15} className={statusColor.text} />
                {dueDate.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {f.ends_at &&
                  ` – ${new Date(f.ends_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`}
              </span>
              {f.location && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin size={15} className={statusColor.text} />
                  {f.location}
                </span>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {f.meeting_link && (
              <a
                href={
                  f.meeting_link.startsWith("http")
                    ? f.meeting_link
                    : `https://${f.meeting_link}`
                }
                target="_blank"
                rel="noreferrer"
                className="btn bg-sky-600 text-white px-4 py-2.5 text-sm font-semibold rounded-xl hover:bg-sky-700 transition inline-flex items-center gap-1.5"
              >
                <Video size={15} /> Join Call
              </a>
            )}
            {pending && (
              <button
                className="btn bg-emerald-600 text-white px-4 py-2.5 text-sm font-semibold rounded-xl hover:bg-emerald-700 transition inline-flex items-center gap-1.5"
                onClick={() => doneMut.mutate()}
                disabled={doneMut.isPending}
              >
                {doneMut.isPending ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Check size={15} />
                )}
                Done
              </button>
            )}
            <button
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition"
              onClick={() => setEditing(true)}
              title="Edit"
            >
              <Pencil size={16} />
            </button>
            <button
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition"
              onClick={() => setConfirmDel(true)}
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Attendees */}
          {f.attendees?.length > 0 && (
            <section className="card p-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                <Users size={14} className="text-slate-400" />
                Attendees
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                  {attendeeNames.length}
                </span>
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {attendeeNames.map((name, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5"
                  >
                    <Avatar name={name} size={30} />
                    <span className="text-sm font-semibold text-slate-700">
                      {name}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Assigned to */}
          {f.assignee && (
            <section className="card p-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                <UserCheck size={14} className="text-slate-400" />
                Assigned To
              </h2>
              <div className="flex items-center gap-3">
                <Avatar name={f.assignee.full_name} size={38} />
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    {f.assignee.full_name}
                  </p>
                  {f.assignee.email && (
                    <p className="text-xs text-slate-400">{f.assignee.email}</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Notes */}
          {f.notes && (
            <section className="card p-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
                Notes
              </h2>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
                  {f.notes}
                </p>
              </div>
            </section>
          )}

          {/* Outcome */}
          {f.outcome && (
            <section className="card border-emerald-200 bg-emerald-50/30 p-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-4 flex items-center gap-2">
                <Check size={14} className="text-emerald-600" />
                Outcome
              </h2>
              <div className="rounded-xl bg-white border border-emerald-100 p-4">
                <p className="whitespace-pre-wrap text-sm text-emerald-800 leading-relaxed">
                  {f.outcome}
                </p>
              </div>
            </section>
          )}

          {/* No notes/outcome empty state */}
          {!f.notes && !f.outcome && !f.attendees?.length && !f.assignee && (
            <section className="card p-8 flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 mb-4">
                <FileText size={24} className="text-slate-300" />
              </div>
              <p className="text-sm font-semibold text-slate-500">
                No additional details
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Edit this meeting to add notes, attendees, or other details.
              </p>
              <button
                className="mt-4 text-sm font-semibold text-orange-600 hover:text-orange-700 transition"
                onClick={() => setEditing(true)}
              >
                Add details
              </button>
            </section>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Lead details */}
          {lead && (
            <section className="card overflow-hidden">
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3">
                <h2 className="text-xs font-bold uppercase tracking-widest text-white/80">
                  Related Lead
                </h2>
              </div>
              <div className="p-5">
                <Link
                  to={`/leads/${lead._id || lead.id}`}
                  className="text-lg font-extrabold text-slate-900 hover:text-orange-600 transition block mb-4 group"
                >
                  {lead.name}
                  <ChevronRight
                    size={16}
                    className="inline ml-1 opacity-0 group-hover:opacity-100 transition"
                  />
                </Link>
                <div className="space-y-3">
                  {lead.email && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50">
                        <Mail size={14} className="text-orange-500" />
                      </div>
                      <a
                        href={`mailto:${lead.email}`}
                        className="text-slate-600 hover:text-orange-600 transition truncate"
                      >
                        {lead.email}
                      </a>
                    </div>
                  )}
                  {lead.phone && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50">
                        <Phone size={14} className="text-orange-500" />
                      </div>
                      <a
                        href={`tel:${lead.phone}`}
                        className="text-slate-600 hover:text-orange-600 transition"
                      >
                        {lead.phone}
                      </a>
                    </div>
                  )}
                  {lead.company && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50">
                        <Building2 size={14} className="text-orange-500" />
                      </div>
                      <span className="text-slate-600">{lead.company}</span>
                    </div>
                  )}
                  {lead.source && lead.source !== "other" && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50">
                        <Tag size={14} className="text-orange-500" />
                      </div>
                      <span className="text-slate-600 capitalize">
                        {lead.source.replace(/_/g, " ")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Stage & value badges */}
                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100">
                  {lead.status && (
                    <span
                      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold"
                      style={{
                        background: stagesByKey[lead.status]?.color
                          ? `${stagesByKey[lead.status].color}20`
                          : "#f1f5f9",
                        color: stagesByKey[lead.status]?.color || "#64748b",
                      }}
                    >
                      {stagesByKey[lead.status]?.label ||
                        lead.status.replace(/_/g, " ")}
                    </span>
                  )}
                  {lead.estimated_value > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      <DollarSign size={12} />{" "}
                      {Number(lead.estimated_value).toLocaleString()}
                    </span>
                  )}
                </div>

                {/* Contracts */}
                {contracts.length > 0 && (
                  <div className="border-t border-slate-100 pt-4 mt-4">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-orange-600 mb-3 flex items-center gap-1.5">
                      <FileText size={12} />
                      Contracts ({contracts.length})
                    </h3>
                    <div className="space-y-2.5">
                      {contracts.map((c, i) => (
                        <div
                          key={c._id || i}
                          className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-bold text-slate-800 text-xs">
                              {c.contract_type ||
                                c.template?.replace(/_/g, " ") ||
                                "Contract"}
                            </span>
                            <span
                              className={clsx(
                                "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                c.status === "signed"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : c.status === "sent"
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-slate-200 text-slate-600",
                              )}
                            >
                              {c.status || "draft"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            {c.fee_amount && (
                              <span>
                                Fee:{" "}
                                <b className="text-slate-700">{c.fee_amount}</b>
                              </span>
                            )}
                            {c.professional_fees && (
                              <span>
                                Professional:{" "}
                                <b className="text-slate-700">
                                  {c.professional_fees}
                                </b>
                              </span>
                            )}
                            {c.government_fees && (
                              <span>
                                Government:{" "}
                                <b className="text-slate-700">
                                  {c.government_fees}
                                </b>
                              </span>
                            )}
                            {c.signed_at && (
                              <span>Signed: {fmtDate(c.signed_at)}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Client details (if no lead) */}
          {!lead && client && (
            <section className="card overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-3">
                <h2 className="text-xs font-bold uppercase tracking-widest text-white/80">
                  Related Client
                </h2>
              </div>
              <div className="p-5">
                <Link
                  to={`/clients/${client._id || client.id}`}
                  className="text-lg font-extrabold text-slate-900 hover:text-blue-600 transition block mb-4 group"
                >
                  {client.name}
                  <ChevronRight
                    size={16}
                    className="inline ml-1 opacity-0 group-hover:opacity-100 transition"
                  />
                </Link>
                <div className="space-y-3">
                  {client.email && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
                        <Mail size={14} className="text-blue-500" />
                      </div>
                      <span className="text-slate-600">{client.email}</span>
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center gap-2.5 text-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
                        <Phone size={14} className="text-blue-500" />
                      </div>
                      <span className="text-slate-600">{client.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Meta info */}
          <section className="card p-5">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
              Details
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Status</span>
                <span
                  className={clsx(
                    "font-bold capitalize rounded-full px-2.5 py-0.5 text-xs",
                    statusColor.badge,
                  )}
                >
                  {late ? "Overdue" : f.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Created</span>
                <span className="font-semibold text-slate-700">
                  {fmtDate(f.created_at)}
                </span>
              </div>
              {f.completed_at && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Completed</span>
                  <span className="font-semibold text-emerald-700">
                    {fmtDate(f.completed_at)}
                  </span>
                </div>
              )}
              {f.meeting_link && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Video link</span>
                  <a
                    href={
                      f.meeting_link.startsWith("http")
                        ? f.meeting_link
                        : `https://${f.meeting_link}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-sky-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Link2 size={12} /> Open
                  </a>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <Modal open onClose={() => setEditing(false)} title="Edit Meeting" wide>
          <FollowUpForm
            followUp={f}
            fixedType="meeting"
            onDone={() => {
              setEditing(false);
              qc.invalidateQueries({ queryKey: ["follow-up", id] });
              qc.invalidateQueries({ queryKey: ["follow-ups"] });
            }}
          />
        </Modal>
      )}

      {/* Delete confirm */}
      {confirmDel && (
        <ConfirmDialog
          open
          title="Delete Meeting"
          message={`Delete "${f.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          onConfirm={() => delMut.mutate()}
          onCancel={() => setConfirmDel(false)}
          loading={delMut.isPending}
          destructive
        />
      )}
    </div>
  );
}
