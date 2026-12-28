import { trimNumber } from '../../../shared/utils/labels.js';
import React, { useMemo, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FileMinus2,
  Send,
  Trash2,
  AlertCircle,
  CheckCircle2,
  FileText,
  Calendar,
  DollarSign,
  Building2,
  Mail,
  Phone,
  MapPin,
  List, RotateCcw, X, Check, Link2,
} from "lucide-react";

import { useApi } from "../../../shared/hooks/useApi.js";
import { qk } from "../../../shared/query/keys.js";
import { invalidateFinancialImpact } from "../../../shared/query/invalidateFinancialImpact.js";
import { makeDebitNotesApi } from "../api/debitNotes.api.js";
import { makeBillsApi } from "../api/bills.api.js";
import { formatDate } from "../../../shared/utils/formatDate.js";

import { ROUTES } from '../../../app/constants/routes.js';
import { PageHeader } from "../../../shared/components/layout/PageHeader.jsx";
import { ContentCard } from "../../../shared/components/layout/ContentCard.jsx";
import { Button } from "../../../shared/components/ui/Button.jsx";
import { TransactionWorkflowActionBar } from "../components/TransactionWorkflowActionBar.jsx";
import { normalizeTransactionWorkflow } from "../workflow/normalizeTransactionWorkflow.js";
import { resolveTransactionActions } from "../workflow/resolveTransactionActions.js";
import { Badge } from "../../../shared/components/ui/Badge.jsx";
import { Modal } from "../../../shared/components/ui/Modal.jsx";
import { Input } from "../../../shared/components/ui/Input.jsx";
import { Select } from "../../../shared/components/ui/Select.jsx";
import { Textarea } from "../../../shared/components/ui/Textarea.jsx";
import { useToast } from "../../../shared/components/ui/Toast.jsx";
import {
  formatDocumentOptionLabel,
  formatDocumentSummary,
  formatDocumentAmount,
  formatDocumentOutstanding,
} from "../utils/documentDisplay.js";
import { getLineGrossAmount } from "../utils/taxDetail.js";
import { formatMoneyOrDash as formatCurrency } from '../../../shared/utils/formatMoney.js';
import { getBaseCurrency } from '../../../shared/utils/baseCurrency.js'; import { findMentionedDocument, suggestNoteAmount } from '../utils/sourcePrefill.js'; import { RefundPanel } from '../components/RefundPanel.jsx';

