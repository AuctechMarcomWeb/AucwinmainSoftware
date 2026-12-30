import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Loader2,
  User,
  Mail,
  Phone,
  UserCheck,
  X,
  Search,
  Building2,
  DollarSign,
  Tag,
  FileText,
} from "lucide-react";
import {
  createFollowUp,
  createLead,
  createTask,
  getContractsForLead,
  getLeads,
  getMasters,
  getProfiles,
  updateFollowUp,
  updateLead,
  updateTask,
} from "@/lib/api";
import { errMsg } from "@/lib/http";
import { useAuth } from "@/lib/auth";
import {
  FOLLOWUP_TYPES,
  LEAD_SOURCES,
  LEAD_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "@/lib/types";
import { useStages } from "@/lib/stages";
import {
  Field,
  Input,
  Select,
  Textarea,
  enumOptions,
  fromLocalInput,
  toLocalInput,
} from "./ui";

/** Assignee dropdown. Employees only see themselves (RLS also forces assignment to self). */
export function AssigneeSelect({ value, onChange, allowEmpty }) {
  const { profile, isAdmin } = useAuth();
  const profiles = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
    enabled: isAdmin,
  });
  const options = isAdmin
    ? (profiles.data ?? [])
        .filter((p) => p.is_active)
        .map((p) => ({
          value: p.id,
          label: `${p.full_name}${p.department?.name ? ` · ${p.department.name}` : ""}`,
        }))
    : profile
      ? [{ value: profile.id, label: profile.full_name }]
      : [];
  return (
    <Select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      options={options}
      placeholder={allowEmpty ? "Unassigned (me)" : undefined}
      disabled={!isAdmin}
    />
  );
}

