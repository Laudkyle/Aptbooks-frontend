import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  HandCoins,
  Send,
  Trash2,
  Calendar,
  User,
  DollarSign, ArrowUpRight, X, Check,
} from "lucide-react";

import { useApi } from "../../../shared/hooks/useApi.js";
import { qk } from "../../../shared/query/keys.js";
import { invalidateFinancialImpact } from "../../../shared/query/invalidateFinancialImpact.js";
import { makeCustomerReceiptsApi } from "../api/customerReceipts.api.js";
import { formatDate } from "../../../shared/utils/formatDate.js";
import { ROUTES } from "../../../app/constants/routes.js";
import { buildTaxDetailModel } from "../utils/taxDetail.js";

import { Button } from "../../../shared/components/ui/Button.jsx";
import { Modal } from "../../../shared/components/ui/Modal.jsx";
import { TransactionWorkflowActionBar } from "../components/TransactionWorkflowActionBar.jsx";
import { RefundPanel } from "../components/RefundPanel.jsx";
import { normalizeTransactionWorkflow } from "../workflow/normalizeTransactionWorkflow.js";
import { resolveTransactionActions } from "../workflow/resolveTransactionActions.js";
import { Textarea } from "../../../shared/components/ui/Textarea.jsx";
import { useToast } from "../../../shared/components/ui/Toast.jsx";
import {
  formatDocumentSummary,
  formatDocumentAmount,
} from "../utils/documentDisplay.js";
import { formatMoney } from "../../../shared/utils/formatMoney.js";
import { getBaseCurrency } from '../../../shared/utils/baseCurrency.js';


function getLinkedDocumentMetrics(doc = {}, kind = "document") {
  const gross = Number(doc?.total ?? doc?.amount_total ?? 0);
  const withholding = Number(doc?.withholding_total ?? doc?.withholdingTotal ?? 0);
  const settlementBasis = Number(doc?.net_settlement_total ?? doc?.settlement_basis_total ?? Math.max(0, gross - withholding));
  const openBalance = Number(doc?.outstanding ?? doc?.amount_due ?? settlementBasis);
  return { gross, withholding, settlementBasis, openBalance };
}

