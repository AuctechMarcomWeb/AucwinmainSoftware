import { CheckCircle2 } from "lucide-react";
import { fmtDateTime } from "./ui";

/**
 * CoreCaseSyncBadge - Shows when a contract has been synced to CoreCase Book
 * 
 * @param {Object} props
 * @param {Object} props.contract - Contract object with corecase sync fields
 * @param {boolean} props.contract.corecase_synced - Whether synced to CoreCase
 * @param {string} props.contract.corecase_synced_at - ISO date string of sync time
 * @param {string} props.contract.corecase_project_id - CoreCase project ID
 * @param {string} props.size - Size variant: "sm" (default) or "md"
 * @param {string} props.className - Additional CSS classes
 */
export function CoreCaseSyncBadge({ contract, size = "sm", className = "" }) {
  if (!contract?.corecase_synced) {
    return null;
  }

  const isMedium = size === "md";

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-green-700 ring-1 ring-green-200/50 ${isMedium ? "text-sm" : "text-xs"} ${className}`}
      title={`Synced to CoreCase Book on ${fmtDateTime(contract.corecase_synced_at)}${contract.corecase_project_id ? ` (Project ID: ${contract.corecase_project_id})` : ""}`}
    >
      <CheckCircle2 size={isMedium ? 14 : 12} className="shrink-0" />
      <span className="font-semibold">Synced to CoreCase Book</span>
      {contract.corecase_synced_at && (
        <span className={`opacity-75 ${isMedium ? "text-xs" : "text-[10px]"}`}>
          {fmtDateTime(contract.corecase_synced_at)}
        </span>
      )}
    </div>
  );
}