function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function DebitNoteDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeDebitNotesApi(http), [http]);
  const billsApi = useMemo(() => makeBillsApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();

  // Fetch debit note details
  const { data, isLoading, isError, error } = useQuery({
    queryKey: qk.debitNote(id),
    queryFn: () => api.get(id),
    enabled: !!id,
    staleTime: 30000,
    retry: 2,
  });

  // Extract debit note data - data is already the debit note object
  const note = data?.data ?? data;
  const noteVendorId = note?.vendor_id ?? note?.vendorId ?? null;
  const billsQ = useQuery({
    queryKey: ["transactions", "bills", "select", noteVendorId],
    queryFn: () => billsApi.list({ limit: 200, offset: 0, status: 'issued', vendorId: noteVendorId || undefined }),
    enabled: Boolean(noteVendorId),
    staleTime: 60_000,
  });
  const billRows = (
    Array.isArray(billsQ.data) ? billsQ.data : (billsQ.data?.data ?? [])
  ).filter((bill) => (bill.status || "").toLowerCase() === "issued");

  const billOptions = [
    { value: "", label: "Select bill..." },
    ...billRows.map((bill) => ({
      value: bill.id,
      label: formatDocumentOptionLabel(bill, "bill"),
    })),
  ];

  // Extract applications - use applications array from your data structure
  const applications = (note?.applications || []).map((app) => ({
    ...app,
    amountApplied: app.amountApplied ?? app.amount_applied ?? app.amount ?? 0,
    invoiceId: app.invoiceId ?? app.invoice_id,
    billId: app.billId ?? app.bill_id,
    billTotal: app.billTotal ?? app.bill_total ?? app.total_amount ?? app.total,
    billOutstanding:
      app.billOutstanding ?? app.bill_outstanding ?? app.outstanding,
    currencyCode: app.currencyCode ?? app.currency_code ?? note?.currency_code,
  }));
  const lines = note?.lines || [];

  // Action state
  const [action, setAction] = useState(null);
  const [comment, setComment] = useState("");
  const [applyBody, setApplyBody] = useState({ billId: "", amountApplied: "" });
  const [voidBody, setVoidBody] = useState({ reason: "" });

  // Form validation
  const isApplyFormValid = useMemo(() => {
    const amount = String(applyBody.amountApplied || '').trim();
    return applyBody.billId.trim() !== "" && !isNaN(amount) && amount > 0;
  }, [applyBody]);

  // Calculate remaining amount - use balance.remaining if available
  const totalApplied = useMemo(() => {
    const fromBalance = Number(
      note?.balance?.applied ??
        note?.balance?.applied_amount ??
        note?.applied_amount,
    );
    if (Number.isFinite(fromBalance)) return fromBalance;

    return applications.reduce((sum, app) => {
      const value = Number(app.amountApplied ?? 0);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);
  }, [note, applications]);

  const remainingAmount = useMemo(() => {
    const fromBalance = Number(
      note?.balance?.remaining ??
        note?.balance?.remaining_amount ??
        note?.remaining_amount ??
        note?.detail_meta?.totals?.unapplied_amount,
    );
    if (Number.isFinite(fromBalance)) return fromBalance;

    const totalAmount = Number(
      note?.total ?? note?.amount ?? note?.balance?.total ?? 0,
    );
    return totalAmount - totalApplied;
  }, [note, totalApplied]);

  const workflowState = normalizeTransactionWorkflow({
    type: "debitNote",
    entity: note,
    payload: note,
  });
  const derivedStatus =
    remainingAmount <= 0 && totalApplied > 0
      ? "applied"
      : totalApplied > 0
        ? "partial"
        : workflowState.workflowStatus || note?.status || "draft";
  const status = derivedStatus;
  // Get status badge configuration
  const getStatusConfig = useCallback((status) => {
    const configs = {
      issued: { tone: "brand", label: "Issued", icon: Send },
      applied: { tone: "success", label: "Applied", icon: CheckCircle2 },
      draft: { tone: "muted", label: "Draft", icon: FileText },
      voided: { tone: "error", label: "Voided", icon: Trash2 },
      partial: {
        tone: "warning",
        label: "Partially Applied",
        icon: DollarSign,
      },
    };

    return (
      configs[status] || {
        tone: "muted",
        label: status || "Draft",
        icon: FileText,
      }
    );
  }, []);

  const statusConfig = getStatusConfig(status);

  // Action handlers
  const handleOpenAction = useCallback((actionType) => {
    setAction(actionType);
    if (actionType !== "apply") return;
    const match = findMentionedDocument(billRows, "bill", note?.memo);
    if (match) setApplyBody({ billId: match.id, amountApplied: suggestNoteAmount(match, "bill", remainingAmount) });
  }, [billRows, note?.memo, remainingAmount]);

  const handleCloseAction = useCallback(() => {
    setAction(null);
    setComment("");
    setApplyBody({ billId: "", amountApplied: "" });
    setVoidBody({ reason: "" });
  }, []);

  const handleApplyBodyChange = useCallback((field, value) => {
    const suggested = field === "billId" ? { amountApplied: suggestNoteAmount(billRows.find((row) => row.id === value), "bill", remainingAmount) } : {};
    setApplyBody((prev) => ({ ...prev, ...suggested, [field]: value }));
  }, [billRows, remainingAmount]);

  const handleVoidReasonChange = useCallback((e) => {
    setVoidBody({ reason: e.target.value });
  }, []);

  const handleBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  // Mutation for actions
  const runAction = useMutation({
    mutationFn: async () => {
      const idempotencyKey = generateUUID();
      if (action === "submit")
        return api.submitForApproval(id, { idempotencyKey });
      if (action === "approve")
        return api.approve(id, { comment }, { idempotencyKey });
      if (action === "reject")
        return api.reject(id, { comment }, { idempotencyKey });
      if (action === "issue") return api.issue(id, { idempotencyKey });
      if (action === "apply") {
        const amount = String(applyBody.amountApplied || '').trim();
        return api.apply(
          id,
          {
            billId: applyBody.billId.trim(),
            amountApplied: amount,
          },
          { idempotencyKey },
        );
      }
      if (action === "void") return api.void(id, voidBody, { idempotencyKey });
      throw new Error("Unknown action");
    },
    onSuccess: (response) => {
      if (action === "void") invalidateFinancialImpact(qc);
      if (action === "apply") {
        const appliedAmount = Number(applyBody.amountApplied || 0);
        qc.setQueryData(qk.debitNote(id), (old) => {
          const current = old?.data ?? old;
          if (!current) return old;

          const currentApplied =
            Number(current?.balance?.applied ?? current?.applied_amount ?? 0) ||
            0;
          const total =
            Number(
              current?.balance?.total ?? current?.total ?? current?.amount ?? 0,
            ) || 0;
          const nextApplied = currentApplied + appliedAmount;
          const nextRemaining = Math.max(0, remainingAmount - appliedAmount);

          const responseApp = response?.data ?? response ?? {};
          const nextApplication = {
            ...responseApp,
            id: responseApp.id ?? generateUUID(),
            bill_id:
              responseApp.bill_id ?? responseApp.billId ?? applyBody.billId,
            billId:
              responseApp.billId ?? responseApp.bill_id ?? applyBody.billId,
            amount_applied:
              responseApp.amount_applied ??
              responseApp.amountApplied ??
              appliedAmount,
            amountApplied:
              responseApp.amountApplied ??
              responseApp.amount_applied ??
              appliedAmount,
            applied_at: responseApp.applied_at ?? new Date().toISOString(),
          };

          const patched = {
            ...current,
            status: nextRemaining <= 0 ? "applied" : current.status,
            applied_amount: nextApplied,
            remaining_amount: nextRemaining,
            applications: [...(current.applications || []), nextApplication],
            balance: {
              ...(current.balance || {}),
              total,
              total_amount: total,
              applied: nextApplied,
              applied_amount: nextApplied,
              remaining: nextRemaining,
              remaining_amount: nextRemaining,
            },
            detail_meta: {
              ...(current.detail_meta || {}),
              totals: {
                ...(current.detail_meta?.totals || {}),
                unapplied_amount: nextRemaining,
                outstanding: nextRemaining,
              },
            },
          };

          return old?.data ? { ...old, data: patched } : patched;
        });
      }
      const messages = {
        submit: "Submitted for approval",
        approve: "Debit note approved successfully",
        reject: "Debit note rejected",
        issue: "Debit note issued successfully",
        apply: "Debit note applied to bill",
        void: "Debit note voided",
      };
      toast.success(messages[action] || "Action completed");
      qc.invalidateQueries({ queryKey: qk.debitNote(id) });
      qc.invalidateQueries({ queryKey: qk.debitNotes() });
      qc.invalidateQueries({ queryKey: qk.bill(applyBody.billId) });
      qc.invalidateQueries({ queryKey: ["transactions", "bills"] });
      handleCloseAction();
    },
    onError: (err) => {
      const message =
        err?.response?.data?.error ??
        err?.response?.data?.message ??
        err?.message ??
        "Action failed";
      toast.error(message);
    },
  });

  const availableActions = resolveTransactionActions({
    type: "debitNote",
    state: workflowState,
    remainingAmount,
  });
  const canIssue = availableActions.forwardAction?.key === "issue";
  const canApply = availableActions.forwardAction?.key === "apply";
  const canVoid = Boolean(availableActions.voidAction);

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Loading debit note..."
          subtitle={note?.vendor_name ? `Vendor: ${note.vendor_name}` : 'Debit note'}
          icon={FileMinus2}
          actions={
            <Button variant="outline" leftIcon={ArrowLeft} onClick={handleBack}>
              Back
            </Button>
          }
        />
        <ContentCard>
          <div className="flex items-center justify-center py-12">
            <div className="text-sm text-slate-500">
              Loading debit note details...
            </div>
          </div>
        </ContentCard>
      </div>
    );
  }

  // Error state
  if (isError || !note) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Error loading debit note"
          subtitle={note?.vendor_name ? `Vendor: ${note.vendor_name}` : 'Debit note'}
          icon={FileMinus2}
          actions={
            <Button variant="outline" leftIcon={ArrowLeft} onClick={handleBack}>
              Back
            </Button>
          }
        />
        <ContentCard>
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <AlertCircle className="h-12 w-12 text-red-500" />
            <div className="text-sm font-medium text-slate-900">
              Failed to load debit note
            </div>
            <div className="text-sm text-slate-500">
              {error?.message ?? "Debit note not found"}
            </div>
            <Button leftIcon={RotateCcw}
              variant="outline"
              onClick={() => window.location.reload()}
              className="mt-2"
            >
              Retry
            </Button>
          </div>
        </ContentCard>
      </div>
    );
  }

  // Use properties similar to credit note structure
  const debitNoteNumber = note?.debit_note_no ?? note?.code ?? id;
  const vendorName = note?.vendor_name ?? "—";
  const debitNoteDate = note?.debit_note_date;
  const canonicalTotals = note?.detail_meta?.totals ?? {};
  const totalAmount = parseFloat(canonicalTotals.total ?? note?.total ?? note?.amount ?? 0);
  const subtotal = parseFloat(canonicalTotals.subtotal ?? note?.subtotal ?? 0);
  const taxTotal = parseFloat(canonicalTotals.tax_total ?? note?.tax_total ?? 0);
  const memo = note?.memo;
  const currencyCode = note?.currency_code || getBaseCurrency();

  return (
    <div className="space-y-6">
      <PageHeader
        title={debitNoteNumber}
        subtitle={`Debit note • ${formatDate(debitNoteDate)}`}
        icon={FileMinus2}
        actions={
          <Button
            variant="outline"
            leftIcon={ArrowLeft}
            onClick={handleBack}
            aria-label="Go back"
          >
            Back
          </Button>
        }
      />

      <TransactionWorkflowActionBar
        actions={availableActions}
        onAction={handleOpenAction}
        editHref={['draft', 'rejected'].includes(String(status).toLowerCase()) ? ROUTES.debitNoteEdit(id) : null}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary Card */}
          <ContentCard>
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <div className="text-base font-semibold text-slate-900">
                  Debit Note Summary
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  Vendor credit and transaction details
                </div>
              </div>
              <Badge tone={statusConfig.tone}>
                <statusConfig.icon className="h-3.5 w-3.5 mr-1.5" />
                {statusConfig.label}
              </Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Vendor */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                  <Building2 className="h-3.5 w-3.5" />
                  Vendor
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {vendorName}
                </div>
                {note.vendor_code && (
                  <div className="text-xs text-slate-500 mt-1">
                    Code: {note.vendor_code}
                  </div>
                )}
              </div>

              {/* Date */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                  <Calendar className="h-3.5 w-3.5" />
                  Debit Note Date
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {formatDate(debitNoteDate)}
                </div>
              </div>

              {/* Total Amount */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                  <DollarSign className="h-3.5 w-3.5" />
                  Total Amount
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums">
                  {formatCurrency(totalAmount, currencyCode)}
                </div>
                {currencyCode && currencyCode !== getBaseCurrency() && (
                  <div className="text-xs text-slate-500 mt-1">
                    Currency: {currencyCode}
                  </div>
                )}
              </div>

              {/* Debit Note Number */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                  <FileMinus2 className="h-3.5 w-3.5" />
                  Reference Number
                </div>
                <div className="text-sm font-semibold text-slate-900 font-mono">
                  {debitNoteNumber}
                </div>
              </div>
            </div>

            {/* Memo */}
            {memo && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="text-xs font-medium text-slate-600 mb-2">
                  Memo
                </div>
                <div className="text-sm text-slate-700 whitespace-pre-wrap">
                  {memo}
                </div>
              </div>
            )}
          </ContentCard>

          {/* Vendor Contact Information */}
          {(note.vendor_email || note.vendor_phone) && (
            <ContentCard>
              <div className="text-base font-semibold text-slate-900 mb-4">
                Vendor Contact Information
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {note.vendor_email && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </div>
                    <div className="text-sm text-slate-900 break-all">
                      {note.vendor_email}
                    </div>
                  </div>
                )}

                {note.vendor_phone && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                      <Phone className="h-3.5 w-3.5" />
                      Phone
                    </div>
                    <div className="text-sm text-slate-900">
                      {note.vendor_phone}
                    </div>
                  </div>
                )}
              </div>
            </ContentCard>
          )}

          {/* Line Items */}
          {lines.length > 0 && (
            <ContentCard>
              <div className="text-base font-semibold text-slate-900 mb-4">
                Line Items
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Quantity
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Unit Price
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Tax Amount
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Line Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100">
                    {lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-sm text-slate-900">
                          {line.description || "—"}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {trimNumber(line.quantity || 0)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900 text-right">
                          {formatCurrency(line.unit_price, currencyCode)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900 text-right">
                          {formatCurrency(line.tax_amount, currencyCode)}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-slate-900 text-right">
                          {formatCurrency(getLineGrossAmount(line), currencyCode)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-3 text-right text-sm font-semibold text-slate-900"
                      >
                        Subtotal:
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-semibold text-slate-900">
                        Tax:
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-slate-900">
                        {formatCurrency(subtotal, currencyCode)}
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-3 text-right text-sm font-semibold text-slate-900"
                      >
                        Total:
                      </td>
                      <td className="px-4 py-3 text-right text-lg font-bold text-slate-900">
                        {formatCurrency(totalAmount, currencyCode)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </ContentCard>
          )}

          {/* Applications */}
          {applications.length > 0 && (
            <ContentCard>
              <div className="text-base font-semibold text-slate-900 mb-4">
                Bill Applications
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Bill
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Bill Total
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Amount Applied
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Applied Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100">
                    {applications.map((application, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-sm text-slate-900">
                          {formatDocumentSummary(
                            application,
                            "bill",
                            currencyCode,
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {formatDocumentAmount(
                            application,
                            currencyCode,
                            "bill",
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-900 text-right">
                          {formatCurrency(
                            application.amountApplied,
                            currencyCode,
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-700">
                          {formatDate(
                            application.applied_at ?? application.created_at,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                    <tr>
                      <td
                        colSpan={2}
                        className="px-4 py-3 text-right text-sm font-semibold text-slate-900"
                      >
                        Total Applied:
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold text-slate-900">
                        {formatCurrency(totalApplied, currencyCode)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </ContentCard>
          )}

          {/* Balance Summary */}
          <ContentCard>
            <div className="text-base font-semibold text-slate-900 mb-4">
              Balance Summary
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="text-xs font-medium text-slate-600 mb-2">
                  Total Amount
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums">
                  {formatCurrency(totalAmount, currencyCode)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {lines.length} line{lines.length !== 1 ? "s" : ""}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="text-xs font-medium text-slate-600 mb-2">
                  Applied Amount
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums">
                  {formatCurrency(totalApplied, currencyCode)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {applications.length} application
                  {applications.length !== 1 ? "s" : ""}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="text-xs font-medium text-slate-600 mb-2">
                  Remaining Balance
                </div>
                <div
                  className={`text-lg font-bold tabular-nums ${remainingAmount > 0 ? "text-orange-600" : "text-green-600"}`}
                >
                  {formatCurrency(remainingAmount, currencyCode)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {remainingAmount > 0
                    ? "Available for application"
                    : "Fully used"}
                </div>
              </div>
            </div>
          </ContentCard>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Actions Guide */}
          <ContentCard>
            <div className="text-sm font-semibold text-slate-900 mb-3">
              Quick Actions
            </div>
            <div className="space-y-3">
              <div className="flex items-start gap-3 text-xs">
                <div
                  className={`mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                    canIssue
                      ? "bg-blue-100 text-blue-600"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  1
                </div>
                <div>
                  <div className="font-medium text-slate-700">
                    Issue debit note
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Make the credit available for use
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 text-xs">
                <div
                  className={`mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                    canApply
                      ? "bg-blue-100 text-blue-600"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  2
                </div>
                <div>
                  <div className="font-medium text-slate-700">
                    Apply to bill
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Reduce vendor bill balance
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 text-xs">
                <div
                  className={`mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                    canVoid
                      ? "bg-red-100 text-red-600"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  3
                </div>
                <div>
                  <div className="font-medium text-slate-700">
                    Void if needed
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Cancel the debit note
                  </div>
                </div>
              </div>
            </div>
          </ContentCard>

          {/* Status Info */}
          <ContentCard>
            <div className="text-sm font-semibold text-slate-900 mb-3">
              Status Information
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Current Status</span>
                <span className="font-medium text-slate-900 capitalize">
                  {statusConfig.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Currency</span>
                <span className="font-medium text-slate-900">
                  {currencyCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">FX Rate</span>
                <span className="font-medium text-slate-900">
                  {trimNumber(note?.fx_rate || 1)}
                </span>
              </div>
              {note?.created_at && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Created Date</span>
                  <span className="font-medium text-slate-900">
                    {formatDate(note.created_at, { includeTime: true })}
                  </span>
                </div>
              )}
              {note?.issued_at && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Issued Date</span>
                  <span className="font-medium text-slate-900">
                    {formatDate(note.issued_at, { includeTime: true })}
                  </span>
                </div>
              )}
              {note?.voided_at && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Voided Date</span>
                  <span className="font-medium text-slate-900">
                    {formatDate(note.voided_at, { includeTime: true })}
                  </span>
                </div>
              )}
              {note?.void_reason && (
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-slate-600 mb-1">Void Reason</div>
                  <div className="text-slate-700 italic">
                    "{note.void_reason}"
                  </div>
                </div>
              )}
            </div>
          </ContentCard>

          {/* Quick Stats */}
          <ContentCard>
            <div className="text-sm font-semibold text-slate-900 mb-3">
              Quick Stats
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Line Items</span>
                <span className="font-medium text-slate-900">
                  {lines.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Applications</span>
                <span className="font-medium text-slate-900">
                  {applications.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-medium text-slate-900">
                  {formatCurrency(subtotal, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tax Total</span>
                <span className="font-medium text-slate-900">
                  {formatCurrency(taxTotal, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-600 font-medium">
                  Remaining Balance
                </span>
                <span
                  className={`font-bold ${remainingAmount > 0 ? "text-orange-600" : "text-green-600"}`}
                >
                  {formatCurrency(remainingAmount, currencyCode)}
                </span>
              </div>
            </div>
          </ContentCard>
          <RefundPanel type="debitNote" id={id} status={note?.status} refund={note?.refund} currency={currencyCode} />
        </div>
      </div>

      {/* Action Modals */}

      <Modal
        open={
          action === "submit" || action === "approve" || action === "reject"
        }
        onClose={handleCloseAction}
        title={
          action === "submit"
            ? "Submit for Approval"
            : action === "approve"
              ? "Approve Debit Note"
              : action === "reject"
                ? "Reject Debit Note"
                : "Action"
        }
      >
        <div className="space-y-4">
          {action === "approve" || action === "reject" ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {action === "reject" ? "Rejection reason (optional)" : "Comment (optional)"}
              </label>
              <Textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  action === "reject"
                    ? "Add a reason for rejection..."
                    : "Add an approval comment..."
                }
              />
            </div>
          ) : (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
              This will send the debit note into the approval workflow.
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button leftIcon={X} variant="outline" onClick={handleCloseAction}>
            Cancel
          </Button>
          <Button leftIcon={Check}
            onClick={() => runAction.mutate()}
            loading={runAction.isPending}
          >
            Confirm
          </Button>
        </div>
      </Modal>

      {/* Issue Modal */}
      <Modal
        open={action === "issue"}
        onClose={handleCloseAction}
        title="Issue Debit Note"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-start gap-3">
              <Send className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <div className="font-medium mb-1">Issue this debit note?</div>
                <div className="text-blue-700">
                  Issuing makes the debit note available for application to
                  vendor bills. This action cannot be undone.
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Debit Note Number</span>
                <span className="font-medium font-mono">{debitNoteNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Amount</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(totalAmount, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Vendor</span>
                <span className="font-medium">{vendorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Currency</span>
                <span className="font-medium">{currencyCode}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button leftIcon={X}
            variant="outline"
            onClick={handleCloseAction}
            disabled={runAction.isPending}
          >
            Cancel
          </Button>
          <Button
            loading={runAction.isPending}
            onClick={() => runAction.mutate()}
            leftIcon={Send}
          >
            Issue Debit Note
          </Button>
        </div>
      </Modal>

      {/* Apply Modal */}
      <Modal
        open={action === "apply"}
        onClose={handleCloseAction}
        title="Apply to Bill"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <div className="font-medium mb-1">
                  Apply credit to a vendor bill
                </div>
                <div className="text-blue-700">
                  Select the bill by bill number and total amount, then enter
                  the amount to apply. The bill balance will be reduced by this
                  amount.
                </div>
              </div>
            </div>
          </div>

          <Select
            label="Bill"
            value={applyBody.billId}
            onChange={(e) => handleApplyBodyChange("billId", e.target.value)}
            options={billOptions}
            required
            aria-label="Bill to apply credit to"
          />

          <Input
            label="Amount to Apply"
            value={applyBody.amountApplied}
            onChange={(e) =>
              handleApplyBodyChange("amountApplied", e.target.value)
            }
            type="number"
            step="0.01"
            min="0"
            max={remainingAmount || undefined}
            placeholder="0.00"
            required
            aria-label="Amount to apply to bill"
            helperText={`Available balance: ${formatCurrency(remainingAmount, currencyCode)}`}
          />
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button leftIcon={X}
            variant="outline"
            onClick={handleCloseAction}
            disabled={runAction.isPending}
          >
            Cancel
          </Button>
          <Button leftIcon={Link2}
            loading={runAction.isPending}
            onClick={() => runAction.mutate()}
            disabled={!isApplyFormValid}
          >
            Apply to Bill
          </Button>
        </div>
      </Modal>

      {/* Void Modal */}
      <Modal
        open={action === "void"}
        onClose={handleCloseAction}
        title="Void Debit Note"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-900">
                <div className="font-medium mb-1">
                  Warning: This action cannot be undone
                </div>
                <div className="text-red-700">
                  Voiding this debit note will permanently cancel it. Any
                  applied amounts will need to be reversed separately.
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Reason for Voiding (Optional)
            </label>
            <Textarea
              value={voidBody.reason}
              onChange={handleVoidReasonChange}
              placeholder="Enter reason for voiding..."
              rows={3}
              aria-label="Reason for voiding debit note"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Debit Note Number</span>
                <span className="font-medium font-mono">{debitNoteNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Amount</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(totalAmount, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Applied Amount</span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(totalApplied, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Remaining Balance</span>
                <span
                  className={`font-medium tabular-nums ${remainingAmount > 0 ? "text-orange-600" : "text-green-600"}`}
                >
                  {formatCurrency(remainingAmount, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-600 font-medium">Status</span>
                <Badge tone={statusConfig.tone}>{statusConfig.label}</Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button leftIcon={X}
            variant="outline"
            onClick={handleCloseAction}
            disabled={runAction.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={runAction.isPending}
            onClick={() => runAction.mutate()}
            leftIcon={Trash2}
          >
            Void Debit Note
          </Button>
        </div>
      </Modal>
    </div>
  );
}