function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function CustomerReceiptDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeCustomerReceiptsApi(http), [http]);
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: qk.customerReceipt(id),
    queryFn: () => api.get(id),
  });

  // Extract data from the nested structure
  const receipt = data?.customerReceipt || data?.data?.customerReceipt || data;
  const allocations = data?.allocations || data?.data?.allocations || [];

  const [action, setAction] = useState(null);
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");

  const run = useMutation({
    mutationFn: async () => {
      const idempotencyKey = generateUUID();
      if (action === "submit")
        return api.submitForApproval(id, { idempotencyKey });
      if (action === "approve")
        return api.approve(id, { comment }, { idempotencyKey });
      if (action === "reject")
        return api.reject(id, { comment }, { idempotencyKey });
      if (action === "post") return api.post(id, { idempotencyKey });
      if (action === "void")
        return api.void(id, { reason }, { idempotencyKey });
      throw new Error("Unknown action");
    },
    onSuccess: () => {
      toast.success("Action completed successfully");
      if (action === "void") invalidateFinancialImpact(qc);
      qc.invalidateQueries({ queryKey: qk.customerReceipt(id) });
      setAction(null);
      setComment("");
      setReason("");
    },
    onError: (e) => toast.error(e?.message ?? "Action failed"),
  });

  const workflowState = normalizeTransactionWorkflow({
    type: "customerReceipt",
    entity: receipt,
    payload: data?.data ?? data,
  });
  const status = workflowState.businessStatus;
  const availableActions = resolveTransactionActions({
    type: "customerReceipt",
    state: workflowState,
  });
  const statusColors = {
    posted: "bg-green-100 text-green-800 border-green-200",
    draft: "bg-amber-100 text-amber-800 border-amber-200",
    voided: "bg-red-100 text-red-800 border-red-200",
  };

  const calculateAllocatedTotal = () => {
    if (!allocations || !Array.isArray(allocations)) return 0;
    return allocations.reduce((sum, allocation) => {
      return (
        sum +
        parseFloat(
          allocation.amount_applied ??
            allocation.amountApplied ??
            allocation.amount ??
            0,
        )
      );
    }, 0);
  };

  const allocatedTotal = calculateAllocatedTotal();
  const refund = data?.refund ?? data?.data?.refund;
  const unallocated = parseFloat(receipt?.amount_total ?? 0) - allocatedTotal - Number(refund?.refunded ?? 0);

  // Currency formatting
  const currency = receipt?.currency_code || getBaseCurrency();

  const taxDetail = useMemo(
    () =>
      buildTaxDetailModel({
        header: receipt ?? {},
        payload: data?.data ?? data ?? {},
        lines: receipt?.lines ?? [],
        pricingMode:
          receipt?.pricing_mode ?? receipt?.pricingMode ?? "exclusive",
      }),
    [receipt, data],
  );

  const formatCurrency = (amount) => formatMoney(amount || 0, currency);

  return (
    <div className="min-h-screen ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <HandCoins className="h-7 w-7 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">
                  {receipt?.receipt_no ??
                    receipt?.code ??
                    (isLoading ? "Loading..." : "Receipt")}
                </h1>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${statusColors[status] || statusColors.draft}`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </span>
              </div>
              <p className="text-sm text-gray-600">{receipt?.customer_name ? `Customer: ${receipt.customer_name}` : 'Customer receipt'}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button leftIcon={ArrowLeft}
                variant="outline"
                onClick={() => navigate(-1)}
                className="border-gray-300"
              >
                Back
              </Button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <TransactionWorkflowActionBar
          actions={availableActions}
          onAction={setAction}
          documentType="receipt"
          documentId={id}
          editHref={['draft', 'rejected'].includes(String(status).toLowerCase()) ? ROUTES.customerReceiptEdit(id) : null}
        />

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Receipt Summary */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-base font-semibold text-gray-900 mb-5">
                Receipt Summary
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className=" rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-500">
                      Customer
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {receipt?.customer_name ?? "—"}
                  </div>
                  {receipt?.customer_email && (
                    <div className="text-xs text-gray-500 mt-1">
                      {receipt.customer_email}
                    </div>
                  )}
                  {receipt?.customer_phone && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      {receipt.customer_phone}
                    </div>
                  )}
                </div>

                <div className=" rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-500">
                      Receipt Date
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {formatDate(receipt?.receipt_date) ?? "—"}
                  </div>
                </div>

                <div className=" rounded-lg border border-gray-200 p-4">
                  <div className="text-xs font-medium text-gray-500 mb-2">
                    Cash Account
                  </div>
                  <div className="text-sm font-semibold text-gray-900 font-mono text-xs">
                    {receipt?.cash_account_name
                      ? `${receipt.cash_account_name.substring(0, 12)}...`
                      : "—"}
                  </div>
                </div>

                <div className=" rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="h-4 w-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-500">
                      Total Amount
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {formatCurrency(receipt?.amount_total ?? 0)}
                  </div>
                </div>

                {receipt?.memo && (
                  <div className="md:col-span-2  rounded-lg border border-gray-200 p-4">
                    <div className="text-xs font-medium text-gray-500 mb-2">
                      Memo
                    </div>
                    <div className="text-sm text-gray-700">{receipt.memo}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Allocations */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-4  border-b border-gray-200">
                <h3 className="text-base font-semibold text-gray-900">
                  Invoice Allocations
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className=" border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Invoice
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Invoice Total
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Amount Applied
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {allocations.map((a, idx) => (
                      <tr key={idx} className="hover:">
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {formatDocumentSummary(a, "invoice")}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {formatDocumentAmount(a)}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-right">
                          {formatCurrency(
                            a.amount_applied ??
                              a.amountApplied ??
                              a.amount ??
                              0,
                          )}
                        </td>
                      </tr>
                    ))}
                    {!allocations.length ? (
                      <tr>
                        <td
                          className="px-6 py-12 text-center text-sm text-gray-500"
                          colSpan={3}
                        >
                          No allocations yet
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                  {allocations.length > 0 && (
                    <tfoot className=" border-t-2 border-gray-200">
                      <tr>
                        <td
                          colSpan={2}
                          className="px-6 py-4 text-right text-sm font-semibold text-gray-900"
                        >
                          Total Allocated:
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-bold text-gray-900">
                          {formatCurrency(allocatedTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="h-5 w-5 text-green-600" />
                <h3 className="text-base font-semibold text-gray-900">
                  Payment Summary
                </h3>
              </div>

              <div className="space-y-3 pt-4 border-t border-gray-200">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Currency</span>
                  <span className="font-medium text-gray-900">{currency}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Amount</span>
                  <span className="font-bold text-gray-900">
                    {formatCurrency(receipt?.amount_total ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Allocated</span>
                  <span className="font-semibold text-blue-700">
                    {formatCurrency(allocatedTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                  <span className="text-gray-600 font-semibold">
                    Unallocated
                  </span>
                  <span
                    className={`font-bold ${unallocated < 0 ? "text-red-600" : "text-green-600"}`}
                  >
                    {formatCurrency(unallocated)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-3 border-t border-gray-200">
                  <span className="text-gray-600">Status</span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[status] || statusColors.draft}`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Allocations</span>
                  <span className="font-medium text-gray-900">
                    {allocations.length}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Payment Method</span>
                  <span className="font-medium text-gray-900">
                    {receipt?.payment_method_name || "—"}
                  </span>
                </div>
              </div>
            </div>
            <RefundPanel type="customerReceipt" id={id} status={status} refund={refund} currency={currency} className="my-6" />
            {allocations.length > 0 ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">Settlement Basis Breakdown</h3>
                <div className="space-y-3">
                  {allocations.map((allocation, index) => {
                    const linked = allocation.invoice || allocation.bill || {};
                    const kind = allocation.invoice ? 'invoice' : 'bill';
                    const label = linked.invoice_no || linked.bill_no || linked.code || linked.id || `${kind} ${index + 1}`;
                    const metrics = getLinkedDocumentMetrics(linked, kind);
                    const applied = Number(allocation.amount_applied ?? allocation.amountApplied ?? allocation.amount ?? 0);
                    return (
                      <div key={allocation.id || index} className="rounded-lg border border-gray-200 p-4 text-sm space-y-1">
                        <div className="font-semibold text-gray-900">{label}</div>
                        <div className="flex justify-between text-gray-600"><span>Gross document</span><span>{formatCurrency(metrics.gross)}</span></div>
                        <div className="flex justify-between text-gray-600"><span>Withholding</span><span>{formatCurrency(metrics.withholding)}</span></div>
                        <div className="flex justify-between text-gray-600"><span>Settlement basis</span><span>{formatCurrency(metrics.settlementBasis)}</span></div>
                        <div className="flex justify-between text-gray-600"><span>Cash settled by this {'receipt'}</span><span>{formatCurrency(applied)}</span></div>
                        <div className="flex justify-between font-semibold border-t border-gray-200 pt-1"><span>Open balance on linked document</span><span>{formatCurrency(metrics.openBalance)}</span></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {allocations.some((allocation) => Number(allocation?.invoice?.withholding_total ?? allocation?.invoice?.withholdingTotal ?? allocation?.bill?.withholding_total ?? allocation?.bill?.withholdingTotal ?? 0) > 0) ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-3">Withholding follow-up</h3>
                <p className="text-sm text-gray-600">This receipt settled net document balances. Any withheld customer tax still needs certificate or reconciliation processing in the withholding workspace.</p>
                <div className="mt-4">
                  <Button leftIcon={ArrowUpRight} variant="outline" onClick={() => navigate(ROUTES.accountingTaxWithholding)}>Open withholding workspace</Button>
                </div>
              </div>
            ) : null}

            {taxDetail.hasTax ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">
                  Tax Summary
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pricing Mode</span>
                    <span className="font-medium text-gray-900 capitalize">
                      {taxDetail.pricingMode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(taxDetail.summary.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax</span>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(taxDetail.summary.taxTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Withholding</span>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(taxDetail.summary.withholdingTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2">
                    <span className="font-semibold text-gray-900">
                      Gross total
                    </span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(taxDetail.summary.grandTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Action Modals */}
      <Modal
        open={!!action}
        onClose={() => setAction(null)}
        title={
          action === "submit"
            ? "Submit for Approval"
            : action === "approve"
              ? "Approve Receipt"
              : action === "reject"
                ? "Reject Receipt"
                : action === "post"
                  ? "Post Receipt"
                  : action === "void"
                    ? "Void Receipt"
                    : "Action"
        }
      >
        <div className="space-y-4">
          {(action === "submit" ||
            action === "approve" ||
            action === "reject") && (
            <div>
              {action === "submit" ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    This will send the receipt into the approval workflow.
                  </p>
                </div>
              ) : (
                <>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {action === "reject" ? "Rejection reason (optional)" : "Comment (optional)"}
                  </label>
                  <Textarea
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={
                      action === "reject"
                        ? "Explain why this receipt is being rejected..."
                        : "Add an approval comment..."
                    }
                  />
                </>
              )}
            </div>
          )}

          {action === "post" && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> Posting finalizes the receipt and books
                it to the general ledger. This action cannot be undone (but the
                receipt can be voided later if needed).
              </p>
              <p className="text-sm text-blue-800 mt-2">
                Allocated Amount: {formatCurrency(allocatedTotal)}
                <br />
                Unallocated Amount: {formatCurrency(unallocated)}
              </p>
            </div>
          )}

          {action === "void" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason <span className="text-red-500">*</span>
              </label>
              <Textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain why this receipt is being voided (minimum 2 characters)..."
              />
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button leftIcon={X}
            variant="outline"
            onClick={() => {
              setAction(null);
              setComment("");
              setReason("");
            }}
            className="border-gray-300"
          >
            Cancel
          </Button>
          <Button leftIcon={Check}
            onClick={() => run.mutate()}
            disabled={
              run.isPending || (action === "void" && reason.trim().length < 2)
            }
            className={
              action === "void"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-green-600 hover:bg-green-700"
            }
          >
            {run.isPending ? "Processing..." : "Confirm"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
