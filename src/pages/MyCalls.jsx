import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PhoneCall, PhoneIncoming, PhoneOff, Clock } from "lucide-react";
import { getMyCalls } from "@/lib/api";

const isoDate = (d) => d.toISOString().slice(0, 10);
const today = new Date();
const start = new Date(today);
start.setDate(start.getDate() - 29);
const dayStart = (date) => `${date}T00:00:00.000Z`;
const dayEnd = (date) => `${date}T23:59:59.999Z`;

const fmtWhen = (iso) =>
  new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
const fmtDur = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (!s) return "—";
  const m = Math.floor(s / 60);
  return m ? `${m}m ${s % 60}s` : `${s}s`;
};

function Stat({ icon: Icon, label, value, tint }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ background: tint?.bg, color: tint?.fg }}
      >
        <Icon size={18} />
      </div>
      <div>
        <div className="text-lg font-bold text-ink">{value}</div>
        <div className="text-xs text-slate-500">{label}</div>
      </div>
    </div>
  );
}

export default function MyCalls() {
  const [from, setFrom] = useState(isoDate(start));
  const [to, setTo] = useState(isoDate(today));
  const [type, setType] = useState("");
  const [outcome, setOutcome] = useState("");
  const [query, setQuery] = useState("");
  const [queryDebounced, setQueryDebounced] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;
  const valid = !!from && !!to && from <= to;

  useEffect(() => {
    const t = setTimeout(() => setQueryDebounced(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => {
    setPage(1);
  }, [type, outcome, queryDebounced, from, to]);

  const q = useQuery({
    queryKey: ["my-calls", from, to, page, type, outcome, queryDebounced],
    queryFn: () =>
      getMyCalls({
        from: dayStart(from),
        to: dayEnd(to),
        page,
        pageSize: PAGE_SIZE,
        type: type || undefined,
        outcome: outcome || undefined,
        q: queryDebounced || undefined,
      }),
    enabled: valid,
    placeholderData: keepPreviousData,
  });

  const rows = q.data?.rows || [];
  const totals = q.data?.totals || {
    calls: 0,
    answered: 0,
    not_answered: 0,
    talk_time_seconds: 0,
  };
  const total = q.data?.total || 0;
  const pages = q.data?.pages || 1;
  const pageSafe = Math.min(page, pages);
  const anyFilter = !!type || !!outcome || !!query;

  const selectCls =
    "h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-teal-500";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">My Calls</h1>
          <p className="mt-1 text-sm text-slate-500">
            Your own outbound calls — answered, missed and talk time.
          </p>
        </div>
        <div className="flex items-end gap-2">
          <label className="text-xs font-semibold text-slate-500">
            From
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 block h-9 rounded-lg border border-slate-200 px-2 text-sm"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            To
            <input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 block h-9 rounded-lg border border-slate-200 px-2 text-sm"
            />
          </label>
        </div>
      </div>

      {/* totals */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          icon={PhoneCall}
          label="My calls"
          value={totals.calls}
          tint={{ bg: "#CCFBF1", fg: "#0F766E" }}
        />
        <Stat
          icon={PhoneIncoming}
          label="Answered"
          value={totals.answered}
          tint={{ bg: "#DCFCE7", fg: "#15803D" }}
        />
        <Stat
          icon={PhoneOff}
          label="Not answered"
          value={totals.not_answered}
          tint={{ bg: "#FEE2E2", fg: "#B91C1C" }}
        />
        <Stat
          icon={Clock}
          label="Talk time"
          value={fmtDur(totals.talk_time_seconds)}
          tint={{ bg: "#E0E7FF", fg: "#4F46E5" }}
        />
      </div>

      {/* table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-ink">Call history</h2>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name…"
              className="h-9 w-48 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-teal-500"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={selectCls}
            >
              <option value="">All types</option>
              <option value="Lead">Lead</option>
              <option value="Customer">Customer</option>
            </select>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className={selectCls}
            >
              <option value="">All outcomes</option>
              <option value="answered">Answered</option>
              <option value="not_answered">Not answered</option>
              <option value="none">No outcome</option>
            </select>
            {anyFilter && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setType("");
                  setOutcome("");
                }}
                className="h-9 rounded-lg px-3 text-sm font-semibold text-teal-700 hover:bg-teal-50"
              >
                Clear
              </button>
            )}
            <span className="ml-auto text-xs text-slate-500">
              {q.isFetching
                ? "Loading…"
                : `${total} call${total === 1 ? "" : "s"}`}
            </span>
          </div>
        </div>
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {["Contact", "Type", "Outcome", "Talk time", "When"].map((x) => (
                <th key={x} className="px-5 py-3">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-5 py-3 text-slate-700">
                  {c.lead_id ? (
                    <Link
                      to={`/leads/${c.lead_id}`}
                      className="font-medium text-teal-700 hover:underline"
                    >
                      {c.contact}
                    </Link>
                  ) : c.client_id ? (
                    <Link
                      to={`/clients/${c.client_id}`}
                      className="font-medium text-teal-700 hover:underline"
                    >
                      {c.contact}
                    </Link>
                  ) : (
                    c.contact
                  )}
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      c.kind === "Customer"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-sky-50 text-sky-700"
                    }`}
                  >
                    {c.kind}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {c.outcome === "answered" ? (
                    <span className="font-semibold text-emerald-700">
                      Answered
                    </span>
                  ) : c.outcome === "not_answered" ? (
                    <span className="font-semibold text-rose-600">
                      Not answered
                    </span>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-5 py-3 text-slate-600">
                  {fmtDur(c.duration_seconds)}
                </td>
                <td className="px-5 py-3 whitespace-nowrap text-slate-500">
                  {fmtWhen(c.at)}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td
                  colSpan="5"
                  className="px-5 py-8 text-center text-slate-400"
                >
                  {q.isLoading ? "Loading…" : "No calls match these filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
            <span className="text-slate-500">
              Page {pageSafe} of {pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pageSafe <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pageSafe >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
