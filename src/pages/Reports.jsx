import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Download,
  PhoneCall,
  Users,
  UserRoundCheck,
} from "lucide-react";
import { getAgentOutreachReport, getTeamCalls } from "@/lib/api";

const isoDate = (d) => d.toISOString().slice(0, 10);
const today = new Date();
const start = new Date(today);
start.setDate(start.getDate() - 29);
const dayStart = (date) => `${date}T00:00:00.000Z`;
const dayEnd = (date) => `${date}T23:59:59.999Z`;

export default function Reports() {
  const [from, setFrom] = useState(isoDate(start));
  const [to, setTo] = useState(isoDate(today));
  const [agent, setAgent] = useState("");
  const [activeQuickFilter, setActiveQuickFilter] = useState(""); // Track active quick filter
  // Recent calls — this table has its own filters + pagination.
  const [callAgent, setCallAgent] = useState("");
  const [callType, setCallType] = useState("");
  const [callOutcome, setCallOutcome] = useState("");
  const [callQuery, setCallQuery] = useState("");
  const [callPage, setCallPage] = useState(1);
  const CALL_PAGE_SIZE = 20;
  const valid = !!from && !!to && from <= to;
  const report = useQuery({
    queryKey: ["agent-outreach", from, to],
    queryFn: () => getAgentOutreachReport(dayStart(from), dayEnd(to)),
    enabled: valid,
  });
  const all = report.data?.rows || [];
  
  // Debug: Log the API response to check field names
  useEffect(() => {
    if (all.length > 0) {
      console.log("API Response - First row:", all[0]);
      console.log("Available fields:", Object.keys(all[0]));
    }
  }, [all]);
  const rows = useMemo(
    () => all.filter((r) => !agent || r.id === agent),
    [all, agent],
  );
  const totals = rows.reduce(
    (a, r) => ({
      leads: a.leads + r.leads_assigned,
      calls: a.calls + r.logged_calls,
      contacted: a.contacted + r.unique_leads_contacted,
      followups: a.followups + r.completed_call_followups,
      rsvp: a.rsvp + (r.total_rsvp_made || 0),
    }),
    { leads: 0, calls: 0, contacted: 0, followups: 0, rsvp: 0 },
  );
  const hours = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: rows.reduce((n, r) => n + (r.hourly?.[h]?.calls || 0), 0),
  }));
  const max = Math.max(1, ...hours.map((h) => h.count));
  // Individual logged calls — fetched page-by-page from the server, so the
  // table can page through the whole history (not just a capped slice).
  // Agent options come from the team list; the filter value is the user id.
  const callAgents = useMemo(
    () => all.map((r) => ({ id: r.id, name: r.full_name })),
    [all],
  );
  // Debounce the search box so we don't fire a request on every keystroke.
  const [callQueryDebounced, setCallQueryDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setCallQueryDebounced(callQuery.trim()), 350);
    return () => clearTimeout(t);
  }, [callQuery]);
  // Back to page 1 whenever a filter changes.
  useEffect(() => {
    setCallPage(1);
  }, [callAgent, callType, callOutcome, callQueryDebounced, from, to]);
  const callsQ = useQuery({
    queryKey: [
      "team-calls",
      from,
      to,
      callPage,
      callAgent,
      callType,
      callOutcome,
      callQueryDebounced,
    ],
    queryFn: () =>
      getTeamCalls({
        from: dayStart(from),
        to: dayEnd(to),
        page: callPage,
        pageSize: CALL_PAGE_SIZE,
        agent: callAgent || undefined,
        type: callType || undefined,
        outcome: callOutcome || undefined,
        q: callQueryDebounced || undefined,
      }),
    enabled: valid,
    placeholderData: keepPreviousData,
  });
  const pagedCalls = callsQ.data?.rows || [];
  const callTotal = callsQ.data?.total || 0;
  const callPages = callsQ.data?.pages || 1;
  const callPageSafe = Math.min(callPage, callPages);
  const fmtWhen = (iso) =>
    new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  // Seconds -> "2m 14s" (or "—" when there's no talk time).
  const fmtDur = (sec) => {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return "—";
    const m = Math.floor(s / 60);
    return m ? `${m}m ${s % 60}s` : `${s}s`;
  };
  const exportCsv = () => {
    const csv = [
      [
        "Team member",
        "Email",
        "Assigned leads",
        "Logged calls",
        "Answered",
        "Not answered",
        "Talk time",
        "Unique leads contacted",
        "Total RSVP Made",
        "Completed call follow-ups",
      ],
      ...rows.map((r) => [
        r.full_name,
        r.email,
        r.leads_assigned,
        r.logged_calls,
        r.answered_calls ?? 0,
        r.not_answered_calls ?? 0,
        fmtDur(r.talk_time_seconds),
        r.unique_leads_contacted,
        r.total_rsvp_made || 0,
        r.completed_call_followups,
      ]),
    ]
      .map((row) =>
        row.map((x) => `"${String(x ?? "").replaceAll('"', '""')}"`).join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `agent-outreach-${from}-${to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Outreach Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track assigned leads, logged calls and call activity for your admins
            and agents.
          </p>
        </div>
        <button
          className="btn-secondary flex items-center gap-2"
          disabled={!rows.length}
          onClick={exportCsv}
        >
          <Download size={16} /> Export CSV
        </button>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-bold text-slate-600">
            From (UTC)
            <input
              type="date"
              className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setActiveQuickFilter(""); // Clear quick filter on manual change
              }}
            />
          </label>
          <label className="text-xs font-bold text-slate-600">
            To (UTC)
            <input
              type="date"
              className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setActiveQuickFilter(""); // Clear quick filter on manual change
              }}
            />
          </label>
          <label className="text-xs font-bold text-slate-600">
            Team member
            <select
              className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
            >
              <option value="">All team members</option>
              {all.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.full_name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const todayDate = isoDate(today);
              setFrom(todayDate);
              setTo(todayDate);
              setActiveQuickFilter("today");
            }}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              activeQuickFilter === "today"
                ? "border-teal-500 bg-teal-50 text-teal-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-teal-500 hover:text-teal-700"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => {
              const yesterday = new Date(today);
              yesterday.setDate(yesterday.getDate() - 1);
              const yesterdayDate = isoDate(yesterday);
              setFrom(yesterdayDate);
              setTo(yesterdayDate);
              setActiveQuickFilter("yesterday");
            }}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              activeQuickFilter === "yesterday"
                ? "border-teal-500 bg-teal-50 text-teal-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-teal-500 hover:text-teal-700"
            }`}
          >
            Yesterday
          </button>
        </div>
      </div>
      {!valid && (
        <p className="text-sm text-rose-600">
          Please choose a valid date range.
        </p>
      )}
      {report.isError && (
        <p className="text-sm text-rose-600">
          {report.error?.message || "Unable to load report."}
        </p>
      )}
      {report.isLoading && (
        <p className="text-sm text-slate-500">Loading report…</p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Assigned leads", totals.leads, Users],
          ["Logged calls", totals.calls, PhoneCall],
          ["Unique leads contacted", totals.contacted, UserRoundCheck],
          ["Completed call follow-ups", totals.followups, BarChart3],
        ].map(([label, value, Icon]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <Icon size={19} className="text-teal-600" />
            <p className="mt-3 text-3xl font-extrabold text-ink">{value}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <BarChart3 size={19} className="text-teal-600" />
          <div>
            <p className="text-3xl font-extrabold text-ink">{totals.rsvp}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">Total RSVP Made</p>
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold text-ink">
          Hourly logged calls{" "}
          <span className="text-xs font-normal text-slate-400">(UTC)</span>
        </h2>
        <div className="mt-5 flex h-44 items-end gap-1 overflow-x-auto border-b border-slate-100 pb-1">
          {hours.map((h) => (
            <div
              key={h.hour}
              className="flex h-full min-w-5 flex-1 flex-col items-center justify-end gap-1"
              title={`${String(h.hour).padStart(2, "0")}:00 UTC — ${h.count} calls`}
            >
              <span className="text-[10px] text-slate-500">
                {h.count || ""}
              </span>
              <div
                className="w-full max-w-8 rounded-t bg-teal-500"
                style={{ height: `${Math.max(2, (h.count / max) * 125)}px` }}
              />
              <span className="text-[10px] text-slate-500">{h.hour}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-ink">Team performance</h2>
          <p className="mt-1 text-xs text-slate-500">
            Call counts reflect CRM call activities recorded by the team, not
            verified telephone-provider call logs.
          </p>
        </div>
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {[
                "Team member",
                "Assigned leads",
                "Logged calls",
                "Answered",
                "Not answered",
                "Talk time",
                "Leads contacted",
                "Total RSVP Made",
                "Completed call follow-ups",
              ].map((x) => (
                <th key={x} className="px-5 py-3">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-5 py-4">
                  <div className="font-semibold text-ink">{r.full_name}</div>
                  <div className="text-xs text-slate-400">{r.email}</div>
                </td>
                <td className="px-5 py-4">{r.leads_assigned}</td>
                <td className="px-5 py-4">{r.logged_calls}</td>
                <td className="px-5 py-4 font-semibold text-emerald-700">
                  {r.answered_calls ?? 0}
                </td>
                <td className="px-5 py-4 text-rose-600">
                  {r.not_answered_calls ?? 0}
                </td>
                <td className="px-5 py-4">{fmtDur(r.talk_time_seconds)}</td>
                <td className="px-5 py-4">{r.unique_leads_contacted}</td>
                <td className="px-5 py-4 font-semibold text-teal-700">{r.total_rsvp_made || 0}</td>
                <td className="px-5 py-4">{r.completed_call_followups}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td
                  colSpan="9"
                  className="px-5 py-8 text-center text-slate-400"
                >
                  No team members found for this selection.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-ink">Recent calls</h2>
          <p className="mt-1 text-xs text-slate-500">
            Every logged outbound call — who called, whom, and when (your local
            time). Most recent first.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              value={callQuery}
              onChange={(e) => setCallQuery(e.target.value)}
              placeholder="Search name…"
              className="h-9 w-48 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-teal-500"
            />
            <select
              value={callAgent}
              onChange={(e) => setCallAgent(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="">All team members</option>
              {callAgents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              value={callType}
              onChange={(e) => setCallType(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="">All types</option>
              <option value="Lead">Lead</option>
              <option value="Customer">Customer</option>
            </select>
            <select
              value={callOutcome}
              onChange={(e) => setCallOutcome(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="">All outcomes</option>
              <option value="answered">Answered</option>
              <option value="not_answered">Not answered</option>
              <option value="none">No outcome</option>
            </select>
            {(callQuery || callAgent || callType || callOutcome) && (
              <button
                type="button"
                onClick={() => {
                  setCallQuery("");
                  setCallAgent("");
                  setCallType("");
                  setCallOutcome("");
                }}
                className="h-9 rounded-lg px-3 text-sm font-semibold text-teal-700 hover:bg-teal-50"
              >
                Clear
              </button>
            )}
            <span className="ml-auto text-xs text-slate-500">
              {callsQ.isFetching
                ? "Loading…"
                : `${callTotal} call${callTotal === 1 ? "" : "s"}`}
            </span>
          </div>
        </div>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {[
                "Team member",
                "Contact",
                "Type",
                "Outcome",
                "Talk time",
                "When",
              ].map((x) => (
                <th key={x} className="px-5 py-3">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagedCalls.map((c, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-5 py-3 font-semibold text-ink">{c.agent}</td>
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
            {!pagedCalls.length && (
              <tr>
                <td
                  colSpan="6"
                  className="px-5 py-8 text-center text-slate-400"
                >
                  No calls match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {callPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
            <span className="text-slate-500">
              Page {callPageSafe} of {callPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={callPageSafe <= 1}
                onClick={() => setCallPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={callPageSafe >= callPages}
                onClick={() => setCallPage((p) => Math.min(callPages, p + 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-500">
        Reporting note: Hourly counts use UTC timestamps. “Leads contacted”
        counts distinct leads with logged call activities in the selected
        period. Calls made outside the CRM are not included.
      </p>
    </div>
  );
}
