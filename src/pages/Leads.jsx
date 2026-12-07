import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Papa from "papaparse";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  Facebook,
  Globe,
  Mail,
  Megaphone,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Share2,
  Store,
  Target,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  Users,
  X,
  Minus,
  Maximize2,
} from "lucide-react";
import {
  bulkAssignLeads,
  bulkDeleteLeads,
  deleteLead,
  exportLeads,
  getDashboardStats,
  getLeads,
  getMasters,
  getProfiles,
  importLeads,
  logCall,
} from "@/lib/api";
import { errMsg } from "@/lib/http";
import { useAuth } from "@/lib/auth";
import { telUri } from "@/lib/phone";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  ACTIVE_LEAD_STATUSES,
  normalizeLeadStatus,
  label,
} from "@/lib/types";
import {
  ConfirmDialog,
  Modal,
  Select,
  Spinner,
  enumOptions,
  fmtDate,
  fmtRelative,
  money,
  Avatar,
  toneOf,
} from "@/components/ui";
import { ModuleHeader } from "@/components/Layout";
import { LeadForm } from "@/components/forms";
import { useStages } from "@/lib/stages";

const PAGE_SIZES = [25, 50, 100, 150, 200];
const SORTS = [
  { value: "created_at", label: "Date added" },
  { value: "name", label: "Name" },
  { value: "status", label: "Status" },
  { value: "estimated_value", label: "Value" },
  { value: "updated_at", label: "Last updated" },
];
const SOURCE_ICON = {
  website: Globe,
  referral: Share2,
  social_media: Users,
  facebook: Facebook,
  phone: Phone,
  walk_in: Store,
  advertisement: Megaphone,
  other: MoreHorizontal,
};

function StatusPill({ value }) {
  const { labelOf, colorOf } = useStages();
  const c = colorOf(value);
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold"
      style={{ color: c, background: c + "17" }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
      {labelOf(value)}
    </span>
  );
}
function SourceChip({ value }) {
  const Icon = SOURCE_ICON[value] ?? MoreHorizontal;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-mist px-2.5 py-1 text-[12.5px] font-semibold text-slate-600">
      <Icon size={13} className="text-slate-400" />
      {label(value)}
    </span>
  );
}

