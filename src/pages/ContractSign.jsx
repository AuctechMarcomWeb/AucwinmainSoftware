import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  CheckCircle2,
  FileText,
  Loader2,
  XCircle,
  Eraser,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

/* ── Dynamic field display (bold, no highlight) ──────── */
const Hl = ({ children }) => (
  <span style={{ fontWeight: 600 }}>
    {children || "—"}
  </span>
);

/* ── Stanstead / RCIC-IRB letterhead header ───────────────────── */
function ContractHeader() {
  return (
    <div className="mb-6">
      <img
        src={`${API}/public/assets/contract-header.png`}
        alt="Stanstead Immigration - RCIC-IRB"
        className="w-full"
        style={{ maxHeight: 120 }}
      />
    </div>
  );
}

/* ── Contract footer ─────────────────────────────────────────── */
function ContractFooter() {
  return (
    <div className="mt-10 pt-4 border-t border-slate-300 text-center text-[11px] text-slate-500">
      <p>📍 60 Absolute Ave. Suite #402, Mississauga, Ontario L4Z 0A9, Canada &nbsp;&nbsp;&nbsp; Tel: +1 514-574-8595 | www.stansteadimmigration.com</p>
    </div>
  );
}

/* ── Payment Methods section (shared by both contracts) ────────── */
function PaymentMethods({ feeAmount }) {
  /* Calculate PayPal total with 6% surcharge */
  const paypalNote = (() => {
    if (!feeAmount) return null;
    const numStr = String(feeAmount).replace(/[^0-9.]/g, "");
    const num = parseFloat(numStr);
    if (isNaN(num)) return null;
    const total = Math.round(num * 1.06 * 100) / 100;
    return `your total payable amount would be $${total.toFixed(2)}`;
  })();

  return (
    <div className="mt-6">
      <h3 className="font-bold text-base mt-6 mb-2">Payment Methods</h3>

      <p className="text-sm mt-2">
        <span className="font-bold text-red-600">Bank Transfer:</span>
      </p>
      <p className="text-sm">TD Canada Trust</p>
      <table className="text-sm mt-1 mb-3">
        <tbody>
          <tr><td className="text-slate-500 pr-4">Address:</td><td>4840 Boul. Saint-Jean, Pierrefonds, QC H9H 4B2</td></tr>
          <tr><td className="text-slate-500 pr-4">Name:</td><td>Stanstead Immigration Services Inc.</td></tr>
          <tr><td className="text-slate-500 pr-4">Swift Code:</td><td>TDOMCATTTOR</td></tr>
          <tr><td className="text-slate-500 pr-4">Branch No.</td><td>45941</td></tr>
          <tr><td className="text-slate-500 pr-4">Institution:</td><td>004</td></tr>
          <tr><td className="text-slate-500 pr-4">Account:</td><td>5020950</td></tr>
        </tbody>
      </table>

      <p className="text-sm mt-3">
        <span className="font-bold text-red-600">Email Transfer:</span>
      </p>
      <p className="text-sm">stansteadimmigrationservices@gmail.com</p>

      <p className="text-sm mt-3">
        <span className="font-bold text-red-600">Paypal (Credit Cards / Debit Cards):</span>
      </p>
      <p className="text-sm">
        PayPal Information:{" "}
        <a
          href="http://paypal.me/stansteadimmigration"
          className="text-teal-700 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          http://paypal.me/stansteadimmigration
        </a>
      </p>
      <p className="text-sm mt-1">
        <span className="font-bold underline">Note:</span> If you choose to pay through PayPal, you will be
        subjected to a 6% upcharge on the total amount
        {paypalNote ? <>, which means that {paypalNote}</> : ""}.
      </p>

      <p className="text-sm mt-4 italic">
        This agreement shall be rendered null and void unless it is duly executed
        by the client and the corresponding payment is made within a 14-day
        period from the date of its creation.
      </p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Initial Consultation Agreement – COMPLETE document
   ═══════════════════════════════════════════════════════════════ */
function InitialConsultationDoc({ f }) {
  return (
    <div className="space-y-3 text-slate-800 leading-relaxed">
      <ContractHeader />
      <h2 className="text-center text-lg font-bold uppercase tracking-wide mb-6">
        Initial Consultation Agreement
      </h2>

      <p className="text-sm">
        This Initial Consultation Agreement is made this{" "}
        <Hl>{f.date}</Hl> between Regulated Canadian Immigration Consultant
        (RCIC) Humera Khan (the "RCIC"), Membership Number R711918 and{" "}
        <Hl>{f.client_name}</Hl> (the "Client"), for the purpose of providing
        initial consultation for one client.
      </p>

      <p className="text-sm">
        The Client is obliged to pay a total fee of <Hl>{f.fee_amount}</Hl>.
      </p>

      <p className="text-sm">
        This Agreement shall be governed by the laws in effect in the Province of
        Ontario and the federal laws of Canada applicable therein.
      </p>

      <p className="text-sm">
        Please be advised that Humera Khan, member in good standing of the
        College of Immigration and Citizenship Consultants (CICC), and as such,
        is bound by its By-law, Code of Professional Ethics, and Regulations.
      </p>

      <p className="text-sm">
        Under this agreement, the client is entitled to discuss only the current
        matters in hand. The Client acknowledges, understands, agrees, and
        authorizes that:
      </p>

      <p className="text-sm">
        This office will utilize the professional services of third parties,
        including lawyers and immigration consultants contracted by Stanstead
        Immigration, concerning reviewing of the client profile in providing
        initial consultation regarding matters discussed during this consultation
        and next level of services or appropriate immigration pathways.
      </p>

      <p className="text-sm">
        The RCIC is not responsible for any misinterpretation about the
        discussion held or information provided during the consultation.
      </p>

      <p className="text-sm">
        By signing this agreement, you are giving permission to the team of
        Stanstead Immigration Services including associated RCICs, lawyers and
        any other third party to review your profile, including all the
        information disclosed and discussions held during the consultation.
      </p>

      {/* Client Information */}
      <h3 className="font-bold text-sm mt-6 mb-2 underline">
        Client Information:
      </h3>
      <table className="text-sm">
        <tbody>
          <tr>
            <td className="pr-5 font-semibold">Name:</td>
            <td><Hl>{f.client_name}</Hl></td>
          </tr>
          <tr>
            <td className="pr-5 font-semibold">Address:</td>
            <td><Hl>{f.client_address}</Hl></td>
          </tr>
          <tr>
            <td className="pr-5 font-semibold">Telephone Number:</td>
            <td><Hl>{f.client_phone}</Hl></td>
          </tr>
          <tr>
            <td className="pr-5 font-semibold">Email Address:</td>
            <td><Hl>{f.client_email}</Hl></td>
          </tr>
        </tbody>
      </table>

      {/* RCIC Information */}
      <h3 className="font-bold text-sm mt-6 mb-2">RCIC Information:</h3>
      <table className="text-sm">
        <tbody>
          <tr>
            <td className="text-slate-500 pr-5">Address:</td>
            <td>60 Absolute Dr., Mississauga, Ontario L4Z-0A9</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-5">Telephone number:</td>
            <td>+1 (514) 574-8595 ext. 101</td>
          </tr>
          <tr>
            <td className="text-slate-500 pr-5">Email:</td>
            <td>stansteadimmigrationservices@gmail.com</td>
          </tr>
        </tbody>
      </table>

      {/* Signature lines */}
      <div className="mt-6 grid grid-cols-2 gap-8 text-sm">
        <div>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>Client Signature</p>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>Date</p>
        </div>
        <div>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>RCIC Signature</p>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>Date</p>
        </div>
      </div>

      <PaymentMethods feeAmount={f.fee_amount} />
      <ContractFooter />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Service Agreement – COMPLETE document (every section verbatim)
   ═══════════════════════════════════════════════════════════════ */
function ServiceAgreementDoc({ f }) {
  const paymentSchedule = f.payment_schedule || [];

  return (
    <div className="space-y-3 text-slate-800 leading-relaxed">
      <ContractHeader />
      <h2 className="text-center text-lg font-bold uppercase tracking-wide mb-6">
        Service Contract
      </h2>

      <p className="text-sm">
        RCIC Membership Number: R711918 &nbsp;&nbsp;&nbsp; Client File Number:{" "}
        <Hl>{f.file_number}</Hl>
      </p>

      <p className="text-sm">
        This Service Agreement is made on this <Hl>{f.date}</Hl>, between
        Regulated Canadian Immigration Consultant Humera Khan (the "RCIC") of
        STANSTEAD IMMIGRATION SERVICES INC. (the "Company"), 60 Absolute Ave.,
        Suite #402, Mississauga, ON L4Z 0A9, and <Hl>{f.client_name}</Hl>{" "}
        (the "Client"), Located at – <Hl>{f.client_address}</Hl>
      </p>

      <p className="text-sm">
        WHEREAS the RCIC and the Client wish to enter into a written agreement
        which contains the agreed terms and conditions upon which the RCIC will
        provide her services to the Client.
      </p>

      <p className="text-sm">
        AND WHEREAS the RCIC is a member of CICC (College of Immigration and
        Citizenship Consultants), the regulator in Canada for Immigration
        Consultants.
      </p>

      <p className="text-sm">
        IN CONSIDERATION of the mutual covenants contained in this Agreement,
        the parties agree as follows:
      </p>

      {/* 1. Scope */}
      <h3 className="font-bold mt-5">
        1. Scope of Services – <Hl>{f.service_scope || "As specified"}</Hl>
      </h3>

      {/* 2. Definitions */}
      <h3 className="font-bold mt-5">2. DEFINITIONS</h3>
      <p className="text-sm">
        The terms set out in this Service Agreement have the meaning given to
        such terms in the Service Agreement Regulation and By-law of the
        College, as amended from time to time.
      </p>
      <p className="text-sm mt-1">
        2.1 <strong>Client</strong> means a person or entity that: (a) has
        entered into a consultation agreement or service agreement with a
        licensee; (b) consults with a licensee who provides or agrees to provide
        immigration or citizenship consulting services to them; or (c) having
        consulted with a licensee, reasonably concludes that the licensee has
        agreed to provide immigration or citizenship consulting services to them.
      </p>
      <p className="text-sm mt-1">
        2.2 <strong>RCIC</strong> means a member in good standing of CICC.
      </p>
      <p className="text-sm mt-1">
        2.3 <strong>RCIC-IRB</strong> means a class L3 (unrestricted practice)
        RCIC who may represent clients before immigration authorities and the
        Immigration and Refugee Board of Canada (IRB). Humera Khan is an
        RCIC-IRB.
      </p>

      {/* 3. RCIC Responsibilities */}
      <h3 className="font-bold mt-5">
        RCIC RESPONSIBILITIES AND COMMITMENTS
      </h3>
      <p className="text-sm">
        In consideration of the fees paid and the matter stated above, the RCIC
        agrees to do the following:
      </p>
      <p className="text-sm mt-1">
        3.1 Advice regarding Canadian Immigration Law and procedures, as well as
        the best options for successful immigration.
      </p>
      <p className="text-sm mt-1">
        3.2 Assess eligibility against the specific class/category of
        Immigration or Citizenship.
      </p>
      <p className="text-sm mt-1">
        3.3 Advise the case-specific requirements.
      </p>
      <p className="text-sm mt-1">
        3.4 Provide a customized document checklist, review supporting documents
        and advise accordingly.
      </p>
      <p className="text-sm mt-1">
        3.5 Draft reference letter(s) or provide a template and review the
        letters as the case is and/or if applicable based on the information
        provided by the client.
      </p>
      <p className="text-sm mt-1">
        3.6 Facilitate the translation of documents, if required.
      </p>
      <p className="text-sm mt-1">
        3.7 Prepare the application(s) with the information provided by the
        client. Take note that the RCIC is not responsible for any false or
        fraudulent information provided by the client to any of the immigration
        bodies. Furthermore, the RCIC is not held accountable if fraudulent data
        is submitted on behalf of the client which is provided by the client.
      </p>
      <p className="text-sm mt-1">
        3.8 Submission of the application(s).
      </p>
      <p className="text-sm mt-1">
        3.9 Advice regarding language requirements, if applicable.
      </p>
      <p className="text-sm mt-1">
        3.10 Monitor the application to its completion; advise the applicant of
        changes in immigration legislation, etc.
      </p>
      <p className="text-sm mt-1">
        3.11 Store the file for six years for record purposes.
      </p>
      <p className="text-sm mt-1">
        3.12 Provide information under changing circumstances: we are open to
        discuss if any.
      </p>
      <p className="text-sm mt-1">
        3.13 Additional service the Client will request, such as quarantine
        plan, hotel booking, etc.
      </p>
      <p className="text-sm mt-1">
        3.14 Prepare the Client for the Port of Entry (POE) interview, if
        applicable.
      </p>
      <p className="text-sm mt-1">
        3.15 Note: Only relevant service for which the RCIC is hired will be
        applicable with respect to the type/class/category of immigration or
        citizenship, and only where it is required.
      </p>
      <p className="text-sm mt-1">
        3.16 The Client acknowledges, understands, agrees, and authorizes that:
      </p>
      <p className="text-sm mt-1">
        3.17 This office will utilize the professional services of third
        parties, including lawyers and immigration consultants contracted by
        Stanstead Immigration, concerning preparing and submitting the case(s) to
        federal and provincial immigration ministries including MIFI.
      </p>
      <p className="text-sm mt-1">
        3.18 Dealing with VAC is the Client's responsibility. Guidance will be
        provided.
      </p>
      <p className="text-sm mt-1">
        3.19 This Service Agreement covers only the indicated services.
      </p>
      <p className="text-sm mt-1">
        3.20 No further representation will be provided until the professional
        fees are paid.
      </p>
      <p className="text-sm mt-1">
        3.21 In the case of additional work (for example, adding or removing a
        dependent, submission of a temporary resident visa, change of address
        with IRCC and/or the RPD in the context of a refugee claim, or services
        before any tribunal), a separate Service Agreement will be signed
        outlining the applicable professional fees.
      </p>
      <p className="text-sm mt-1">
        3.22 Situations in which the Agreement may be amended: change of
        material circumstances of the Client; the Client has NOT disclosed all
        facts; change of government legislation; etc.
      </p>
      <p className="text-sm mt-1 pl-5">3.22.1 Settlement services.</p>
      <p className="text-sm mt-1 pl-5">3.22.2 Pick up at the airport.</p>
      <p className="text-sm mt-1 pl-5">
        3.22.3 Services under COVID-19, quarantine plan, hotel booking, etc.
      </p>

      {/* 4. Client Responsibilities */}
      <h3 className="font-bold mt-5">
        4. CLIENT RESPONSIBILITIES AND COMMITMENTS
      </h3>
      <p className="text-sm">
        The Client must provide, upon request from the RCIC:
      </p>
      <p className="text-sm mt-1">
        4.1 All necessary information and documentation which are correct and
        refrain from providing any fraudulent information or documentation.
      </p>
      <p className="text-sm mt-1">
        4.2 All documentation in English or French, or with an English or French
        translation.
      </p>
      <p className="text-sm mt-1">
        4.3 The Client understands that he/she must be accurate and honest in
        the information he/she provides and that any misrepresentations or
        omissions may void this Agreement or seriously affect the outcome of the
        application or the retention of any immigration status he/she may
        obtain. The RCIC's obligations under the Service Agreement are null and
        void if the Client knowingly provides any inaccurate, misleading, or
        false material information. The Client's financial obligations remain as
        agreed.
      </p>
      <p className="text-sm mt-1">
        4.4 In the event Immigration, Refugees and Citizenship Canada (IRCC) or
        Canada Border Services Agency (CBSA) or Immigration and Refugee Board
        (IRB) or Employment and Social Development Canada (ESDC) or
        Provincial/Territorial Government Administrator including MIFI, or
        processing Visa Office should contact the Client directly, the Client is
        instructed to notify the RCIC immediately.
      </p>
      <p className="text-sm mt-1">
        4.5 The Client is to immediately advise the RCIC of any change in
        marital, family, or civil status or change of physical address or
        contact information for any person included in the application.
      </p>
      <p className="text-sm mt-1">
        4.6 The RCIC shall not be responsible for unforeseen, subsequent, or
        retroactive changes to immigration legislation which might affect the
        Client's file.
      </p>
      <p className="text-sm mt-1">
        4.7 In the event of a Joint Service Agreement, the Client(s) agree that
        the RCIC must share information among all clients, as required.
        Furthermore, if a conflict develops that cannot be resolved, the RCIC
        cannot continue to act for both or all of the Client(s) and may have to
        withdraw completely from representation.
      </p>

      {/* 5. Billing */}
      <h3 className="font-bold mt-5">5. Billing Method</h3>
      <p className="text-sm">
        The Client will be billed by "flat fee" with "payment by milestones" and
        "frequency of invoices."
      </p>

      <h4 className="font-semibold text-sm mt-3">
        Terms and Conditions – Payment Details
      </h4>
      <table className="w-full text-sm border-collapse mt-2 mb-3">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-3 py-1.5 text-left">No.</th>
            <th className="border border-slate-300 px-3 py-1.5 text-left">Services</th>
            <th className="border border-slate-300 px-3 py-1.5 text-right">Cost</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-300 px-3 py-1.5">1</td>
            <td className="border border-slate-300 px-3 py-1.5">
              Professional Fees + Total including tax
            </td>
            <td className="border border-slate-300 px-3 py-1.5 text-right">
              <Hl>{f.professional_fees}</Hl>
            </td>
          </tr>
          <tr>
            <td className="border border-slate-300 px-3 py-1.5">2</td>
            <td className="border border-slate-300 px-3 py-1.5">
              Government Application fees paid by the client
            </td>
            <td className="border border-slate-300 px-3 py-1.5 text-right">
              <Hl>{f.government_fees || "As applicable"}</Hl>
            </td>
          </tr>
        </tbody>
      </table>

      {paymentSchedule.length > 0 && (
        <>
          <h4 className="font-semibold text-sm mt-3">Payment Schedule</h4>
          <table className="w-full text-sm border-collapse mt-2 mb-3">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-3 py-1.5 text-left">No.</th>
                <th className="border border-slate-300 px-3 py-1.5 text-left">Payment Plan</th>
                <th className="border border-slate-300 px-3 py-1.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {paymentSchedule.map((ps, i) => (
                <tr key={i}>
                  <td className="border border-slate-300 px-3 py-1.5">{i + 1}.</td>
                  <td className="border border-slate-300 px-3 py-1.5">{ps.label}</td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right">{ps.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="text-sm mt-2">
        5.3 Administrative updates, including but not limited to change of
        address with Immigration, Refugees and Citizenship Canada (IRCC), the
        Immigration and Refugee Board of Canada (IRB), and any of its divisions
        (including the RPD, RAD, IAD, and ID), or any other applicable
        authority, will be subject to a fixed fee of $50 per request, payable
        upon completion of the service.
      </p>

      {/* 6. Invoicing */}
      <h3 className="font-bold mt-5">6. INVOICING</h3>
      <p className="text-sm">
        The RCIC will provide invoices, upon submission of the application,
        which shall include:
      </p>
      <p className="text-sm mt-1">
        6.1 The name and address of the Client.
      </p>
      <p className="text-sm mt-1">6.2 A list of services rendered.</p>
      <p className="text-sm mt-1">
        6.3 The date(s) the services were rendered.
      </p>
      <p className="text-sm mt-1">
        6.4 Any additional fee applicable for online payments.
      </p>
      <p className="text-sm mt-1">
        6.5 The total fees and applicable taxes payable to the Member for the
        services rendered.
      </p>
      <p className="text-sm mt-2">
        Invoices must be provided to the Client in accordance with the payment
        terms and conditions outlined in Sections 5 and 6 of this Service
        Agreement. Additionally, upon the RCIC withdrawing or being discharged
        from representation, the RCIC must provide the Client with a Statement
        of Account detailing all services rendered or accounting for the time
        spent on the Client's file, as well as any final settlement of charges
        or fees still payable by the Client.
      </p>

      {/* 7. Funds and Refund */}
      <h3 className="font-bold mt-5">7. FUNDS AND REFUND POLICY</h3>
      <p className="text-sm">
        The Client can make the payments in a number of ways. The Client may ask
        for further information.
      </p>
      <p className="text-sm mt-1">
        Fees must be paid in a mutually acceptable manner: e-transfer to.
      </p>
      <p className="text-sm mt-1">
        7.1 All payments must be made in Canadian funds through one of the
        following accepted methods:
      </p>
      <p className="text-sm mt-1 pl-5">
        7.1.1 Direct deposit or wire transfer from a Canadian bank to the RCIC's
        designated account(s);
      </p>
      <p className="text-sm mt-1 pl-5">
        7.1.2 Stripe, PayPal, or Western Union;
      </p>
      <p className="text-sm mt-1 pl-5">
        7.1.3 Certified cheque, bank draft, or pay order;
      </p>
      <p className="text-sm mt-1 pl-5">
        7.1.4 Personal cheque (subject to a 10-day clearance period before
        services commence).
      </p>
      <p className="text-sm mt-1 pl-5">
        7.1.5 Any transaction fees, exchange rate differences, or service
        charges incurred during the transfer of funds—including but not limited
        to bank, Stripe, PayPal, or Western Union processing fees—are the sole
        responsibility of the Client and must be covered in addition to the
        invoiced amount.
      </p>
      <p className="text-sm mt-2">
        Refunds, where applicable, will be processed in accordance with the
        terms outlined in this Agreement and only after deduction of any
        non-refundable or third-party processing charges.
      </p>
      <p className="text-sm mt-1">
        7.2 Funds shall be held in trust or in the Client's account. Services
        rendered, disbursements incurred, and invoices will be rendered and
        provided to the Client.
      </p>
      <p className="text-sm mt-1">
        7.3 In the event the Client withdraws the completed application prior to
        submission, or in the case of an earlier withdrawal, only unearned funds
        will be refunded to the Client. The funds will be refunded by the RCIC
        using the convenient mode of payment within 14 calendar days.
      </p>
      <p className="text-sm mt-1">
        7.4 If, however, the RCIC or professional staff do not complete the
        tasks identified under Section 2 of this Agreement, the RCIC will
        refund part or all of the professional fees collected. The Client agrees
        that the professional fees paid are for the services indicated above,
        and any refund is strictly limited to the amount of professional fees
        paid. Unused and/or unearned fees will be refunded in accordance with
        the Client File Management Regulation, the Client Account Regulation,
        and the Service Agreement Regulation, as applicable.
      </p>

      {/* 8. Guarantees */}
      <h3 className="font-bold mt-5">8. GUARANTEES</h3>
      <p className="text-sm">
        8.1 The Client acknowledges that the granting of a visa or status and
        the time required for processing this application are at the sole
        discretion of the Government of Canada (or Government Authorities) and
        not the RCIC. Furthermore, the Client acknowledges that fees are not
        refundable in the event of an application refusal.
      </p>
      <p className="text-sm mt-1">
        8.2 The fees cannot guarantee the approval of the application.
      </p>
      <p className="text-sm mt-1">
        8.3 The RCIC has the right to receive his/her professional fee for the
        work performed on the Client's file(s).
      </p>
      <p className="text-sm mt-1">
        8.4 Processing time is at the sole discretion of immigration
        authorities.
      </p>

      {/* 9. Dispute Resolution */}
      <h3 className="font-bold mt-5">
        9. DISPUTE RESOLUTION RELATED TO THE CODE OF PROFESSIONAL ETHICS
      </h3>
      <p className="text-sm">
        In the event of a dispute related to the professional services provided
        by the RCIC, the Client and the RCIC shall make every reasonable effort
        to resolve the matter directly between the two parties. If a resolution
        cannot be reached, the Client shall present the complaint in writing to
        the RCIC, allowing the RCIC 30 days to respond.
      </p>
      <p className="text-sm mt-1">
        If the dispute remains unresolved after that period, the Client may
        follow the complaint and discipline procedure outlined by the College on
        its official website.
      </p>
      <p className="text-sm mt-1">
        <a
          href="https://college-ic.ca/"
          className="text-teal-700 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          https://college-ic.ca/
        </a>
      </p>
      <p className="text-sm mt-2">
        CICC Contact Information:
        <br />
        College of Immigration and Citizenship Consultants (CICC)
        <br />
        5500 North Services Rd., Suite 1002
        <br />
        Burlington ON, L7L 6W6
        <br />
        Phone: 1-289-348-0422
        <br />
        Toll Free: 1-877-836-7543
        <br />
        Fax: 1-877-315-9868
      </p>

      {/* 10. Confidentiality */}
      <h3 className="font-bold mt-5">10. CONFIDENTIALITY</h3>
      <p className="text-sm">
        10.1 All information and documentation reviewed by the RCIC, required by
        IRCC and all other governing bodies, and used for the preparation of the
        application will not be divulged to any third party, other than agents
        and employees of the RCIC, without prior consent, except as demanded by
        the College or required under law. The RCIC, and all agents and
        employees of the RCIC, are also bound by the confidentiality
        requirements of Article 8 of the Code of Professional Ethics.
      </p>
      <p className="text-sm mt-1">
        10.2 The Client agrees to the use of electronic communication and
        storage of confidential information. The RCIC will use his/her best
        efforts to maintain a high degree of security for electronic
        communication and information storage.
      </p>

      {/* 11. Force Majeure */}
      <h3 className="font-bold mt-5">11. FORCE MAJEURE</h3>
      <p className="text-sm">
        The RCIC's failure to perform any term of this Service Agreement, as a
        result of conditions beyond his/her control—such as, but not limited to,
        governmental restrictions or subsequent legislation, war, strikes, or
        acts of God—shall not be deemed a breach of this Agreement.
      </p>

      {/* 12. Unplanned Absence */}
      <h3 className="font-bold mt-5">12. UNPLANNED RCIC ABSENCE</h3>
      <p className="text-sm">
        In the event the Client is unable to contact the RCIC within 14 days and
        has reason to believe the RCIC may be deceased, incapacitated, or
        otherwise unable to fulfill his/her duties, the Client should contact
        CICC.
      </p>

      {/* 13. Change Policy */}
      <h3 className="font-bold mt-5">13. CHANGE POLICY</h3>
      <p className="text-sm">
        The Client acknowledges that if the RCIC is asked to act on the Client's
        behalf on matters other than those outlined above in the scope of this
        Agreement, or due to a material change in the Client's circumstances, or
        because of material facts not disclosed at the outset of the
        application, or as a result of changes in government legislation
        regarding immigration or citizenship-related processing, this Agreement
        may be modified accordingly.
      </p>
      <p className="text-sm mt-1">
        This Agreement may only be altered or amended when such changes are made
        in writing and executed by both parties. All changes and/or edits must
        be initialled and dated by both the Member and the Client. Any
        substantial changes to this Agreement may require that the parties enter
        into a new Service Agreement.
      </p>

      {/* 13. Termination (note: same section number in original) */}
      <h3 className="font-bold mt-5">13. TERMINATION</h3>
      <p className="text-sm">
        13.1 This Agreement is considered terminated upon completion of tasks
        identified under Section 2 of this Agreement or upon application
        completion.
      </p>
      <p className="text-sm mt-1">
        13.2 This Agreement is considered terminated if material changes occur
        to the Client's application or eligibility, which make it impossible to
        proceed with services detailed in Section 2 of this Agreement.
      </p>

      {/* 14. Discharge or Withdrawal */}
      <h3 className="font-bold mt-5">
        14. DISCHARGE OR WITHDRAWAL OF REPRESENTATION
      </h3>
      <p className="text-sm">
        14.1 The Client may discharge representation and terminate this
        Agreement upon written notice, at which time any outstanding or unearned
        fees or disbursements will be refunded by the RCIC to the Client, and/or
        any outstanding fees or disbursements will be paid by the Client to the
        RCIC.
      </p>
      <p className="text-sm mt-1">
        14.2 Pursuant to Article 11 of the Code of Professional Ethics, the
        RCIC may withdraw representation and terminate this Agreement upon
        written notice, provided withdrawal does not cause prejudice to the
        Client. At this time, any outstanding or unearned fees or disbursements
        will be refunded by the RCIC to the Client, and/or any outstanding fees
        or disbursements will be paid by the Client to the RCIC.
      </p>
      <p className="text-sm mt-1">
        14.3 At the time of withdrawal or discharge, the RCIC must provide the
        Client with an invoice detailing all services that have been rendered or
        an accounting of the time spent on the Client's file.
      </p>

      {/* 15. Governing Law */}
      <h3 className="font-bold mt-5">15. GOVERNING LAW</h3>
      <p className="text-sm">
        This Agreement shall be governed by the laws in effect in the Province
        of Ontario and the federal laws of Canada applicable therein. Except for
        disputes pursuant to Section 10 hereof, any dispute with respect to the
        terms of this Agreement shall be decided by a court of competent
        jurisdiction within the Province of Ontario.
      </p>

      {/* 16. Miscellaneous */}
      <h3 className="font-bold mt-5">16. MISCELLANEOUS</h3>
      <p className="text-sm mt-1">
        16.1 The RCIC may assign any staff member, associate, affiliate, or
        agent to process any matters, in whole or in part, related to the
        subject mentioned above as the RCIC deems appropriate.
      </p>
      <p className="text-sm mt-1">
        16.2 The Client expressly authorizes the RCIC to act on his/her behalf
        to the extent of the specific functions that the RCIC was retained to
        perform, as per Section 2 hereof.
      </p>
      <p className="text-sm mt-1">
        16.3 This Agreement constitutes the entire Agreement between the parties
        with respect to the subject matter hereof and supersedes all prior
        agreements, understandings, warranties, representations, negotiations,
        and discussions, whether oral or written, of the parties except as
        specifically set forth herein.
      </p>
      <p className="text-sm mt-1">
        16.4 This Agreement shall be binding upon the parties hereto and their
        respective heirs, administrators, successors, and permitted assigns.
      </p>
      <p className="text-sm mt-1">
        16.5 An early file termination fee of $250.00 CAD applies if the Client
        chooses not to proceed after signing the Service Agreement.
      </p>
      <p className="text-sm mt-1">
        16.6 For the time spent on the file on the Client's behalf, including
        telephone calls and other communications, the RCIC's hourly rate will be
        $200.00 CAD, plus disbursements.
      </p>
      <p className="text-sm mt-1">
        16.7 The costs enumerated in this Agreement are to be paid by the Client
        or the Designate.
      </p>
      <p className="text-sm mt-1">
        16.8 This Agreement may only be altered or amended when such changes are
        made in writing and executed by the parties hereto. All changes and/or
        edits must be initialled and dated by both the Member and the Client. Any
        substantial changes to this Agreement may require that the parties enter
        into a new Service Agreement.
      </p>
      <p className="text-sm mt-1">
        16.9 The Client may, after a Service Agreement is signed, appoint a
        Designate to act on their behalf when dealing with the RCIC. A Designate
        must not be compensated by the Client or the RCIC for acting in the
        capacity of a Designate.
      </p>
      <p className="text-sm mt-1">
        16.10 The provisions of this Agreement shall be deemed severable. If any
        provision of this Agreement shall be held unenforceable by any court of
        competent jurisdiction, such provision shall be severed from this
        Agreement, and the remaining provisions shall remain in full force and
        effect.
      </p>
      <p className="text-sm mt-1">
        16.11 The headings utilized in this Agreement are for convenience only
        and are not to be construed in any way as additions to or limitations of
        the covenants and agreements contained in this Agreement.
      </p>
      <p className="text-sm mt-1">
        16.12 Each of the parties hereto must do and execute or cause to be done
        or executed all such further and other things, acts, deeds, documents,
        and assurances as may be necessary or reasonably required to carry out
        the intent and purpose of this Agreement fully and effectively.
      </p>
      <p className="text-sm mt-1">
        16.13 The Client acknowledges that he/she has had sufficient time to
        review this Agreement and has been given an opportunity to obtain
        independent legal advice and translation prior to the execution and
        delivery of this Agreement.
      </p>
      <p className="text-sm mt-1">
        16.14 In the event the Client did not seek independent legal advice
        prior to signing this Agreement, he/she did so voluntarily, without any
        undue pressure, and agrees that the failure to obtain independent legal
        advice must not be used as a defence to the enforcement of obligations
        created by this Agreement.
      </p>
      <p className="text-sm mt-1">
        16.15 Furthermore, the Client acknowledges that he/she has received a
        copy of this Agreement and agrees to be bound by its terms.
      </p>
      <p className="text-sm mt-1">
        16.16 It is agreed that this Agreement may be delivered via email,
        facsimile, or other means of communication capable of producing a
        printed copy.
      </p>
      <p className="text-sm mt-1">
        16.17 The Client further authorizes and instructs the RCIC to discuss
        the file and release information to the Designate.
      </p>
      <p className="text-sm mt-1">
        16.18 The funds will be refunded to the Designate in the event the fees
        were paid by the Designate on behalf of the Client.
      </p>
      <p className="text-sm mt-1">
        16.19 The RCIC shall provide the Client with a finalized, signed copy
        of this Service Agreement.
      </p>
      <p className="text-sm mt-1">
        16.20 The Client hereby acknowledges that he/she is financially solvent
        and able to meet the commitments under this Agreement and shall
        immediately advise the RCIC if his/her financial situation changes.
      </p>
      <p className="text-sm mt-1">
        16.21 The Client acknowledges that he/she has requested that this
        Agreement be written in the English language and that English shall be
        the binding language thereof.
        <br />
        <span className="italic">
          Le client reconnaît qu'il a exigé que ce qui précède soit rédigé en
          anglais et que l'anglais aura dans ce cas force obligatoire.
        </span>
      </p>

      {/* No duty / Important notice */}
      <p className="text-sm mt-5 font-semibold">
        No duty of service to the Client by the RCIC shall occur unless this
        Agreement has been signed and the initial services contract instalment
        has been provided. The Client hereby acknowledges that he/she has read
        and fully understands the contents of this Agreement and agrees to the
        above terms and conditions.
      </p>

      <p className="text-sm mt-3 font-semibold italic">
        IMPORTANT: Any questions concerning the provisions of this Agreement
        should be addressed to the RCIC before signing this Agreement.
      </p>

      {/* Client / Company info */}
      <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
        <div>
          <p className="font-bold mb-1">CLIENT CONTACT INFORMATION:</p>
          <p>
            <Hl>{f.client_name}</Hl>
          </p>
          <p>
            <Hl>{f.client_address}</Hl>
          </p>
          <p>
            Tel: <Hl>{f.client_phone}</Hl>
          </p>
          <p>
            Email: <Hl>{f.client_email}</Hl>
          </p>
        </div>
        <div>
          <p className="font-bold mb-1">
            STANSTEAD IMMIGRATION SERVICES INC.
          </p>
          <p>60 Absolute Dr. Mississauga, Ontario, Canada L4Z 0A9</p>
          <p>Tel: +1 (514) 574-8595</p>
          <p>Email: stansteadimmigrationservices@gmail.com</p>
        </div>
      </div>

      <p className="text-sm mt-6 font-bold">
        IN WITNESS THEREOF, this Agreement has been duly executed by the parties
        hereto on the date first above written.
      </p>

      {/* Signature block */}
      <div className="mt-6 grid grid-cols-2 gap-8 text-sm">
        <div>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>Client Signature</p>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>Date</p>
        </div>
        <div>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>RCIC Signature</p>
          <div className="border-b border-slate-400 mt-6 mb-1" />
          <p>Date</p>
        </div>
      </div>

      {/* Addendum */}
      <h3 className="font-bold text-base mt-6">Addendum:</h3>
      <PaymentMethods feeAmount={f.professional_fees} />
      <ContractFooter />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Public contract-signing page
   URL: /contract/sign/:workspace/:token
   ═══════════════════════════════════════════════════════════════ */
export default function ContractSign() {
  const { workspace, token } = useParams();
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [signed, setSigned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sigType, setSigType] = useState("draw"); // 'draw' | 'typed'
  const [typedName, setTypedName] = useState("");
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const signatureSectionRef = useRef(null);

  // Load contract
  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/contract/sign/${workspace}/${token}`)
      .then((r) => r.json())
      .then((res) => {
        if (!res.success) throw new Error(res.message || "Contract not found");
        setContract(res.data);
        if (res.data.status === "signed") setSigned(true);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [workspace, token]);

  // Canvas drawing handlers
  useEffect(() => {
    if (sigType !== "draw" || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = rect.width * scale;
    canvas.height = rect.height * scale;
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    let lastX = 0,
      lastY = 0;

    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      const touch = e.touches?.[0];
      return {
        x: (touch?.clientX ?? e.clientX) - r.left,
        y: (touch?.clientY ?? e.clientY) - r.top,
      };
    };

    const start = (e) => {
      e.preventDefault();
      drawingRef.current = true;
      const p = getPos(e);
      lastX = p.x;
      lastY = p.y;
    };
    const move = (e) => {
      if (!drawingRef.current) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      lastX = p.x;
      lastY = p.y;
    };
    const end = () => {
      drawingRef.current = false;
    };

    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mouseup", end);
    canvas.addEventListener("mouseleave", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", end);

    return () => {
      canvas.removeEventListener("mousedown", start);
      canvas.removeEventListener("mousemove", move);
      canvas.removeEventListener("mouseup", end);
      canvas.removeEventListener("mouseleave", end);
      canvas.removeEventListener("touchstart", start);
      canvas.removeEventListener("touchmove", move);
      canvas.removeEventListener("touchend", end);
    };
  }, [sigType, contract]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSubmit = async () => {
    let sigData;
    if (sigType === "draw") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      sigData = canvas.toDataURL("image/png");
      // Check if canvas is blank
      const ctx = canvas.getContext("2d");
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const hasDrawing = pixels.some((_, i) => i % 4 === 3 && pixels[i] > 0);
      if (!hasDrawing) {
        alert("Please draw your signature before submitting.");
        return;
      }
    } else {
      if (!typedName.trim()) {
        alert("Please type your name to sign.");
        return;
      }
      sigData = typedName.trim();
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `${API}/api/contract/sign/${workspace}/${token}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            signature_data: sigData,
            sign_method: sigType,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success)
        throw new Error(data.message || "Failed to submit signature");
      setSigned(true);
    } catch (e) {
      alert(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Loading / Error / Signed states ───────────────────────── */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 size={40} className="mx-auto animate-spin text-teal-600" />
          <p className="mt-4 text-slate-500">Loading contract...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <XCircle size={48} className="mx-auto text-red-400" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Unable to load contract
          </h1>
          <p className="mt-2 text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  if (signed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 size={40} className="text-green-600" />
          </div>
          <h1 className="mt-6 text-2xl font-bold text-slate-900">
            Contract Signed!
          </h1>
          <p className="mt-3 text-slate-500">
            Thank you for signing. A confirmation has been sent to your
            immigration consultant. You can now close this page.
          </p>
        </div>
      </div>
    );
  }

  /* ── Main contract view ────────────────────────────────────── */
  const c = contract;
  const isInitial = c.template === "initial_consultation";
  const templateName = isInitial
    ? "Initial Consultation Agreement"
    : "Service Agreement";

  const scrollToSignature = () => {
    signatureSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      {/* Floating "Sign Now" button — top-right sticky */}
      <button
        onClick={scrollToSignature}
        className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-full bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:bg-teal-700 hover:shadow-xl"
      >
        <CheckCircle2 size={18} />
        Sign Now
      </button>

      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-teal-800">
            Stanstead Immigration Services
          </h1>
          <p className="mt-1 text-sm text-slate-500">{templateName}</p>
        </div>

        {/* ── Full contract document ─────────────────────────── */}
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-10">
          {isInitial ? (
            <InitialConsultationDoc f={c.fields || {}} />
          ) : (
            <ServiceAgreementDoc f={c.fields || {}} />
          )}
        </div>

        {/* ── Signature area ─────────────────────────────────── */}
        <div ref={signatureSectionRef} className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
          <h3 className="text-lg font-bold text-slate-900">Your Signature</h3>
          <p className="mt-1 text-sm text-slate-500">
            By signing below, you acknowledge that you have read and agree to
            the terms of this agreement.
          </p>

          {/* Signature type toggle */}
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setSigType("draw")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                sigType === "draw"
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Draw Signature
            </button>
            <button
              onClick={() => setSigType("typed")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                sigType === "typed"
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Type Name
            </button>
          </div>

          {sigType === "draw" ? (
            <div className="mt-4">
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  className="h-40 w-full cursor-crosshair rounded-xl border-2 border-dashed border-slate-300 bg-white"
                  style={{ touchAction: "none" }}
                />
                <button
                  onClick={clearCanvas}
                  className="absolute right-2 top-2 rounded-lg bg-white p-1.5 text-slate-400 shadow-sm ring-1 ring-slate-200 hover:text-slate-600"
                  title="Clear"
                >
                  <Eraser size={16} />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Draw your signature in the box above
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your full legal name"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
              {typedName && (
                <div className="mt-3 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-6">
                  <p
                    className="text-3xl text-slate-800"
                    style={{ fontFamily: "'Dancing Script', cursive" }}
                  >
                    {typedName}
                  </p>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:bg-teal-700 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <CheckCircle2 size={20} />
            )}
            Sign Agreement
          </button>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-400">
          <p>Stanstead Immigration Services Inc.</p>
          <p className="mt-1">
            Email: stansteadimmigrationservices@gmail.com · Phone: +1 (514)
            574-8595 ext. 101
          </p>
        </div>
      </div>
      {/* Google Font for cursive signature */}
      <link
        href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600&display=swap"
        rel="stylesheet"
      />
    </div>
  );
}