// ---------------- Lead form ----------------
export function LeadForm({ lead, onDone }) {
  const qc = useQueryClient();
  const { stages } = useStages(); // Get dynamic stages from API

  // Fetch lead sources from Masters API
  const sourcesQuery = useQuery({
    queryKey: ["masters", "lead_source"],
    queryFn: () => getMasters("lead_source"),
  });

  const [f, setF] = useState({
    name: lead?.name ?? "",
    phone: lead?.phone ?? "",
    email: lead?.email ?? "",
    company: lead?.company ?? "",
    address: lead?.address ?? "",
    source: lead?.source ?? "other",
    status: lead?.status ?? "new_lead",
    estimated_value: lead?.estimated_value ?? 0,
    notes: lead?.notes ?? "",
    assigned_to: lead?.assigned_to ?? null,
  });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  // Convert stages to options format for Select component
  const stageOptions = stages.map((s) => ({ value: s.key, label: s.label }));

  // Convert sources to options format for Select component
  const sourceOptions = (sourcesQuery.data || []).map((s) => ({
    value: s.key,
    label: s.label,
  }));

  const m = useMutation({
    mutationFn: async () => {
      const payload = {
        ...f,
        email: f.email || null,
        phone: f.phone || null,
        company: f.company || null,
        address: f.address || null,
        notes: f.notes || null,
        estimated_value: Number(f.estimated_value) || 0,
      };
      return lead ? updateLead(lead.id, payload) : createLead(payload);
    },
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(lead ? "Lead updated" : "Lead created");
      onDone(saved);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <Field label="Full name *" className="sm:col-span-2">
        <Input
          required
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </Field>
      <Field label="Phone">
        <Input
          type="tel"
          value={f.phone ?? ""}
          onChange={(e) => set("phone", e.target.value)}
          placeholder="+1 514 555 0100"
        />
      </Field>
      <Field label="Email">
        <Input
          type="email"
          value={f.email ?? ""}
          onChange={(e) => set("email", e.target.value)}
        />
      </Field>
      <Field label="Company">
        <Input
          value={f.company ?? ""}
          onChange={(e) => set("company", e.target.value)}
        />
      </Field>
      <Field label="Estimated value (CAD)">
        <Input
          type="number"
          min={0}
          step="0.01"
          value={f.estimated_value ?? 0}
          onChange={(e) => set("estimated_value", e.target.value)}
        />
      </Field>
      <Field label="Address" className="sm:col-span-2">
        <Input
          value={f.address ?? ""}
          onChange={(e) => set("address", e.target.value)}
        />
      </Field>
      <Field label="Source">
        <Select
          value={f.source}
          onChange={(e) => set("source", e.target.value)}
          options={sourceOptions}
        />
      </Field>
      <Field label="Status">
        <Select
          value={f.status}
          onChange={(e) => set("status", e.target.value)}
          options={stageOptions}
        />
      </Field>
      <Field label="Assigned to" className="sm:col-span-2">
        <AssigneeSelect
          value={f.assigned_to}
          onChange={(v) => set("assigned_to", v)}
          allowEmpty
        />
      </Field>
      <Field label="Notes" className="sm:col-span-2">
        <Textarea
          value={f.notes ?? ""}
          onChange={(e) => set("notes", e.target.value)}
        />
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <button className="btn-primary" disabled={m.isPending}>
          {m.isPending && <Loader2 size={16} className="animate-spin" />}
          {lead ? "Save changes" : "Create lead"}
        </button>
      </div>
    </form>
  );
}

// ---------------- Follow-up / reminder / meeting form ----------------
export function FollowUpForm({
  followUp,
  leadId,
  clientId,
  fixedType,
  defaultDue,
  onDone,
}) {
  const qc = useQueryClient();
  const { isAdmin, profile } = useAuth();

  // Fetch followup types from Masters API
  const followupTypesQuery = useQuery({
    queryKey: ["masters", "followup_type"],
    queryFn: () => getMasters("followup_type"),
  });

  const profiles = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
    enabled: isAdmin,
  });

  const [f, setF] = useState({
    title: followUp?.title ?? "",
    type: followUp?.type ?? fixedType ?? "call",
    due_at: toLocalInput(followUp?.due_at ?? defaultDue),
    ends_at: followUp?.ends_at ? toLocalInput(followUp.ends_at) : "",
    location: followUp?.location ?? "",
    meeting_link: followUp?.meeting_link ?? "",
    notes: followUp?.notes ?? "",
    assigned_to: followUp?.assigned_to ?? null,
    attendees: followUp?.attendees ?? [],
    lead_id: followUp?.lead_id ?? leadId ?? null,
  });

  const [generatingMeet, setGeneratingMeet] = useState(false);
  const [leadSearch, setLeadSearch] = useState("");
  const [showLeadDropdown, setShowLeadDropdown] = useState(false);

  // Fetch all leads for the lead selector (only for meetings)
  const leadsQuery = useQuery({
    queryKey: ["leads", "all-for-meeting"],
    queryFn: () => getLeads({ pageSize: 500 }),
    enabled: f.type === "meeting" && !leadId,
  });

  const allLeads =
    leadsQuery.data?.rows ?? leadsQuery.data?.leads ?? leadsQuery.data ?? [];
  const filteredLeads = useMemo(() => {
    if (!leadSearch.trim()) return allLeads.slice(0, 10);
    const q = leadSearch.toLowerCase();
    return allLeads
      .filter(
        (l) =>
          (l.name || "").toLowerCase().includes(q) ||
          (l.email || "").toLowerCase().includes(q) ||
          (l.phone || "").toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [allLeads, leadSearch]);

  const selectedLead = useMemo(() => {
    if (!f.lead_id) return null;
    return (
      allLeads.find((l) => (l._id || l.id) === f.lead_id) ||
      followUp?.lead ||
      null
    );
  }, [f.lead_id, allLeads, followUp]);

  // Check if this is Stanstead Immigration workspace
  const isStansteadImmigration =
    profile?.workspace?.software === "Stanstead Immigration" ||
    profile?.workspace?.subdomain === "stanstead" ||
    profile?.workspace?.name?.toLowerCase().includes("stanstead");

  const isMeeting = f.type === "meeting";

  // Get stage info
  const { byKey: stagesByKey } = useStages();

  // Fetch contracts for the selected lead (stanstead only)
  const contractsQuery = useQuery({
    queryKey: ["contracts", "lead", f.lead_id],
    queryFn: () =>
      getContractsForLead(f.lead_id).catch(() => ({ contracts: [] })),
    enabled: !!f.lead_id && isMeeting && isStansteadImmigration,
    retry: false,
  });
  const leadContracts = contractsQuery.data?.contracts ?? [];

  // Convert followup types to options format
  const followupTypeOptions = (followupTypesQuery.data || []).map((ft) => ({
    value: ft.key,
    label: ft.label,
  }));

  const m = useMutation({
    mutationFn: async () => {
      const payload = {
        title: f.title,
        type: f.type,
        due_at: fromLocalInput(f.due_at),
        ends_at: isMeeting ? fromLocalInput(f.ends_at) : null,
        location: isMeeting ? f.location || null : null,
        meeting_link: isMeeting ? f.meeting_link || null : null,
        attendees: isMeeting ? f.attendees : [],
        notes: f.notes || null,
        assigned_to: f.assigned_to,
      };
      if (followUp)
        return updateFollowUp(followUp.id, {
          ...payload,
          lead_id: f.lead_id || null,
        });
      return createFollowUp({
        ...payload,
        lead_id: f.lead_id || leadId || null,
        client_id: clientId ?? null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["follow-ups"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["calendar"] });
      qc.invalidateQueries({ queryKey: ["module_counts"] });
      toast.success(
        followUp
          ? "Saved"
          : isMeeting
            ? "Meeting scheduled"
            : f.type === "reminder"
              ? "Reminder set"
              : "Follow-up scheduled",
      );
      onDone();
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const people = isAdmin
    ? (profiles.data ?? []).filter((p) => p.is_active)
    : profile
      ? [profile]
      : [];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <Field label="Title *" className="sm:col-span-2">
        <Input
          required
          autoFocus
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
          placeholder={
            isMeeting
              ? "e.g. Proposal walkthrough"
              : f.type === "reminder"
                ? "e.g. Renew licence"
                : "e.g. Call to discuss proposal"
          }
        />
      </Field>
      {/* Lead selector — only for meetings created from the Meetings page (not from lead detail) */}
      {isMeeting && !leadId && isStansteadImmigration && (
        <Field label="Related Lead" className="sm:col-span-2">
          {selectedLead ? (
            <div className="rounded-xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600">
                  Lead Details
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setF({ ...f, lead_id: null });
                    setLeadSearch("");
                  }}
                  className="rounded-full p-1 text-slate-400 hover:bg-white hover:text-red-500 transition"
                  title="Remove lead"
                >
                  <X size={15} />
                </button>
              </div>
              {/* Contact info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                <div className="flex items-center gap-2 text-sm">
                  <User size={14} className="text-orange-500 shrink-0" />
                  <span className="font-semibold text-slate-800">
                    {selectedLead.name || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Mail size={14} className="text-orange-500 shrink-0" />
                  <span className="text-slate-600">
                    {selectedLead.email || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone size={14} className="text-orange-500 shrink-0" />
                  <span className="text-slate-600">
                    {selectedLead.phone || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <UserCheck size={14} className="text-orange-500 shrink-0" />
                  <span className="text-slate-600">
                    {selectedLead.assignee?.full_name ||
                      selectedLead.assigned_to_name ||
                      "Unassigned"}
                  </span>
                </div>
                {selectedLead.company && (
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 size={14} className="text-orange-500 shrink-0" />
                    <span className="text-slate-600">
                      {selectedLead.company}
                    </span>
                  </div>
                )}
                {selectedLead.source && selectedLead.source !== "other" && (
                  <div className="flex items-center gap-2 text-sm">
                    <Tag size={14} className="text-orange-500 shrink-0" />
                    <span className="text-slate-600 capitalize">
                      {selectedLead.source.replace(/_/g, " ")}
                    </span>
                  </div>
                )}
              </div>
              {/* Stage & value badges */}
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {selectedLead.status && (
                  <span
                    className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                    style={{
                      background: stagesByKey[selectedLead.status]?.color
                        ? `${stagesByKey[selectedLead.status].color}20`
                        : "#f1f5f9",
                      color:
                        stagesByKey[selectedLead.status]?.color || "#64748b",
                    }}
                  >
                    Stage:{" "}
                    {stagesByKey[selectedLead.status]?.label ||
                      selectedLead.status.replace(/_/g, " ")}
                  </span>
                )}
                {selectedLead.estimated_value > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <DollarSign size={12} /> Estimated:{" "}
                    {Number(selectedLead.estimated_value).toLocaleString()}
                  </span>
                )}
              </div>
              {/* Contract details */}
              {leadContracts.length > 0 && (
                <div className="border-t border-orange-200/60 pt-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600 mb-2 block">
                    Contracts
                  </span>
                  <div className="space-y-2">
                    {leadContracts.map((c, i) => (
                      <div
                        key={c._id || c.id || i}
                        className="rounded-lg bg-white/70 border border-orange-100 p-2.5 text-sm"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <FileText size={13} className="text-orange-500" />
                            {c.contract_type?.replace(/_/g, " ") || "Contract"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              c.status === "signed"
                                ? "bg-emerald-100 text-emerald-700"
                                : c.status === "sent"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {c.status || "draft"}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          {c.fee_amount && (
                            <span>
                              Fee:{" "}
                              <b className="text-slate-800">{c.fee_amount}</b>
                            </span>
                          )}
                          {c.professional_fees && (
                            <span>
                              Professional:{" "}
                              <b className="text-slate-800">
                                {c.professional_fees}
                              </b>
                            </span>
                          )}
                          {c.government_fees && (
                            <span>
                              Government:{" "}
                              <b className="text-slate-800">
                                {c.government_fees}
                              </b>
                            </span>
                          )}
                          {c.signed_at && (
                            <span>
                              Signed:{" "}
                              {new Date(c.signed_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="relative">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => {
                    setLeadSearch(e.target.value);
                    setShowLeadDropdown(true);
                  }}
                  onFocus={() => setShowLeadDropdown(true)}
                  onBlur={() =>
                    setTimeout(() => setShowLeadDropdown(false), 200)
                  }
                  placeholder="Search lead by name, email or phone..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>
              {showLeadDropdown && filteredLeads.length > 0 && (
                <div className="absolute z-50 mt-1 w-full max-h-56 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                  {filteredLeads.map((lead) => (
                    <button
                      type="button"
                      key={lead._id || lead.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setF({ ...f, lead_id: lead._id || lead.id });
                        setLeadSearch("");
                        setShowLeadDropdown(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50 transition border-b border-slate-100 last:border-0"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-800">
                          {lead.name}
                        </span>
                        {(lead.stage_label || lead.stage) && (
                          <span className="text-[11px] rounded-full bg-slate-100 px-2 py-0.5 text-slate-500">
                            {lead.stage_label || lead.stage}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
                        {lead.email && <span>{lead.email}</span>}
                        {lead.phone && <span>{lead.phone}</span>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {showLeadDropdown && leadSearch && filteredLeads.length === 0 && (
                <div className="absolute z-50 mt-1 w-full rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-400 shadow-lg">
                  No leads found
                </div>
              )}
            </div>
          )}
        </Field>
      )}
      {!fixedType && (
        <Field label="Type">
          <Select
            value={f.type}
            onChange={(e) => setF({ ...f, type: e.target.value })}
            options={followupTypeOptions}
          />
        </Field>
      )}
      <Field label={isMeeting ? "Starts *" : "When *"}>
        <Input
          type="datetime-local"
          required
          value={f.due_at}
          onChange={(e) => setF({ ...f, due_at: e.target.value })}
        />
      </Field>
      {isMeeting && (
        <Field label="Ends">
          <Input
            type="datetime-local"
            value={f.ends_at}
            onChange={(e) => setF({ ...f, ends_at: e.target.value })}
          />
        </Field>
      )}
      {isMeeting && (
        <Field label="Location">
          <Input
            value={f.location}
            onChange={(e) => setF({ ...f, location: e.target.value })}
            placeholder="Office, Room B"
          />
        </Field>
      )}
      {isMeeting && (
        <Field label="Video link">
          <div className="space-y-2">
            <Input
              value={f.meeting_link}
              onChange={(e) => setF({ ...f, meeting_link: e.target.value })}
              placeholder="https://meet.google.com/abc-defg-hij"
            />
            {isStansteadImmigration && (
              <button
                type="button"
                disabled={generatingMeet || !f.title || !f.due_at}
                onClick={async () => {
                  if (!f.title || !f.due_at) {
                    toast.error(
                      "Please enter meeting title and start time first",
                    );
                    return;
                  }

                  setGeneratingMeet(true);
                  try {
                    // Use the app's http wrapper which includes auth headers automatically
                    const { request } = await import("@/lib/http");

                    // Get attendee emails
                    const attendeeEmails = f.attendees
                      .map((id) => people.find((p) => p.id === id)?.email)
                      .filter(Boolean);

                    const response = await request(
                      "POST",
                      "/api/meetings/generate-meet-link",
                      {
                        body: {
                          title: f.title,
                          startTime: fromLocalInput(f.due_at), // Convert to ISO format
                          endTime: f.ends_at
                            ? fromLocalInput(f.ends_at)
                            : fromLocalInput(f.due_at),
                          attendees: attendeeEmails,
                          description: f.notes || "",
                        },
                      },
                    );

                    // Backend returns: { success: true, data: { meeting_link: "..." } }
                    if (response.success && response.data?.meeting_link) {
                      setF({ ...f, meeting_link: response.data.meeting_link });
                      toast.success("Google Meet link generated! 🎉");
                    } else if (response.meeting_link) {
                      // Fallback: data might be at root level
                      setF({ ...f, meeting_link: response.meeting_link });
                      toast.success("Google Meet link generated! 🎉");
                    } else {
                      throw new Error(
                        response.message || "Failed to generate Meet link",
                      );
                    }
                  } catch (error) {
                    console.error("Generate Meet link error:", error);
                    toast.error(
                      error.message ||
                        "Failed to generate Meet link. Please try again.",
                    );
                  } finally {
                    setGeneratingMeet(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-blue-700 hover:to-blue-800 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {generatingMeet ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M15 12c0 1.654-1.346 3-3 3s-3-1.346-3-3 1.346-3 3-3 3 1.346 3 3zm9-.449s-4.252 8.449-11.985 8.449c-7.18 0-12.015-8.449-12.015-8.449s4.446-7.551 12.015-7.551c7.694 0 11.985 7.551 11.985 7.551zm-7 .449c0-2.757-2.243-5-5-5s-5 2.243-5 5 2.243 5 5 5 5-2.243 5-5z" />
                    </svg>
                    🔗 Auto-generate Google Meet
                  </>
                )}
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {isStansteadImmigration
              ? 'Click "Auto-generate Google Meet" to automatically create a Meet link, or enter any video conference link manually'
              : "Enter a full URL starting with https:// (e.g., Zoom, Google Meet, Teams)"}
          </p>
        </Field>
      )}
      <Field label="Owner" className={isMeeting ? "" : "sm:col-span-2"}>
        <AssigneeSelect
          value={f.assigned_to}
          onChange={(v) => setF({ ...f, assigned_to: v })}
          allowEmpty
        />
      </Field>
      {isMeeting && people.length > 1 && (
        <Field label="Attendees" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            {people.map((p) => {
              const on = f.attendees.includes(p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() =>
                    setF({
                      ...f,
                      attendees: on
                        ? f.attendees.filter((x) => x !== p.id)
                        : [...f.attendees, p.id],
                    })
                  }
                  className={`rounded-full border px-3 py-1 text-[13px] font-medium transition-colors ${on ? "border-orange-600 bg-orange-600 text-white" : "border-mist-3 bg-white text-slate-600 hover:border-orange-400"}`}
                >
                  {p.full_name}
                </button>
              );
            })}
          </div>
        </Field>
      )}
      <Field
        label={isMeeting ? "Agenda / notes" : "Notes"}
        className="sm:col-span-2"
      >
        <Textarea
          value={f.notes}
          onChange={(e) => setF({ ...f, notes: e.target.value })}
        />
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <button className="btn-primary" disabled={m.isPending}>
          {m.isPending && <Loader2 size={16} className="animate-spin" />}
          {followUp
            ? "Save"
            : isMeeting
              ? "Schedule meeting"
              : f.type === "reminder"
                ? "Set reminder"
                : "Schedule"}
        </button>
      </div>
    </form>
  );
}

// ---------------- Task form ----------------
export function TaskForm({ task, leadId, clientId, onDone }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "todo",
    priority: task?.priority ?? "medium",
    due_at: task?.due_at ? toLocalInput(task.due_at) : "",
    assigned_to: task?.assigned_to ?? null,
  });
  const m = useMutation({
    mutationFn: async () => {
      const payload = {
        title: f.title,
        description: f.description || null,
        status: f.status,
        priority: f.priority,
        due_at: fromLocalInput(f.due_at),
        assigned_to: f.assigned_to,
      };
      return task
        ? updateTask(task.id, payload)
        : createTask({
            ...payload,
            lead_id: leadId ?? null,
            client_id: clientId ?? null,
          });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast.success(task ? "Task updated" : "Task created");
      onDone();
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate();
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <Field label="Title *" className="sm:col-span-2">
        <Input
          required
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
        />
      </Field>
      <Field label="Description" className="sm:col-span-2">
        <Textarea
          value={f.description}
          onChange={(e) => setF({ ...f, description: e.target.value })}
        />
      </Field>
      <Field label="Status">
        <Select
          value={f.status}
          onChange={(e) => setF({ ...f, status: e.target.value })}
          options={enumOptions(TASK_STATUSES)}
        />
      </Field>
      <Field label="Priority">
        <Select
          value={f.priority}
          onChange={(e) => setF({ ...f, priority: e.target.value })}
          options={enumOptions(TASK_PRIORITIES)}
        />
      </Field>
      <Field label="Due">
        <Input
          type="datetime-local"
          value={f.due_at}
          onChange={(e) => setF({ ...f, due_at: e.target.value })}
        />
      </Field>
      <Field label="Assigned to">
        <AssigneeSelect
          value={f.assigned_to}
          onChange={(v) => setF({ ...f, assigned_to: v })}
          allowEmpty
        />
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <button className="btn-primary" disabled={m.isPending}>
          {m.isPending && <Loader2 size={16} className="animate-spin" />}
          {task ? "Save" : "Create task"}
        </button>
      </div>
    </form>
  );
}
