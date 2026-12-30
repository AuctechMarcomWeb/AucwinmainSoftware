import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Search,
  Filter,
  ExternalLink,
  User,
} from "lucide-react";
import clsx from "clsx";
import { getAllContracts } from "@/lib/api";
import { ModuleHeader } from "@/components/Layout";
import { Spinner, fmtDateTime, fmtRelative } from "@/components/ui";
import { CoreCaseSyncBadge } from "@/components/CoreCaseSyncBadge";

const STATUS_CONFIG = {
  draft: { icon: FileText, color: "#64748B", bg: "#F1F5F9", label: "Draft" },
  sent: { icon: Send, color: "#2563EB", bg: "#DBEAFE", label: "Sent" },
  viewed: { icon: Eye, color: "#D97706", bg: "#FEF3C7", label: "Viewed" },
  signed: {
    icon: CheckCircle2,
    color: "#16A34A",
    bg: "#DCFCE7",
    label: "Signed",
  },
  expired: { icon: Clock, color: "#DC2626", bg: "#FEE2E2", label: "Expired" },
  cancelled: {
    icon: XCircle,
    color: "#64748B",
    bg: "#F1F5F9",
    label: "Cancelled",
  },
};

const CONTRACT_TYPES = {
  initial_consultation: "Initial Consultation",
  service_agreement: "Service Agreement",
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
      style={{ color: cfg.color, background: cfg.bg }}
    >
      <Icon size={13} /> {cfg.label}
    </span>
  );
}

function StatusFilter({ selected, onChange }) {
  const statuses = [
    { value: "all", label: "All Contracts" },
    { value: "sent", label: "Sent" },
    { value: "viewed", label: "Viewed" },
    { value: "signed", label: "Signed" },
    { value: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {statuses.map((s) => (
        <button
          key={s.value}
          onClick={() => onChange(s.value)}
          className={clsx(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition",
            selected === s.value
              ? "bg-teal-600 text-white"
              : "bg-white text-slate-600 hover:bg-mist ring-1 ring-mist-2",
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

function TypeFilter({ selected, onChange }) {
  const types = [
    { value: "all", label: "All Types" },
    { value: "initial_consultation", label: "Initial Consultation" },
    { value: "service_agreement", label: "Service Agreement" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {types.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition",
            selected === t.value
              ? "bg-cyan-600 text-white"
              : "bg-white text-slate-600 hover:bg-mist ring-1 ring-mist-2",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export default function Contracts() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const q = useQuery({
    queryKey: ["contracts", "all"],
    queryFn: () => getAllContracts(),
  });

  if (q.isLoading) return <Spinner className="min-h-[400px]" />;
  if (q.isError) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <p className="text-red-500 font-semibold">Failed to load contracts</p>
        <p className="text-sm text-slate-500">{q.error?.message || "Unknown error"}</p>
        <button 
          onClick={() => q.refetch()} 
          className="btn-primary text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  // Handle different response formats from backend
  let contracts = [];
  if (Array.isArray(q.data)) {
    contracts = q.data; // Backend returns array directly
  } else if (q.data?.contracts) {
    contracts = q.data.contracts; // Backend returns { contracts: [...] }
  } else if (q.data?.data) {
    contracts = q.data.data; // Backend returns { data: [...] }
  }

  // Apply filters
  const filtered = contracts.filter((c) => {
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = c.lead?.name?.toLowerCase().includes(q);
      const matchEmail = c.lead?.email?.toLowerCase().includes(q);
      const matchPhone = c.lead?.phone?.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchPhone) return false;
    }

    // Status filter
    if (statusFilter !== "all" && c.status !== statusFilter) return false;

    // Type filter
    if (typeFilter !== "all" && c.template !== typeFilter) return false;

    return true;
  });

  // Group by status for counts
  const counts = {
    all: contracts.length,
    sent: contracts.filter((c) => c.status === "sent").length,
    viewed: contracts.filter((c) => c.status === "viewed").length,
    signed: contracts.filter((c) => c.status === "signed").length,
    cancelled: contracts.filter((c) => c.status === "cancelled").length,
  };

  return (
    <div>
      <ModuleHeader
        moduleKey="contracts"
        subtitle="All contracts sent when leads reach Sale Done stage"
      />

      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total", count: counts.all, color: "slate" },
          { label: "Sent", count: counts.sent, color: "blue" },
          { label: "Viewed", count: counts.viewed, color: "amber" },
          { label: "Signed", count: counts.signed, color: "green" },
          { label: "Cancelled", count: counts.cancelled, color: "red" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="card flex items-center justify-between p-4"
          >
            <div>
              <p className="text-sm text-slate-500">{stat.label}</p>
              <p className="mt-1 text-2xl font-bold text-ink">{stat.count}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card mb-5 p-4">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <h3 className="text-sm font-bold text-ink">Filters</h3>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by lead name, email or phone..."
            className="w-full rounded-lg border border-mist-2 bg-white py-2 pl-10 pr-4 text-sm transition focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
          />
        </div>

        {/* Status Filter */}
        <div className="mb-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Status
          </p>
          <StatusFilter selected={statusFilter} onChange={setStatusFilter} />
        </div>

        {/* Type Filter */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Contract Type
          </p>
          <TypeFilter selected={typeFilter} onChange={setTypeFilter} />
        </div>
      </div>

      {/* Contracts List */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-mist-2 bg-mist/50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  Lead
                </th>
                <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  Contract Type
                </th>
                <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  Status
                </th>
                <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  Sent Date
                </th>
                <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  Signed Date
                </th>
                <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-2">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center">
                    <FileText size={40} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-sm text-slate-500">
                      {searchQuery || statusFilter !== "all" || typeFilter !== "all"
                        ? "No contracts match your filters"
                        : "No contracts sent yet"}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((contract) => (
                  <tr
                    key={contract._id}
                    className="transition hover:bg-mist/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                          <User size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {contract.lead?.name || "Unknown Lead"}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {contract.lead?.email || contract.lead?.phone || "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
                        <FileText size={14} className="text-slate-400" />
                        {CONTRACT_TYPES[contract.template] || contract.template}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5">
                        <StatusBadge status={contract.status} />
                        <CoreCaseSyncBadge contract={contract} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {contract.sent_at ? (
                        <span title={fmtDateTime(contract.sent_at)}>
                          {fmtRelative(contract.sent_at)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {contract.signed_at ? (
                        <span
                          className="font-medium text-green-700"
                          title={fmtDateTime(contract.signed_at)}
                        >
                          {fmtRelative(contract.signed_at)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() =>
                          navigate(`/leads/${contract.lead?._id || contract.lead_id}`)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-teal-700 transition hover:bg-teal-50"
                      >
                        <ExternalLink size={13} />
                        View Lead
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Results summary */}
      {filtered.length > 0 && (
        <div className="mt-4 text-center text-sm text-slate-500">
          Showing {filtered.length} of {contracts.length} contracts
        </div>
      )}
    </div>
  );
}
