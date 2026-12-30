import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import clsx from "clsx";
import {
  FileText,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  ArrowRightCircle,
  Loader2,
  AlertTriangle,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import {
  getContractsForLead,
  sendContractToLead,
  cancelContract as cancelContractApi,
  moveToCoreCase as moveToCoreCaseApi,
  updateLead,
} from "@/lib/api";
import { errMsg } from "@/lib/http";
import {
  Modal,
  Field,
  Input,
  Textarea,
  ConfirmDialog,
  Spinner,
  fmtDateTime,
  fmtRelative,
} from "@/components/ui";
import { CoreCaseSyncBadge } from "./CoreCaseSyncBadge";

const TEMPLATES = [
  { value: "initial_consultation", label: "Initial Consultation Agreement" },
  { value: "service_agreement", label: "Service Agreement" },
];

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

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
      style={{ color: cfg.color, background: cfg.bg }}
    >
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

export function ContractPanel({ lead_id, lead }) {
  const qc = useQueryClient();
  const [sendModal, setSendModal] = useState(false);
  const [missingInfoModal, setMissingInfoModal] = useState(false);
  const [cancelId, setCancelId] = useState(null);
  const [coreCaseConfirm, setCoreCaseConfirm] = useState(false);

  const q = useQuery({
    queryKey: ["contracts", lead_id],
    queryFn: () => getContractsForLead(lead_id),
    enabled: !!lead_id,
  });

  const cancelMut = useMutation({
    mutationFn: (id) => cancelContractApi(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contracts"] });
      toast.success("Contract cancelled");
      setCancelId(null);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const coreCaseMut = useMutation({
    mutationFn: () => moveToCoreCaseApi(lead_id),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["contracts"] });
      qc.invalidateQueries({ queryKey: ["activities"] });
      toast.success(
        data.duplicate
          ? "Lead was already in CoreCase — synced again"
          : "Lead moved to CoreCase successfully!",
      );
      setCoreCaseConfirm(false);
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  // Check which required fields are missing
  const getMissingFields = () => {
    const missing = [];
    if (!lead.email?.trim()) missing.push("email");
    if (!lead.phone?.trim()) missing.push("phone");
    if (!lead.address?.trim()) missing.push("address");
    return missing;
  };

  const handleSendContract = () => {
    const missing = getMissingFields();
    if (missing.length > 0) {
      setMissingInfoModal(true);
      return;
    }
    setSendModal(true);
  };

  if (q.isLoading) return <Spinner />;

  const data = q.data || {};
  const contracts = data.contracts || [];
  const hasSigned = data.has_signed_contract || false;
  const coreCaseSynced = data.corecase_synced || false;
  
  // Check if any contract has been synced
  const hasAnySyncedContract = contracts.some(c => c.corecase_synced);

  return (
    <div className="card">
      {/* Warning banner if no contracts sent yet */}
      {contracts.length === 0 && (
        <div className="flex items-start gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3 text-amber-900">
          <AlertTriangle size={18} className="shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">Action required</p>
            <p className="text-xs text-amber-700">
              No contract has been sent yet. Send a contract to proceed with this sale.
            </p>
          </div>
        </div>
      )}
      
      {/* Warning banner if contract signed but not synced to CoreCase */}
      {hasSigned && !coreCaseSynced && !hasAnySyncedContract && (
        <div className="flex items-start gap-3 border-b border-blue-200 bg-blue-50 px-5 py-3 text-blue-900">
          <ArrowRightCircle size={18} className="shrink-0 text-blue-600" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">Ready to sync</p>
            <p className="text-xs text-blue-700">
              Contract is signed! Click "Move to CoreCase" below to sync this lead to CoreCase Book.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between border-b border-mist-2 px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
            <FileText size={16} />
          </span>
          <h3 className="text-[15px] font-bold text-ink">Contracts</h3>
        </div>
        {!coreCaseSynced && (
          <button
            className="btn-primary text-[13px] !px-3 !py-1.5"
            onClick={handleSendContract}
          >
            <Send size={14} /> Send Contract
          </button>
        )}
      </div>

      {/* Contract list */}
      <div className="divide-y divide-mist-2">
        {contracts.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <FileText size={32} className="mx-auto text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">No contracts sent yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Send a contract for the client to sign digitally
            </p>
          </div>
        ) : (
          contracts.map((c) => (
            <div
              key={c._id}
              className="flex flex-col gap-2 px-5 py-3"
            >
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-ink">
                    {c.template === "initial_consultation"
                      ? "Initial Consultation Agreement"
                      : "Service Agreement"}
                  </p>
                  <p className="text-[12px] text-slate-500">
                    {c.sent_at ? `Sent ${fmtRelative(c.sent_at)}` : "Draft"}
                    {c.signed_at && ` · Signed ${fmtRelative(c.signed_at)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.status} />
                  {(c.status === "sent" || c.status === "viewed") && (
                    <button
                      className="text-[12px] font-medium text-red-500 hover:text-red-700"
                      onClick={() => setCancelId(c._id)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
              <CoreCaseSyncBadge contract={c} />
            </div>
          ))
        )}
      </div>

      {/* Move to CoreCase button */}
      {hasSigned && !coreCaseSynced && (
        <div className="border-t border-mist-2 px-5 py-4">
          <button
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 px-4 py-3 text-[14px] font-bold text-white shadow-brand transition hover:from-teal-700 hover:to-teal-800"
            onClick={() => setCoreCaseConfirm(true)}
          >
            <ArrowRightCircle size={18} /> Move to CoreCase
          </button>
        </div>
      )}

      {coreCaseSynced && (
        <div className="border-t border-mist-2 px-5 py-3">
          <div className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-[13px] font-semibold text-green-700 ring-1 ring-green-200">
            <CheckCircle2 size={16} /> This lead has been moved to CoreCase
          </div>
        </div>
      )}

      {/* Send Contract Modal */}
      {sendModal && (
        <SendContractModal
          lead={lead}
          lead_id={lead_id}
          open={sendModal}
          onClose={() => setSendModal(false)}
        />
      )}

      {/* Missing Info Modal */}
      {missingInfoModal && (
        <MissingInfoModal
          lead={lead}
          lead_id={lead_id}
          open={missingInfoModal}
          missingFields={getMissingFields()}
          onClose={() => setMissingInfoModal(false)}
          onSuccess={() => {
            setMissingInfoModal(false);
            setSendModal(true);
          }}
        />
      )}

      {/* Cancel Confirm */}
      <ConfirmDialog
        open={!!cancelId}
        onClose={() => setCancelId(null)}
        title="Cancel contract"
        message="Are you sure you want to cancel this contract? The signing link will no longer work."
        onConfirm={() => cancelMut.mutate(cancelId)}
        busy={cancelMut.isPending}
      />

      {/* Move to CoreCase Confirm */}
      <ConfirmDialog
        open={coreCaseConfirm}
        onClose={() => setCoreCaseConfirm(false)}
        title="Move to CoreCase"
        message={`Transfer "${lead.name}" and all their details to CoreCase? This will create a new project and client record in the case management system.`}
        onConfirm={() => coreCaseMut.mutate()}
        busy={coreCaseMut.isPending}
        confirmText="Move"
        confirmStyle="primary"
      />
    </div>
  );
}

// Missing Info Modal — asks to fill ALL missing required fields (email, phone, address)
function MissingInfoModal({
  lead,
  lead_id,
  open,
  missingFields,
  onClose,
  onSuccess,
}) {
  const qc = useQueryClient();
  const [email, setEmail] = useState(lead?.email || "");
  const [phone, setPhone] = useState(lead?.phone || "");
  const [address, setAddress] = useState(lead?.address || "");

  const updateMut = useMutation({
    mutationFn: () => {
      const updates = {};
      if (missingFields.includes("email")) updates.email = email.trim();
      if (missingFields.includes("phone")) updates.phone = phone.trim();
      if (missingFields.includes("address")) updates.address = address.trim();
      return updateLead(lead_id, updates);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lead", lead_id] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      toast.success("Lead info updated successfully!");
      onSuccess();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const fieldLabels = {
    email: "Email Address",
    phone: "Phone Number",
    address: "Address",
  };
  const missingLabel = missingFields.map((f) => fieldLabels[f]).join(", ");

  const canSubmit = () => {
    if (missingFields.includes("email") && !email.trim()) return false;
    if (missingFields.includes("phone") && !phone.trim()) return false;
    if (missingFields.includes("address") && !address.trim()) return false;
    return true;
  };

  return (
    <Modal open={open} onClose={onClose} title="Missing Information">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (missingFields.includes("email") && !email.trim()) {
            return toast.error("Please enter the email address");
          }
          if (missingFields.includes("phone") && !phone.trim()) {
            return toast.error("Please enter the phone number");
          }
          if (missingFields.includes("address") && !address.trim()) {
            return toast.error("Please enter the address");
          }
          updateMut.mutate();
        }}
      >
        {/* Warning Message */}
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
          <AlertTriangle size={20} className="shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Required information missing
            </p>
            <p className="mt-1 text-xs text-amber-700">
              The following fields are required to send a contract:{" "}
              <span className="font-semibold">{missingLabel}</span>. Please fill
              them below to continue.
            </p>
          </div>
        </div>

        {/* Lead Info */}
        <div className="rounded-xl bg-mist px-4 py-3">
          <p className="text-[13px] text-slate-500">Lead:</p>
          <p className="text-[14px] font-bold text-ink">{lead.name}</p>
          {lead.email && (
            <p className="text-[13px] text-slate-600">{lead.email}</p>
          )}
          {lead.phone && (
            <p className="text-[13px] text-slate-600">{lead.phone}</p>
          )}
          {lead.address && (
            <p className="flex items-center gap-1 text-[13px] text-slate-600">
              <MapPin size={12} /> {lead.address}
            </p>
          )}
        </div>

        {/* Email Field */}
        {missingFields.includes("email") && (
          <Field label="Email Address" required>
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                className="pl-10"
                autoFocus={missingFields[0] === "email"}
              />
            </div>
          </Field>
        )}

        {/* Phone Field */}
        {missingFields.includes("phone") && (
          <Field label="Phone Number" required>
            <div className="relative">
              <Phone
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (416) 555-0123"
                className="pl-10"
                autoFocus={missingFields[0] === "phone"}
              />
            </div>
          </Field>
        )}

        {/* Address Field */}
        {missingFields.includes("address") && (
          <Field label="Complete Address" required>
            <div className="relative">
              <MapPin
                size={16}
                className="pointer-events-none absolute left-3 top-3 text-slate-400"
              />
              <Textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter full address (Street, City, Province, Postal Code)"
                rows={3}
                className="pl-10"
                autoFocus={missingFields[0] === "address"}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Example: 123 Main Street, Toronto, ON M5V 3A8
            </p>
          </Field>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-primary"
            disabled={updateMut.isPending || !canSubmit()}
          >
            {updateMut.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCircle2 size={16} />
            )}
            Save & Continue
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SendContractModal({ lead, lead_id, open, onClose }) {
  const qc = useQueryClient();
  const [template, setTemplate] = useState("");
  const [feeAmount, setFeeAmount] = useState("");
  const [serviceScope, setServiceScope] = useState("");
  const [professionalFees, setProfessionalFees] = useState("");
  const [governmentFees, setGovernmentFees] = useState("");

  const isService = template === "service_agreement";

  const send = useMutation({
    mutationFn: () => {
      const cad = (v) => (v ? `CAD $${v}` : undefined);
      return sendContractToLead({
        lead_id,
        template,
        fields: {
          fee_amount: cad(feeAmount),
          service_scope: serviceScope || undefined,
          professional_fees: cad(professionalFees),
          government_fees: governmentFees || undefined,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contracts"] });
      qc.invalidateQueries({ queryKey: ["activities"] });
      toast.success("Contract sent successfully!");
      onClose();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  return (
    <Modal open={open} onClose={onClose} title="Send Contract" wide>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!template) return toast.error("Please select a contract type");
          // All lead fields already validated before this modal opens
          // Validate contract-specific fields
          if (template === "initial_consultation") {
            if (!feeAmount?.trim())
              return toast.error("Please enter the consultation fee");
          }
          if (template === "service_agreement") {
            if (!serviceScope?.trim())
              return toast.error("Please enter the scope of services");
            if (!professionalFees?.trim())
              return toast.error("Please enter the professional fees");
          }
          send.mutate();
        }}
      >
        {/* Lead info preview */}
        <div className="rounded-xl bg-mist px-4 py-3">
          <p className="text-[13px] text-slate-500">Sending to:</p>
          <p className="text-[14px] font-bold text-ink">{lead.name}</p>
          <p className="text-[13px] text-slate-600">{lead.email}</p>
          {lead.phone && (
            <p className="flex items-center gap-1 text-[13px] text-slate-600">
              <Phone size={12} /> {lead.phone}
            </p>
          )}
          {lead.address && (
            <p className="flex items-center gap-1 text-[13px] text-slate-600">
              <MapPin size={12} /> {lead.address}
            </p>
          )}
        </div>

        {/* Template selection */}
        <Field label="Contract type">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setTemplate(t.value)}
                className={clsx(
                  "flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition",
                  template === t.value
                    ? "border-teal-500 bg-teal-50 text-teal-800"
                    : "border-mist-2 bg-white text-slate-600 hover:border-slate-300",
                )}
              >
                <FileText
                  size={20}
                  className={
                    template === t.value ? "text-teal-600" : "text-slate-400"
                  }
                />
                <span className="text-[13.5px] font-semibold">{t.label}</span>
              </button>
            ))}
          </div>
        </Field>

        {/* Dynamic fields based on template */}
        {template === "initial_consultation" && (
          <Field label="Consultation fee" required>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                CAD $
              </span>
              <Input
                value={feeAmount}
                onChange={(e) =>
                  setFeeAmount(e.target.value.replace(/[^0-9.]/g, ""))
                }
                placeholder="172.46"
                className="pl-16"
              />
            </div>
          </Field>
        )}

        {isService && (
          <>
            <Field label="Scope of services" required>
              <Input
                value={serviceScope}
                onChange={(e) => setServiceScope(e.target.value)}
                placeholder="e.g. Express Entry Application"
              />
            </Field>
            <Field label="Professional fees" required>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  CAD $
                </span>
                <Input
                  value={professionalFees}
                  onChange={(e) =>
                    setProfessionalFees(e.target.value.replace(/[^0-9.]/g, ""))
                  }
                  placeholder="565.00"
                  className="pl-16"
                />
              </div>
            </Field>
            <Field label="Government fees">
              <Input
                value={governmentFees}
                onChange={(e) => setGovernmentFees(e.target.value)}
                placeholder="As applicable"
              />
            </Field>
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-primary"
            disabled={send.isPending || !template}
          >
            {send.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            Send Contract
          </button>
        </div>
      </form>
    </Modal>
  );
}
