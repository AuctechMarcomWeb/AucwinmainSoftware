import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Database,
  FileSpreadsheet,
  Users,
  UserCheck,
  Trophy,
  UserX,
  Search,
  RefreshCw,
  ArrowUpRight,
  AlertCircle,
  FolderOpen,
} from "lucide-react";

import { getDataSources } from "@/lib/api";
import { errMsg } from "@/lib/http";
import { ModuleHeader } from "@/components/Layout";
import { Spinner } from "@/components/ui";

const number = (value) => Number(value || 0).toLocaleString("en-US");

const percent = (part, total) =>
  total > 0 ? `${((part / total) * 100).toFixed(1)}%` : "0%";

function sourceLabel(value) {
  if (!value) return "Other";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function leadUrl(source, dataset) {
  const params = new URLSearchParams();

  if (source) {
    params.set("source", source);
  }

  if (dataset) {
    params.set("source_dataset", dataset);
  }

  const query = params.toString();
  return query ? `/leads?${query}` : "/leads";
}

function StatCard({ icon: Icon, title, value, hint, color, bg }) {
  return (
    <div className="card flex items-center gap-3.5 p-4">
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: bg, color }}
      >
        <Icon size={22} />
      </div>

      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-slate-500">{title}</p>

        <p className="text-[23px] font-extrabold leading-tight text-ink">
          {number(value)}
        </p>

        {hint && <p className="mt-1 text-[11.5px] text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

function EmptyState({ search }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <FolderOpen size={26} />
      </div>

      <h3 className="mt-4 text-base font-bold text-ink">
        {search ? "No matching data sources" : "No imported files yet"}
      </h3>

      <p className="mt-2 max-w-md text-sm text-slate-500">
        {search
          ? "Try searching with another filename or source name."
          : "Import leads from an Excel or CSV file to start tracking individual datasets here."}
      </p>

      <Link
        to="/leads"
        className="btn-primary mt-4 inline-flex items-center gap-2"
      >
        <Users size={16} />
        Go to Leads
      </Link>
    </div>
  );
}

export default function DataSources() {
  const [search, setSearch] = useState("");

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["data-sources"],
    queryFn: getDataSources,
    refetchOnWindowFocus: true,
  });

  /*
   * Backend response:
   * {
   *   sources: [...],
   *   datasets: [...],
   *   total_leads: number
   * }
   *
   * The API returns an object, NOT an array.
   * These checks prevent "data.filter is not a function".
   */
  const sources = useMemo(() => {
    if (Array.isArray(data?.sources)) {
      return data.sources;
    }

    return [];
  }, [data]);

  const datasets = useMemo(() => {
    if (Array.isArray(data?.datasets)) {
      return data.datasets;
    }

    return [];
  }, [data]);

  const totals = useMemo(() => {
    return {
      leads:
        Number(data?.total_leads) ||
        sources.reduce((sum, item) => sum + Number(item.total || 0), 0),

      qualified: sources.reduce(
        (sum, item) => sum + Number(item.qualified || 0),
        0,
      ),

      converted: sources.reduce(
        (sum, item) => sum + Number(item.converted || 0),
        0,
      ),

      unassigned: sources.reduce(
        (sum, item) => sum + Number(item.unassigned || 0),
        0,
      ),
    };
  }, [data, sources]);

  const filteredSources = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return sources;

    return sources.filter((item) =>
      sourceLabel(item.source).toLowerCase().includes(term),
    );
  }, [sources, search]);

  const filteredDatasets = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return datasets;

    return datasets.filter((item) => {
      const name = String(item.dataset_name || "").toLowerCase();
      const source = sourceLabel(item.source).toLowerCase();

      return name.includes(term) || source.includes(term);
    });
  }, [datasets, search]);

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div>
      <ModuleHeader
        moduleKey="data-sources"
        title="Data Sources"
        subtitle="Track lead sources, uploaded Excel and CSV files, and conversion performance."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                size={16}
                className={isFetching ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              to="/leads"
              className="btn-primary inline-flex items-center gap-2"
            >
              <Users size={16} />
              View Leads
            </Link>
          </div>
        }
      />

      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-bold">Unable to load Data Sources</p>

            <p className="mt-1 text-sm">{errMsg(error)}</p>

            <p className="mt-1 text-xs">
              Check that the backend is running and GET /api/data-sources is
              registered.
            </p>
          </div>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Users}
          title="Total Leads"
          value={totals.leads}
          hint="All recorded lead sources"
          color="#2563EB"
          bg="#DBEAFE"
        />

        <StatCard
          icon={UserCheck}
          title="Qualified Leads"
          value={totals.qualified}
          hint={percent(totals.qualified, totals.leads)}
          color="#7C3AED"
          bg="#EDE9FE"
        />

        <StatCard
          icon={Trophy}
          title="Converted Leads"
          value={totals.converted}
          hint={`${percent(totals.converted, totals.leads)} conversion`}
          color="#16A34A"
          bg="#DCFCE7"
        />

        <StatCard
          icon={UserX}
          title="Unassigned Leads"
          value={totals.unassigned}
          hint="Leads awaiting assignment"
          color="#EA580C"
          bg="#FFEDD5"
        />
      </div>

      <div className="card mb-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-mist-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <Database size={19} className="text-teal-600" />
              Lead Sources
            </h2>

            <p className="mt-1 text-[12.5px] text-slate-500">
              Source-wise lead distribution and performance
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              className="input w-full pl-9"
              placeholder="Search source or filename..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <Spinner />
        ) : filteredSources.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50">
                <tr className="border-b border-mist-2 text-[11.5px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">Source</th>
                  <th className="px-4 py-3 text-right">Total Leads</th>
                  <th className="px-4 py-3 text-right">Qualified</th>
                  <th className="px-4 py-3 text-right">Converted</th>
                  <th className="px-4 py-3 text-right">Unassigned</th>
                  <th className="px-4 py-3 text-right">Conversion</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-mist">
                {filteredSources.map((item, index) => (
                  <tr
                    key={`${item.source || "other"}-${index}`}
                    className="transition-colors hover:bg-teal-50/40"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                          <Database size={17} />
                        </div>

                        <span className="font-bold text-ink">
                          {sourceLabel(item.source)}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-ink">
                      {number(item.total)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {number(item.qualified)}
                    </td>

                    <td className="px-4 py-4 text-right font-semibold text-green-700">
                      {number(item.converted)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {number(item.unassigned)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700">
                        {percent(item.converted, item.total)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        to={leadUrl(item.source)}
                        className="inline-flex items-center gap-1 font-bold text-teal-700 hover:text-teal-900"
                      >
                        View Leads
                        <ArrowUpRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mist-2 p-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <FileSpreadsheet size={19} className="text-teal-600" />
              Imported Excel & CSV Files
            </h2>

            <p className="mt-1 text-[12.5px] text-slate-500">
              Individual imported datasets and their lead counts
            </p>
          </div>

          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
            {number(filteredDatasets.length)} Files
          </span>
        </div>

        {isLoading ? (
          <Spinner />
        ) : filteredDatasets.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50">
                <tr className="border-b border-mist-2 text-[11.5px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">File Name</th>
                  <th className="px-4 py-3">Lead Source</th>
                  <th className="px-4 py-3 text-right">Leads</th>
                  <th className="px-4 py-3 text-right">Qualified</th>
                  <th className="px-4 py-3 text-right">Converted</th>
                  <th className="px-4 py-3 text-right">Unassigned</th>
                  <th className="px-4 py-3">Latest Lead Added</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-mist">
                {filteredDatasets.map((item, index) => (
                  <tr
                    key={`${item.source}-${item.dataset_name}-${index}`}
                    className="transition-colors hover:bg-teal-50/40"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-700">
                          <FileSpreadsheet size={18} />
                        </div>

                        <div className="min-w-0">
                          <p
                            className="max-w-[260px] truncate font-bold text-ink"
                            title={item.dataset_name}
                          >
                            {item.dataset_name || "Not recorded"}
                          </p>

                          <p className="text-[11px] text-slate-400">
                            Imported dataset
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        {sourceLabel(item.source)}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-ink">
                      {number(item.total)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {number(item.qualified)}
                    </td>

                    <td className="px-4 py-4 text-right font-semibold text-green-700">
                      {number(item.converted)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {number(item.unassigned)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                      {formatDate(item.last_imported_at)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        to={leadUrl(item.source, item.dataset_name)}
                        className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-teal-700 hover:text-teal-900"
                      >
                        View Leads
                        <ArrowUpRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Existing leads without a recorded import filename are included in their
        source totals. Newly imported Excel and CSV leads will appear under
        their filenames when the import process sends the dataset name to the
        backend.
      </p>
    </div>
  );
}