export default function Leads() {
  const { isAdmin, profile } = useAuth();
  const qc = useQueryClient();
  const {
    keys: stageKeys,
    openKeys,
    labelOf: stageLabel,
    colorOf: stageColor,
  } = useStages();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const status = params.get("status") ?? "";
  const source = params.get("source") ?? "";
  const sourceDataset = params.get("source_dataset") ?? "";
  const assigned = params.get("assigned") ?? "";
  const myAssigned = isAdmin && !!profile?.id && assigned === "my_assigned";
  const noPhone = params.get("no_phone") === "1";
  const noEmail = params.get("no_email") === "1";
  const neverContacted = params.get("never_contacted") === "1";
  const converted = params.get("converted") === "1";
  const createdBy = params.get("created_by") ?? "";
  const dateFrom = params.get("date_from") ?? "";
  const dateTo = params.get("date_to") ?? "";
  const minValue = params.get("min_value") ?? "";
  const maxValue = params.get("max_value") ?? "";
  const sort = params.get("sort") ?? "created_at";
  const dir = params.get("dir") ?? "desc";
  const page = Number(params.get("page") ?? 0);
  const pageSize = Math.min(
    200,
    Math.max(25, Number(params.get("size")) || 25),
  );
  const setP = (k, v) => {
    const n = new URLSearchParams(params);
    if (v) n.set(k, v);
    else n.delete(k);
    if (k !== "page") n.delete("page");
    setParams(n, { replace: true });
  };

  const [modal, setModal] = useState(params.get("new") ? "new" : null);
  // "New lead" in the top bar works even when you are already on this page
  useEffect(() => {
    if (!params.get("new")) return;
    setModal("new");
    const n = new URLSearchParams(params);
    n.delete("new");
    setParams(n, { replace: true });
  }, [params, setParams]);
  const [del, setDel] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [selectAllMatching, setSelectAllMatching] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [bulkDelOpen, setBulkDelOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  // The full filter set — shared by the list query and the bulk actions, so a
  // "select all matching" assign/delete uses exactly what's on screen.
  const filterParams = {
    search,
    status,
    source,
    source_dataset: sourceDataset,
    assigned_to: myAssigned ? profile.id : assigned,
    no_phone: noPhone ? "1" : undefined,
    no_email: noEmail ? "1" : undefined,
    never_contacted: neverContacted ? "1" : undefined,
    converted: converted ? "1" : undefined,
    created_by: createdBy || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    min_value: minValue || undefined,
    max_value: maxValue || undefined,
  };

  const leads = useQuery({
    queryKey: ["leads", { ...filterParams, sort, dir, page: myAssigned ? 0 : page, pageSize: myAssigned ? 500 : pageSize, myAssigned }],
    queryFn: async () => {
      if (!myAssigned) return getLeads({ ...filterParams, sort, dir, page, pageSize });
      const batchSize = 500;
      const first = await getLeads({ ...filterParams, sort, dir, page: 0, pageSize: batchSize });
      const all = [...(first.rows ?? [])];
      for (let i = 1; i < Math.ceil((first.count ?? all.length) / batchSize); i++) {
        const next = await getLeads({ ...filterParams, sort, dir, page: i, pageSize: batchSize });
        all.push(...(next.rows ?? []));
      }
      const id = String(profile.id);
      const unique = new Map();
      for (const lead of all) {
        if (String(lead.assigned_to ?? lead.assignee?.id ?? "") === id) unique.set(lead.id, lead);
      }
      return { rows: [...unique.values()], count: unique.size };
    },
    placeholderData: myAssigned ? undefined : (p, previousQuery) => previousQuery?.queryKey?.[1]?.myAssigned ? undefined : p,
  });
  // counts per stage + money in the pipeline (same numbers as the Overview page)
  const stats = useQuery({
    queryKey: ["dashboard", 30],
    queryFn: () => getDashboardStats(30),
  });
  const profiles = useQuery({
    queryKey: ["profiles"],
    queryFn: getProfiles,
    enabled: isAdmin,
  });
  // Source filter options come from the admin-managed Masters list.
  const sources = useQuery({
    queryKey: ["masters", "lead_source"],
    queryFn: () => getMasters("lead_source"),
  });
  const remove = useMutation({
    mutationFn: deleteLead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Lead deleted");
      setDel(null);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  // Log an outbound call when the row's Call link is used, so it reaches Reports.
  const logCallM = useMutation({
    mutationFn: (id) => logCall(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employee_performance"] });
      qc.invalidateQueries({ queryKey: ["agent-outreach"] });
    },
  });

  const assignMutation = useMutation({
    mutationFn: ({ assigned_to, mode }) =>
      selectAllMatching && !myAssigned
        ? bulkAssignLeads({
            assigned_to,
            mode,
            all: true,
            filter: filterParams,
          })
        : bulkAssignLeads({ assigned_to, mode, ids: Array.from(selected) }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`${res?.modified ?? 0} lead(s) updated`);
      clearSelection();
      setAssignOpen(false);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const bulkDelete = useMutation({
    mutationFn: () =>
      selectAllMatching && !myAssigned
        ? bulkDeleteLeads({ all: true, filter: filterParams })
        : bulkDeleteLeads({ ids: Array.from(selected) }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`${res?.deleted ?? 0} lead(s) deleted`);
      clearSelection();
      setBulkDelOpen(false);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const count = leads.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const rows = myAssigned ? (leads.data?.rows ?? []).slice(page * pageSize, (page + 1) * pageSize) : leads.data?.rows ?? [];
  const by = stats.data?.leads_by_status ?? {};
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  const open = openKeys.reduce((n, key) => n + (by[key] || 0), 0);
  const filtersOn = !!(
    search ||
    source ||
    sourceDataset ||
    assigned ||
    status ||
    noPhone ||
    noEmail ||
    neverContacted ||
    converted ||
    createdBy ||
    dateFrom ||
    dateTo ||
    minValue ||
    maxValue
  );
  // How many of the "More filters" are active (for the badge on the button).
  const moreCount = [
    noEmail,
    neverContacted,
    converted,
    createdBy,
    dateFrom,
    dateTo,
    minValue,
    maxValue,
  ].filter(Boolean).length;

  const pageIds = rows.map((l) => l.id);
  const allOnPageChecked =
    pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const toggleOne = (id) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAllOnPage = () =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (allOnPageChecked) pageIds.forEach((id) => n.delete(id));
      else pageIds.forEach((id) => n.add(id));
      return n;
    });
  const clearSelection = () => {
    setSelected(new Set());
    setSelectAllMatching(false);
  };
  // reset selection whenever the visible set changes
  useEffect(() => {
    setSelected(new Set());
    setSelectAllMatching(false);
  }, [
    page,
    pageSize,
    search,
    status,
    source,
    sourceDataset,
    assigned,
    sort,
    dir,
  ]);
  const selectedCount = selectAllMatching ? count : selected.size;
  // Does any lead being assigned already have an owner? If not, it's a first-time
  // assignment and the Transfer/Keep-in-both choice is meaningless — we hide it.
  const assigningToOwned = selectAllMatching
    ? assigned !== "unassigned"
    : (leads.data?.rows || []).some((l) => selected.has(l.id) && l.assignee);

  async function doExport() {
    try {
      const all = await exportLeads();
      const csv = Papa.unparse(
        all.map((l) => ({
          name: l.name,
          phone: l.phone,
          email: l.email,
          company: l.company,
          address: l.address,
          source: l.source,
          status: l.status,
          estimated_value: l.estimated_value,
          assigned_to: l.assignee?.full_name ?? "",
          notes: l.notes,
          created_at: l.created_at,
        })),
      );
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`Exported ${all.length} leads`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  const CARDS = [
    {
      icon: Users,
      label: "All leads",
      value: total,
      c: "#DB2777",
      bg: "#FCE7F3",
      hint: `${by.junk || 0} junk leads`,
    },
    {
      icon: Target,
      label: "Open leads",
      value: open,
      c: "#7C3AED",
      bg: "#EDE9FE",
      hint: `${money(stats.data?.pipeline_value ?? 0)} possible`,
    },
    {
      icon: UserPlus,
      label: "New (last 30 days)",
      value: stats.data?.new_leads ?? 0,
      c: "#2563EB",
      bg: "#DBEAFE",
      hint: `${by.new_lead || 0} not contacted yet`,
    },
    {
      icon: Trophy,
      label: "Sale Done",
      value: by.sale_done || 0,
      c: "#16A34A",
      bg: "#DCFCE7",
      hint: `${stats.data?.conversion_rate ?? 0}% conversion`,
    },
  ];

  const actions = (l) => (
    <div
      className="flex justify-end gap-0.5"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-ink"
        title="Edit"
        aria-label={`Edit ${l.name}`}
        onClick={() => setModal(l)}
      >
        <Pencil size={15} />
      </button>
      {isAdmin && (
        <button
          className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-700"
          title="Delete"
          aria-label={`Delete ${l.name}`}
          onClick={() => setDel(l)}
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );

  return (
    <div>
      <ModuleHeader
        moduleKey="leads"
        title="Leads"
        subtitle="Everyone who asked about your services — from first call to closed deal."
        actions={
          <>
            <button
              className="btn-secondary"
              onClick={() => setImportOpen(true)}
            >
              <Upload size={16} /> Import
            </button>
            <button className="btn-secondary" onClick={doExport}>
              <Download size={16} /> Export
            </button>
            <button className="btn-primary" onClick={() => setModal("new")}>
              <Plus size={16} /> New lead
            </button>
          </>
        }
      />

      {/* ---------- stats ---------- */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {CARDS.map((s) => (
          <div key={s.label} className="card flex items-center gap-3.5 p-4">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{ background: s.bg, color: s.c }}
            >
              <s.icon size={21} />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-slate-500">
                {s.label}
              </p>
              <p className="truncate text-[22px] font-extrabold leading-tight text-ink num">
                {stats.isLoading ? "–" : s.value}
              </p>
              <p className="hidden truncate text-[11.5px] text-slate-400 sm:block">
                {s.hint}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        {/* ---------- toolbar ---------- */}
        <div className="flex flex-col gap-3 border-b border-mist-2 p-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="input pl-9 pr-9"
              placeholder="Search name, email, phone, company…"
              value={search}
              onChange={(e) => setP("q", e.target.value)}
            />
            {search && (
              <button
                onClick={() => setP("q", "")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-ink"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <div className="sm:w-44">
              <Select
                value={source}
                onChange={(e) => setP("source", e.target.value)}
                options={
                  (sources.data ?? []).length
                    ? sources.data.map((s) => ({
                        value: s.key,
                        label: s.label,
                      }))
                    : enumOptions(LEAD_SOURCES)
                }
                placeholder="All sources"
              />
            </div>
            {isAdmin && (
              <div className="sm:w-48">
                <Select
                  value={assigned}
                  onChange={(e) => setP("assigned", e.target.value)}
                  options={[
                    ...(profile?.id ? [{ value: "my_assigned", label: "Assigned to Me" }] : []),
                    { value: "unassigned", label: "Unassigned" },
                    ...(profiles.data ?? []).map((p) => ({
                      value: p.id,
                      label: p.full_name,
                    })),
                  ]}
                  placeholder="All team members"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setP("no_phone", noPhone ? "" : "1")}
              title="Show only leads with no phone number"
              className={clsx(
                "inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors",
                noPhone
                  ? "border-rose-300 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              )}
            >
              <Phone size={14} /> No phone
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={clsx(
                "inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors",
                moreOpen || moreCount
                  ? "border-teal-300 bg-teal-50 text-teal-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              )}
            >
              More filters
              {moreCount > 0 && (
                <span className="rounded-full bg-teal-600 px-1.5 text-[11px] font-bold text-white">
                  {moreCount}
                </span>
              )}
            </button>
            <div className="col-span-2 flex gap-2 sm:col-span-1">
              <div className="flex-1 sm:w-40">
                <Select
                  value={sort}
                  onChange={(e) => setP("sort", e.target.value)}
                  options={SORTS}
                  aria-label="Sort by"
                />
              </div>
              <button
                className="btn-secondary px-3"
                title={
                  dir === "asc"
                    ? "Oldest / smallest first"
                    : "Newest / biggest first"
                }
                aria-label="Toggle sort direction"
                onClick={() => setP("dir", dir === "asc" ? "desc" : "asc")}
              >
                {dir === "asc" ? (
                  <ArrowUpNarrowWide size={16} />
                ) : (
                  <ArrowDownWideNarrow size={16} />
                )}
              </button>
            </div>
          </div>
          {moreOpen && (
            <div className="grid grid-cols-1 gap-3 border-t border-mist-2 bg-slate-50/60 px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
                {[
                  ["no_email", noEmail, "No email"],
                  ["never_contacted", neverContacted, "Never contacted"],
                  ["converted", converted, "Converted"],
                ].map(([key, on, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setP(key, on ? "" : "1")}
                    className={clsx(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      on
                        ? "border-teal-300 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {isAdmin && (
                <label className="text-xs font-semibold text-slate-500">
                  Created / imported by
                  <div className="mt-1">
                    <Select
                      value={createdBy}
                      onChange={(e) => setP("created_by", e.target.value)}
                      options={(profiles.data ?? []).map((p) => ({
                        value: p.id,
                        label: p.full_name,
                      }))}
                      placeholder="Anyone"
                    />
                  </div>
                </label>
              )}
              <label className="text-xs font-semibold text-slate-500">
                Added from
                <input
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => setP("date_from", e.target.value)}
                  className="mt-1 block h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Added to
                <input
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => setP("date_to", e.target.value)}
                  className="mt-1 block h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-500">
                  Min value
                  <input
                    type="number"
                    value={minValue}
                    onChange={(e) => setP("min_value", e.target.value)}
                    placeholder="0"
                    className="mt-1 block h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  />
                </label>
                <label className="text-xs font-semibold text-slate-500">
                  Max value
                  <input
                    type="number"
                    value={maxValue}
                    onChange={(e) => setP("max_value", e.target.value)}
                    placeholder="Any"
                    className="mt-1 block h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
        {/* ---------- stage tabs ---------- */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-mist-2 bg-slate-50/60 px-3 py-2 [scrollbar-width:none]">
          {[
            ["", "All", total],
            ...stageKeys.map((st) => [st, stageLabel(st), by[st] || 0]),
          ].map(([v, l, n]) => {
            const on = status === v;
            return (
              <button
                key={v || "all"}
                onClick={() => setP("status", v)}
                className={clsx(
                  "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition",
                  on
                    ? "bg-white text-ink shadow-card ring-1 ring-mist-2"
                    : "text-slate-500 hover:bg-white/70 hover:text-ink",
                )}
              >
                {v && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: stageColor(v) }}
                  />
                )}
                {l}
                <span
                  className={clsx(
                    "rounded-full px-1.5 text-[11px] font-bold num",
                    on ? "bg-teal-600 text-white" : "bg-mist-2 text-slate-500",
                  )}
                >
                  {n}
                </span>
              </button>
            );
          })}
          {filtersOn && (
            <button
              onClick={() =>
                setParams(new URLSearchParams(), { replace: true })
              }
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-teal-700 hover:bg-teal-50"
            >
              <X size={13} /> Clear filters
            </button>
          )}
        </div>

        {/* ---------- list ---------- */}
        {leads.isLoading ? (
          <Spinner />
        ) : leads.error ? (
          <p className="p-4 text-amber-600">{errMsg(leads.error)}</p>
        ) : !rows.length ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCE7F3] text-[#DB2777]">
              <Users size={26} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-ink">
              {filtersOn ? "No leads match" : "No leads yet"}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {filtersOn
                ? "Try a different search, stage or source."
                : "Add your first lead, or import a list from a CSV file."}
            </p>
            <div className="mt-4 flex gap-2">
              {filtersOn && (
                <button
                  className="btn-secondary"
                  onClick={() =>
                    setParams(new URLSearchParams(), { replace: true })
                  }
                >
                  Clear filters
                </button>
              )}
              <button className="btn-primary" onClick={() => setModal("new")}>
                <Plus size={16} /> New lead
              </button>
            </div>
          </div>
        ) : (
          <>
            {isAdmin && selectedCount > 0 && (
              <div className="flex flex-wrap items-center gap-3 border-b border-teal-200 bg-teal-50 px-5 py-2.5 text-[13px]">
                <span className="font-semibold text-teal-900">
                  {selectedCount} selected
                </span>
                {allOnPageChecked &&
                  !myAssigned &&
                  !selectAllMatching &&
                  count > rows.length && (
                    <button
                      className="font-semibold text-teal-700 underline hover:text-teal-900"
                      onClick={() => setSelectAllMatching(true)}
                    >
                      Select all {count} matching
                    </button>
                  )}
                <button
                  className="btn-primary ml-auto py-1.5"
                  onClick={() => setAssignOpen(true)}
                >
                  <UserPlus size={15} /> Assign to…
                </button>
                <button
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                  onClick={() => setBulkDelOpen(true)}
                >
                  <Trash2 size={15} /> Delete
                </button>
                <button
                  className="btn-secondary py-1.5"
                  onClick={clearSelection}
                >
                  Clear
                </button>
              </div>
            )}
            {/* desktop table */}
            <div
              className={clsx(
                "hidden overflow-x-auto transition-opacity lg:block",
                leads.isFetching && "opacity-70",
              )}
            >
              <table className="w-full text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-mist-2 text-[11.5px] font-bold uppercase tracking-[.08em] text-slate-500">
                    {isAdmin && (
                      <th className="w-0 py-3 pl-5 pr-2">
                        <input
                          type="checkbox"
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-teal-600"
                          checked={allOnPageChecked}
                          onChange={toggleAllOnPage}
                          aria-label="Select all on this page"
                        />
                      </th>
                    )}
                    <th
                      className={clsx("py-3 pr-3", isAdmin ? "pl-2" : "pl-5")}
                    >
                      Lead
                    </th>
                    <th className="px-3">Contact</th>
                    <th className="px-3">Stage</th>
                    <th className="px-3">Source</th>
                    <th className="px-3 text-right">Value</th>
                    <th className="px-3">Assigned to</th>
                    <th className="px-3">Added</th>
                    <th className="pr-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist">
                  {rows.map((l) => (
                    <tr
                      key={l.id}
                      className="group cursor-pointer transition-colors hover:bg-teal-50/40"
                      onClick={() => navigate(`/leads/${l.id}`)}
                    >
                      {isAdmin && (
                        <td
                          className="w-0 pl-5 pr-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-teal-600"
                            checked={selected.has(l.id)}
                            onChange={() => toggleOne(l.id)}
                            aria-label={`Select ${l.name}`}
                          />
                        </td>
                      )}
                      <td
                        className={clsx("py-3 pr-3", isAdmin ? "pl-2" : "pl-5")}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={l.name} size={38} />
                          <div className="min-w-0">
                            <Link
                              to={`/leads/${l.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="block max-w-[220px] truncate text-[14.5px] font-bold text-ink group-hover:text-teal-700"
                            >
                              {l.name}
                            </Link>
                            {l.company ? (
                              <p className="flex max-w-[220px] items-center gap-1 truncate text-[12.5px] text-slate-500">
                                <Building2
                                  size={12}
                                  className="shrink-0 text-slate-400"
                                />
                                <span className="truncate">{l.company}</span>
                              </p>
                            ) : (
                              <p className="text-[12.5px] text-slate-300">
                                No company
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3">
                        {l.phone || l.email ? (
                          <div className="space-y-0.5 text-[12.5px]">
                            {l.phone && (
                              <a
                                href={telUri(l.phone)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  logCallM.mutate(l.id);
                                }}
                                className="flex items-center gap-1.5 font-medium text-slate-700 hover:text-teal-700 num"
                              >
                                <Phone size={12} className="text-slate-400" />{" "}
                                {l.phone}
                              </a>
                            )}
                            {l.email && (
                              <a
                                href={`mailto:${l.email}`}
                                onClick={(e) => e.stopPropagation()}
                                className="flex max-w-[230px] items-center gap-1.5 text-slate-500 hover:text-teal-700"
                              >
                                <Mail
                                  size={12}
                                  className="shrink-0 text-slate-400"
                                />{" "}
                                <span className="truncate">{l.email}</span>
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">No contact</span>
                        )}
                      </td>
                      <td className="px-3">
                        <StatusPill value={l.status} />
                      </td>
                      <td className="px-3">
                        <SourceChip value={l.source} />
                      </td>
                      <td
                        className={clsx(
                          "px-3 text-right text-[14px] font-bold num",
                          Number(l.estimated_value)
                            ? "text-ink"
                            : "text-slate-300",
                        )}
                      >
                        {money(l.estimated_value)}
                      </td>
                      <td className="px-3">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          {l.assignee ? (
                            <span className="flex items-center gap-2 text-[13px] font-medium text-slate-700">
                              <Avatar name={l.assignee.full_name} size={24} />
                              {l.assignee.full_name}
                            </span>
                          ) : (
                            <span className="text-[12.5px] text-slate-400">
                              Unassigned
                            </span>
                          )}
                          {l.shared_with?.length > 0 && (
                            <span
                              className="rounded-full bg-teal-100 px-1.5 py-0.5 text-[11px] font-bold text-teal-700"
                              title={`Also: ${l.shared_with
                                .map((s) => s.full_name)
                                .join(", ")}`}
                            >
                              +{l.shared_with.length}
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className="whitespace-nowrap px-3 text-[12.5px] text-slate-500"
                        title={fmtDate(l.created_at)}
                      >
                        {fmtRelative(l.created_at)}
                      </td>
                      <td className="pr-4">{actions(l)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* phone / tablet cards */}
            <ul className="divide-y divide-mist lg:hidden">
              {rows.map((l) => (
                <li key={l.id}>
                  <div
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/leads/${l.id}`)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && navigate(`/leads/${l.id}`)
                    }
                    className="flex cursor-pointer items-start gap-3 p-4 active:bg-slate-50"
                  >
                    <Avatar name={l.name} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">
                            {l.name}
                          </p>
                          <p className="truncate text-[12.5px] text-slate-500">
                            {[l.company, l.phone].filter(Boolean).join(" · ") ||
                              l.email ||
                              "—"}
                          </p>
                        </div>
                        <span className="shrink-0 text-[14px] font-bold text-ink num">
                          {money(l.estimated_value)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <StatusPill value={l.status} />
                        <SourceChip value={l.source} />
                      </div>
                      <p className="mt-1.5 truncate text-[12px] text-slate-400">
                        {fmtRelative(l.created_at)}
                        {l.assignee && (
                          <span className="text-slate-500">
                            {" "}
                            · {l.assignee.full_name}
                          </span>
                        )}
                        {l.shared_with?.length > 0 && (
                          <span className="font-semibold text-teal-700">
                            {" "}
                            +{l.shared_with.length}
                          </span>
                        )}
                      </p>
                    </div>
                    {actions(l)}
                  </div>
                </li>
              ))}
            </ul>

            {/* ---------- paging ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-mist-2 bg-slate-50/60 px-5 py-2.5 text-[12.5px] text-slate-500">
              <div className="flex items-center gap-3">
                <span>
                  Showing{" "}
                  <b className="text-ink num">
                    {count === 0 ? 0 : page * pageSize + 1}–
                    {Math.min(count, (page + 1) * pageSize)}
                  </b>{" "}
                  of <b className="text-ink num">{count}</b> leads
                </span>
                <label className="flex items-center gap-1.5 text-slate-500">
                  <span className="hidden sm:inline">Per page</span>
                  <select
                    className="rounded-lg border border-mist-2 bg-white px-2 py-1 text-[12.5px] font-semibold text-ink"
                    value={pageSize}
                    onChange={(e) =>
                      setP(
                        "size",
                        e.target.value === "25" ? "" : e.target.value,
                      )
                    }
                  >
                    {PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {pages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    className="rounded-lg p-1.5 hover:bg-white disabled:opacity-40"
                    disabled={page === 0}
                    onClick={() => setP("page", String(page - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: pages }, (_, i) => i)
                    .filter(
                      (i) =>
                        i === 0 || i === pages - 1 || Math.abs(i - page) <= 1,
                    )
                    .map((i, idx, arr) => (
                      <span key={i} className="flex items-center gap-1">
                        {idx > 0 && i - arr[idx - 1] > 1 && (
                          <span className="px-1">…</span>
                        )}
                        <button
                          onClick={() => setP("page", i ? String(i) : "")}
                          className={clsx(
                            "h-7 min-w-7 rounded-lg px-2 text-[12.5px] font-bold num",
                            i === page
                              ? "bg-teal-600 text-white"
                              : "hover:bg-white",
                          )}
                        >
                          {i + 1}
                        </button>
                      </span>
                    ))}
                  <button
                    className="rounded-lg p-1.5 hover:bg-white disabled:opacity-40"
                    disabled={page + 1 >= pages}
                    onClick={() => setP("page", String(page + 1))}
                    aria-label="Next page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Modal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={modal === "new" ? "New lead" : "Edit lead"}
        wide
      >
        {modal && (
          <LeadForm
            lead={modal === "new" ? undefined : modal}
            onDone={(saved) => {
              setModal(null);
              qc.invalidateQueries({ queryKey: ["dashboard"] });
              if (modal === "new") navigate(`/leads/${saved.id}`);
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        title="Delete lead"
        message={`Delete "${del?.name}" and all its follow-ups, documents and history? This cannot be undone.`}
        onConfirm={() => del && remove.mutate(del.id)}
        busy={remove.isPending}
      />
      <ConfirmDialog
        open={bulkDelOpen}
        onClose={() => setBulkDelOpen(false)}
        title={`Delete ${selectedCount} lead${selectedCount === 1 ? "" : "s"}`}
        message={`Permanently delete ${selectedCount} lead${
          selectedCount === 1 ? "" : "s"
        } and all their follow-ups, documents and history? This cannot be undone.`}
        onConfirm={() => bulkDelete.mutate()}
        busy={bulkDelete.isPending}
      />
      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        profiles={profiles.data ?? []}
      />
      <AssignLeadsModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        profiles={profiles.data ?? []}
        count={selectedCount}
        showModes={assigningToOwned}
        busy={assignMutation.isPending}
        onConfirm={(payload) => assignMutation.mutate(payload)}
      />
    </div>
  );
}

function AssignLeadsModal({
  open,
  onClose,
  profiles = [],
  count = 0,
  showModes = true,
  onConfirm,
  busy,
}) {
  const [agent, setAgent] = useState("");
  useEffect(() => {
    if (!open) setAgent("");
  }, [open]);
  const { profile } = useAuth();
  const roleLabel = (r) =>
    r === "super_admin" ? "Super Admin" : r === "admin" ? "Admin" : "Agent";
  // Allow the signed-in super admin to assign leads to themselves.
  const targets = profiles.filter(
    (p) => p.is_active !== false &&
      (p.role !== "super_admin" || p.id === profile?.id),
  );
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Assign ${count} lead${count === 1 ? "" : "s"}`}
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-slate-600">
            Assign to
          </label>
          <Select
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            options={targets.map((p) => ({
              value: p.id,
              label: `${p.full_name} — ${roleLabel(p.role)}${p.id === profile?.id ? " (You)" : ""}`,
            }))}
            placeholder="Choose an assignee…"
          />
        </div>
        {showModes ? (
          <>
            <p className="text-[12.5px] leading-relaxed text-slate-500">
              Some of these leads already belong to someone else — choose what
              happens:
            </p>
            <div className="space-y-2">
              {/* Primary / default: one lead = one person */}
              <button
                type="button"
                disabled={!agent || busy}
                onClick={() =>
                  onConfirm({ assigned_to: agent, mode: "transfer" })
                }
                className="w-full rounded-xl border-2 border-teal-500 bg-teal-500 p-3 text-left text-white transition hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="block text-[13.5px] font-bold">
                  Transfer{" "}
                  <span className="font-semibold text-teal-100">· default</span>
                </span>
                <span className="mt-0.5 block text-[12px] text-teal-50">
                  Give the lead to this person only. Removed from the previous
                  owner — one lead stays with one person. Stage &amp; history
                  kept as-is.
                </span>
              </button>
              {/* Secondary: share a lead across two people */}
              <button
                type="button"
                disabled={!agent || busy}
                onClick={() => onConfirm({ assigned_to: agent, mode: "share" })}
                className="w-full rounded-xl border border-mist-2 bg-white p-3 text-left transition hover:border-teal-400 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="block text-[13px] font-bold text-slate-600">
                  Keep in both{" "}
                  <span className="font-semibold text-slate-400">
                    · shares with 2 people
                  </span>
                </span>
                <span className="mt-0.5 block text-[12px] text-slate-500">
                  Add this person as well; the current owner also keeps the
                  lead. Use only when two people should work it together.
                </span>
              </button>
            </div>
          </>
        ) : (
          // First-time assignment (leads have no owner yet) — no choice needed.
          <button
            type="button"
            disabled={!agent || busy}
            onClick={() => onConfirm({ assigned_to: agent, mode: "transfer" })}
            className="w-full rounded-xl border-2 border-teal-500 bg-teal-500 px-4 py-2.5 text-center text-[14px] font-bold text-white transition hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Assign {count} lead{count === 1 ? "" : "s"}
          </button>
        )}
        {busy && (
          <p className="text-center text-[12.5px] text-slate-400">Updating…</p>
        )}
      </div>
    </Modal>
  );
}

function ImportModal({ open, onClose, profiles = [] }) {
  const qc = useQueryClient();
  const fileRef = useRef(null);
  const [datasetName, setDatasetName] = useState("");
  const [parsed, setParsed] = useState(null); // { all, withContact, sourceRows }
  const [onlyContact, setOnlyContact] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [pct, setPct] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const cancelRef = useRef(false);
  const rows = useMemo(
    () => (!parsed ? [] : onlyContact ? parsed.withContact : parsed.all),
    [parsed, onlyContact],
  );
  const preview = useMemo(() => rows.slice(0, 5), [rows]);

  // "NameEn" → "nameen", "Owner Name" → "owner_name"
  const cleanHeader = (value) =>
    String(value ?? "")
      .replace(/^﻿/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  const isBlank = (v) =>
    v === undefined ||
    v === null ||
    ["", "null", "none", "n/a", "na", "-", "undefined"].includes(
      String(v).trim().toLowerCase(),
    );
  const pickCell = (row, names) => {
    for (const name of names)
      if (!isBlank(row[name])) return String(row[name]).trim();
    return "";
  };
  // column names this importer understands (English exports often add "En", e.g. NameEn, BuildingNameEn)
  const COLS = {
    name: [
      "name",
      "full_name",
      "owner_name",
      "contact_name",
      "lead_name",
      "nameen",
      "name_en",
      "ownernameen",
      "owner_name_en",
      "customer_name",
      "client_name",
    ],
    phone: [
      "phone",
      "mobile",
      "mobile_number",
      "mobile_no",
      "phone_number",
      "phone_no",
      "contact_number",
      "mobileno",
      "whatsapp",
    ],
    email: ["email", "email_address", "e_mail", "mail"],
    company: [
      "company",
      "organisation",
      "organization",
      "developer",
      "company_name",
    ],
    staff: [
      "staff",
      "staff_name",
      "assigned_to",
      "owner",
      "agent",
      "sales_person",
      "salesperson",
    ],
    address: ["address", "location"],
    building: [
      "building",
      "building_name",
      "buildingnameen",
      "building_name_en",
      "project",
      "project_name",
      "projectnameen",
    ],
    unit: [
      "unit",
      "unit_no",
      "unit_number",
      "unitnumber",
      "flat_no",
      "apartment",
    ],
    area: [
      "area",
      "community",
      "areanameen",
      "area_name_en",
      "area_name",
      "district",
    ],
    country: [
      "country",
      "countrynameen",
      "country_name_en",
      "country_name",
      "nationality",
    ],
    size: ["size", "area_sqm", "size_sqm", "sqft", "size_sqft"],
    ptype: ["property_type", "propertytypeen", "property_type_en", "type"],
    party: ["procedurepartytypenameen", "party_type", "role"],
    procedure: [
      "procedurenameen",
      "procedure_name_en",
      "procedure",
      "transaction_type",
    ],
    value: [
      "procedurevalue",
      "procedure_value",
      "price",
      "transaction_value",
      "sale_value",
    ],
    date: ["date", "transaction_date", "procedure_date"],
  };
  const excelDate = (v) => {
    if (isBlank(v)) return "";
    const n = Number(v);
    if (Number.isFinite(n) && n > 20000 && n < 80000)
      return new Date(Math.round((n - 25569) * 86400000)).toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
      );
    return String(v)
      .trim()
      .replace(/T00:00:00(\.000)?Z?$/, "");
  };
  const money = (v) =>
    Number(v) > 0 ? "AED " + Number(v).toLocaleString("en-US") : "";
  const phoneKey = (v) => String(v || "").replace(/\D/g, "");

  const normaliseRows = (sourceRows) => {
    const staffIndex = new Map();
    profiles
      .filter((p) => p.is_active !== false)
      .forEach((p) => {
        const key = String(p.full_name || "")
          .trim()
          .toLocaleLowerCase();
        if (key && p.id) staffIndex.set(key, p.id);
      });
    // one lead per person: rows with the same name + phone/email are merged and their properties listed in notes
    const people = new Map();
    for (const raw of sourceRows) {
      const r = Object.fromEntries(
        Object.entries(raw).map(([k, v]) => [cleanHeader(k), v]),
      );
      const get = (k) => pickCell(r, COLS[k]);
      const name = get("name");
      if (!name) continue;
      const phone = get("phone"),
        email = get("email");
      const key =
        name.toLocaleLowerCase().replace(/\s+/g, " ") +
        "|" +
        (phoneKey(phone) || email.toLowerCase());
      const staff = get("staff");
      const staffId = staff
        ? staffIndex.get(staff.toLocaleLowerCase())
        : undefined;
      const unit = get("unit"),
        building = get("building"),
        area = get("area");
      const property = [
        [building, unit && "Unit " + unit, area].filter(Boolean).join(", "),
        [get("ptype"), get("size") && get("size") + " sq m"]
          .filter(Boolean)
          .join(", "),
        [get("party"), get("procedure")].filter(Boolean).join(", "),
        money(get("value")),
        excelDate(get("date")),
      ]
        .filter(Boolean)
        .join(" · ");
      let p = people.get(key);
      if (!p) {
        p = {
          name,
          phone,
          email,
          company: get("company"),
          address: [
            get("address"),
            building,
            unit && "Unit " + unit,
            area,
            get("country"),
          ]
            .filter(Boolean)
            .join(", "),
          source: pickCell(r, ["source", "lead_source"])
            .toLowerCase()
            .replace(/\s+/g, "_"),
          status: normalizeLeadStatus(
            pickCell(r, ["crm_status", "lead_stage", "stage"]),
          ),
          estimated_value: pickCell(r, ["estimated_value", "amount"]),
          baseNotes: [
            pickCell(r, ["notes", "remarks", "comments"]),
            pickCell(r, ["status", "lead_status", "excel_status"])
              ? `Excel Status: ${pickCell(r, ["status", "lead_status", "excel_status"])}`
              : "",
            staff
              ? `Excel Staff: ${staff}${staffId ? "" : " (not matched to a CRM employee; left unassigned)"}`
              : "",
          ].filter(Boolean),
          properties: [],
          assigned_to: staffId,
        };
        people.set(key, p);
      }
      if (!p.phone && phone) p.phone = phone;
      if (!p.email && email) p.email = email;
      if (property && !p.properties.includes(property))
        p.properties.push(property);
    }
    const MAX_LINES = 15;
    const all = [...people.values()].map(
      ({ baseNotes, properties, assigned_to, ...lead }) => {
        const list = properties.slice(0, MAX_LINES).map((x) => "• " + x);
        if (properties.length > MAX_LINES)
          list.push(`• …and ${properties.length - MAX_LINES} more`);
        const notes = [
          ...baseNotes,
          properties.length
            ? `Properties (${properties.length}):\n${list.join("\n")}`
            : "",
        ]
          .filter(Boolean)
          .join("\n");
        if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email))
          lead.email = ""; // a bad email would make the row fail
        return {
          ...lead,
          notes,
          propertyCount: properties.length,
          ...(assigned_to ? { assigned_to } : {}),
        };
      },
    );
    return {
      all,
      withContact: all.filter((r) => r.phone || r.email),
      sourceRows: sourceRows.length,
    };
  };

  async function unzipXlsx(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const decoder = new TextDecoder();
    const entries = new Map();
    let offset = 0;
    while (
      offset + 30 < bytes.length &&
      view.getUint32(offset, true) === 0x04034b50
    ) {
      const method = view.getUint16(offset + 8, true);
      const compressedSize = view.getUint32(offset + 18, true);
      const nameLength = view.getUint16(offset + 26, true);
      const extraLength = view.getUint16(offset + 28, true);
      const name = decoder.decode(
        bytes.slice(offset + 30, offset + 30 + nameLength),
      );
      const dataStart = offset + 30 + nameLength + extraLength;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);
      let content;
      if (method === 0) content = compressed;
      else if (method === 8 && typeof DecompressionStream !== "undefined") {
        const stream = new Blob([compressed])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"));
        content = new Uint8Array(await new Response(stream).arrayBuffer());
      } else
        throw new Error(
          "This Excel file uses unsupported compression. Save it as .xlsx or CSV and try again.",
        );
      entries.set(name, decoder.decode(content));
      offset = dataStart + compressedSize;
    }
    const xml = (path) => {
      const value = entries.get(path);
      if (!value) throw new Error(`Excel workbook is missing ${path}`);
      return new DOMParser().parseFromString(value, "application/xml");
    };
    // Some exporters namespace-prefix every OOXML tag (<x:worksheet>,
    // <x:sheet>, <x:row>, <x:c>) instead of writing them plain. Match on
    // localName so both styles parse identically.
    const byTag = (node, local) =>
      [...node.getElementsByTagName("*")].filter(
        (el) => el.localName === local,
      );
    const firstByTag = (node, local) => byTag(node, local)[0] || null;
    const relIdOf = (el) =>
      el.getAttribute("r:id") ||
      [...el.attributes].find((a) => a.localName === "id")?.value ||
      null;
    const sharedDoc = entries.has("xl/sharedStrings.xml")
      ? xml("xl/sharedStrings.xml")
      : null;
    const shared = sharedDoc
      ? byTag(sharedDoc, "si").map((si) =>
          byTag(si, "t")
            .map((t) => t.textContent)
            .join(""),
        )
      : [];
    const workbook = xml("xl/workbook.xml");
    const firstSheet = firstByTag(workbook, "sheet");
    if (!firstSheet) throw new Error("No worksheet found in this Excel file.");
    const relId = relIdOf(firstSheet);
    const rels = xml("xl/_rels/workbook.xml.rels");
    const relation = byTag(rels, "Relationship").find(
      (r) => r.getAttribute("Id") === relId,
    );
    if (!relation)
      throw new Error(
        "Could not locate the first worksheet in this Excel file.",
      );
    const target = relation.getAttribute("Target").replace(/^\//, "");
    const sheetPath = target.startsWith("xl/")
      ? target
      : `xl/${target.replace(/^\.\//, "")}`;
    const sheet = xml(sheetPath);
    const rows = byTag(sheet, "row");
    if (!rows.length) return [];
    const matrix = rows.map((row) => {
      const values = [];
      byTag(row, "c").forEach((cell) => {
        const letters =
          (cell.getAttribute("r") || "A1").match(/[A-Z]+/i)?.[0] || "A";
        let col = 0;
        for (const ch of letters.toUpperCase())
          col = col * 26 + ch.charCodeAt(0) - 64;
        const type = cell.getAttribute("t");
        const value =
          type === "inlineStr"
            ? byTag(cell, "t")
                .map((t) => t.textContent)
                .join("")
            : (firstByTag(cell, "v")?.textContent ?? "");
        values[col - 1] = type === "s" ? (shared[Number(value)] ?? "") : value;
      });
      return values;
    });
    const headers = (matrix.shift() || []).map(cleanHeader);
    return matrix.map((cells) =>
      Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ""])),
    );
  }

  async function parse(file) {
    setDatasetName(file.name);
    try {
      const extension = file.name.split(".").pop().toLowerCase();
      let sourceRows;
      if (["xlsx", "xlsm"].includes(extension))
        sourceRows = await unzipXlsx(file);
      else if (extension === "csv") {
        const result = await new Promise((resolve, reject) =>
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: resolve,
            error: reject,
          }),
        );
        sourceRows = result.data;
      } else
        throw new Error(
          "Please upload an .xlsx or .csv file. Legacy .xls files are not supported; save them as .xlsx first.",
        );
      const result = normaliseRows(sourceRows);
      if (!result.all.length) {
        setParsed(null);
        toast.error(
          "No lead rows found. The file needs a name column, such as Name, Owner Name or NameEn.",
        );
      } else {
        setParsed(result);
        toast.success(
          `Found ${result.all.length.toLocaleString()} people in ${result.sourceRows.toLocaleString()} rows`,
        );
      }
    } catch (e) {
      toast.error(e.message || "Could not read this file");
    }
  }
  function reset() {
    setParsed(null);
    setDatasetName("");
    setProgress("");
    if (fileRef.current) fileRef.current.value = "";
  }
  function requestCancel() {
    if (busy) {
      cancelRef.current = true;
      setCancelling(true);
    } else {
      onClose();
    }
  }
  async function submit() {
    setBusy(true);
    cancelRef.current = false;
    setCancelling(false);
    setPct(0);
    const BATCH = 400; // the server takes up to 5000 rows per request; smaller batches keep each request quick and cancellable
    let done = 0,
      imported = 0;
    try {
      for (let i = 0; i < rows.length; i += BATCH) {
        if (cancelRef.current) break; // stop between batches when the user cancels
        const chunk = rows
          .slice(i, i + BATCH)
          .map(({ propertyCount: _c, ...r }) => r);
        setProgress(
          `${Math.min(i + BATCH, rows.length).toLocaleString()} of ${rows.length.toLocaleString()}`,
        );
        imported += await importLeads(chunk, datasetName);
        done = i + chunk.length;
        setPct(Math.round((done / rows.length) * 100));
      }
      toast.success(
        cancelRef.current
          ? `Import cancelled — ${imported.toLocaleString()} lead${imported === 1 ? "" : "s"} imported`
          : `Imported ${imported.toLocaleString()} lead${imported === 1 ? "" : "s"}`,
      );
      reset();
      onClose();
    } catch (e) {
      toast.error(
        done
          ? `Stopped after ${done.toLocaleString()} rows (${imported.toLocaleString()} imported): ${errMsg(e)}`
          : errMsg(e),
      );
      setProgress("");
    } finally {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["data-sources"] });
      setBusy(false);
      setCancelling(false);
      setMinimized(false);
      cancelRef.current = false;
    }
  }
  const skipped = parsed ? parsed.all.length - parsed.withContact.length : 0;

  // Minimized: a small floating card so the import keeps running in the
  // background while you use the rest of the panel.
  if (open && minimized)
    return (
      <div className="fixed bottom-4 right-4 z-[60] w-72 rounded-2xl border border-mist-2 bg-white p-3.5 shadow-xl">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[13px] font-bold text-ink">
            Importing leads
          </span>
          <button
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-ink"
            onClick={() => setMinimized(false)}
            title="Expand"
          >
            <Maximize2 size={15} />
          </button>
        </div>
        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span>{cancelling ? "Cancelling…" : progress}</span>
          <span className="num">{pct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-mist-2">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <button
          className="mt-2.5 text-[12px] font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
          onClick={requestCancel}
          disabled={cancelling}
        >
          Cancel import
        </button>
      </div>
    );

  return (
    <Modal
      open={open}
      onClose={requestCancel}
      title="Import leads from Excel or CSV"
      wide
    >
      <p className="mb-3 text-sm text-slate-600">
        Upload an Excel (.xlsx) or CSV file with a header row. Recognised
        columns:{" "}
        <code className="rounded bg-mist px-1">
          Name / Owner Name / NameEn, Mobile / phone, Email, Building, Unit,
          Area, Country, Staff, company, address, source, status,
          estimated_value, notes
        </code>
        . Rows for the same person (same name and phone) become one lead, with
        each property listed in its notes. Staff names are matched to active CRM
        employees; unmatched staff remain unassigned.
      </p>
      <input
        ref={fileRef}
        type="file"
        disabled={busy}
        accept=".xlsx,.xlsm,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
        className="input"
        onChange={(e) => e.target.files?.[0] && parse(e.target.files[0])}
      />
      {parsed && (
        <div className="mt-4">
          <div className="mb-3 rounded-lg border border-mist-2 bg-mist/40 p-3 text-sm text-slate-700">
            <p>
              <b>{parsed.sourceRows.toLocaleString()}</b> rows in the file →{" "}
              <b>{parsed.all.length.toLocaleString()}</b> people after merging
              repeated owners.
            </p>
            {skipped > 0 && (
              <label className="mt-2 flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={onlyContact}
                  disabled={busy}
                  onChange={(e) => setOnlyContact(e.target.checked)}
                />
                <span>
                  Only import people with a phone or email{" "}
                  <span className="text-slate-500">
                    (skips {skipped.toLocaleString()} without contact details,
                    such as banks and developers)
                  </span>
                </span>
              </label>
            )}
          </div>
          <p className="mb-2 text-xs font-medium text-slate-500">
            {rows.length.toLocaleString()} leads to import · preview of first{" "}
            {preview.length}
          </p>
          <div className="overflow-x-auto rounded-lg border border-mist-2">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Address</th>
                  <th>Properties</th>
                  <th>Assigned staff</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r, i) => (
                  <tr key={i}>
                    <td>{r.name}</td>
                    <td className="whitespace-nowrap">{r.phone}</td>
                    <td>{r.email}</td>
                    <td className="max-w-[260px] truncate" title={r.address}>
                      {r.address}
                    </td>
                    <td>{r.propertyCount || "—"}</td>
                    <td>
                      {profiles.find((p) => p.id === r.assigned_to)
                        ?.full_name || "Unassigned"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            {busy && (
              <div className="mb-3">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>
                    {cancelling ? "Cancelling…" : `Importing ${progress}…`}
                  </span>
                  <span className="num">{pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-mist-2">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              {busy && (
                <button
                  className="btn-secondary mr-auto"
                  onClick={() => setMinimized(true)}
                >
                  <Minus size={15} /> Minimize
                </button>
              )}
              <button
                className="btn-secondary"
                onClick={busy ? requestCancel : reset}
                disabled={cancelling}
              >
                {busy ? "Cancel" : "Clear"}
              </button>
              <button
                className="btn-primary"
                onClick={submit}
                disabled={busy || !rows.length}
              >
                {busy
                  ? "Importing…"
                  : `Import ${rows.length.toLocaleString()} leads`}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}