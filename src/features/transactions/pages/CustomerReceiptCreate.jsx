import { formatDate } from '../../../shared/utils/formatDate.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, HandCoins, Plus, Trash2, DollarSign, Calendar, User, FileText, Save, Eye, Link2 } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeCustomerReceiptsApi } from '../api/customerReceipts.api.js';
import { makePartnersApi } from '../../../features/business/api/partners.api.js';
import { makeCoaApi } from '../../accounting/chartOfAccounts/api/coa.api.js';
import { makePaymentConfigApi } from '../../business/api/paymentConfig.api.js';
import { makeInvoicesApi } from '../api/invoices.api.js';
import { makeCreditNotesApi } from '../api/creditNotes.api.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { formatDocumentOptionLabel, getDocumentOutstanding, getDocumentSettlementBasis, getDocumentWithholding } from '../utils/documentDisplay.js';
import { moneyNumberFromUnits, moneyString, moneyUnits } from '../../../shared/finance/money.js';
import { hydrateReceiptDraft } from '../utils/draftHydration.js';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { getBaseCurrency } from '../../../shared/utils/baseCurrency.js';
import { prefillHref } from '../../../shared/navigation/prefill.js';
import { SourcePrefillBanner } from '../components/SourcePrefillBanner.jsx';
import { useSourcePrefill } from '../hooks/useSourcePrefill.js';
import { allocationsAfterTotalChange, suggestAllocation, totalFromAllocations } from '../utils/paymentAmounts.js';
import { receiptFromInvoice, settlementNote } from '../utils/sourcePrefill.js';


function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default function CustomerReceiptCreate() {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const isEditing = !!editId;
  const { http } = useApi();
  const receiptsApi = useMemo(() => makeCustomerReceiptsApi(http), [http]);
  const partnersApi = useMemo(() => makePartnersApi(http), [http]);
  const invoicesApi = useMemo(() => makeInvoicesApi(http), [http]);
  const creditNotesApi = useMemo(() => makeCreditNotesApi(http), [http]);
  const coaApi = useMemo(() => makeCoaApi(http), [http]);
  const paymentConfigApi = useMemo(() => makePaymentConfigApi(http), [http]);
  const toast = useToast();

  const [payload, setPayload] = useState({
    customerId: '',
    receiptDate: new Date().toISOString().split('T')[0],
    paymentMethodId: '',
    cashAccountId: '',
    amountTotal: '',
    memo: '',
    allocations: []
  });
  // Until the user types a total, it follows the amounts applied to invoices.
  const totalIsManual = useRef(false);

  const prefill = useSourcePrefill({
    accepts: ['invoice'],
    enabled: !isEditing,
    onApply: ({ detail, partnerId }) => {
      totalIsManual.current = false;
      setPayload((current) => ({ ...current, ...(detail ? receiptFromInvoice(detail) : { customerId: partnerId }) }));
    }
  });

  const editQuery = useQuery({
    queryKey: ['customer-receipt-draft-edit', editId],
    queryFn: () => receiptsApi.get(editId),
    enabled: isEditing
  });

  useEffect(() => {
    if (!isEditing || !editQuery.data) return;
    const detail = editQuery.data?.data ?? editQuery.data;
    const header = detail?.customerReceipt ?? {};
    if (!['draft', 'rejected'].includes(String(header.status ?? '').toLowerCase())) {
      toast.error('Only draft or rejected receipts can be edited');
      navigate(ROUTES.customerReceiptDetail(editId), { replace: true });
      return;
    }
    totalIsManual.current = true;
    setPayload(hydrateReceiptDraft(detail));
  }, [isEditing, editId, editQuery.data]);

  // Load partners (customers only)
  const partnersQuery = useQuery({
    queryKey: ['partners'],
    queryFn: () => partnersApi.list()
  });

  // Load invoices
  const invoicesQuery = useQuery({
    queryKey: ['invoices', payload.customerId],
    queryFn: () => invoicesApi.list({ customerId: payload.customerId, status: 'issued', limit: 200 }),
    enabled: !!payload.customerId
  });

  const creditNotesQuery = useQuery({
    queryKey: ['creditNotes', payload.customerId],
    queryFn: () => creditNotesApi.list({ customerId: payload.customerId, limit: 200 }),
    enabled: !!payload.customerId
  });

  // Load chart of accounts
  const coaQuery = useQuery({
    queryKey: ['coa'],
    queryFn: () => coaApi.list()
  });

  // Load payment methods
  const paymentMethodsQuery = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: () => paymentConfigApi.listPaymentMethods()
  });

  const partners = Array.isArray(partnersQuery.data) ? partnersQuery.data : partnersQuery.data?.data ?? [];
  const invoices = Array.isArray(invoicesQuery.data) ? invoicesQuery.data : invoicesQuery.data?.data ?? [];
  const accounts = Array.isArray(coaQuery.data) ? coaQuery.data : coaQuery.data?.data ?? [];
  const paymentMethods = Array.isArray(paymentMethodsQuery.data) ? paymentMethodsQuery.data : paymentMethodsQuery.data?.data ?? [];
  const creditNotes = Array.isArray(creditNotesQuery.data) ? creditNotesQuery.data : creditNotesQuery.data?.data ?? [];
  const availableCreditNotes = useMemo(() => creditNotes.filter((note) => {
    const noteCustomerId = note.customer_id || note.customerId;
    const status = (note.status || note.workflow_status || '').toLowerCase();
    const remainingRaw = note.balance?.remaining ?? note.remaining_amount ?? note.remaining ?? note.unapplied_amount ?? note.balance_remaining ?? note.total;
    const remainingUnits = moneyUnits(remainingRaw || '0');
    return (!payload.customerId || noteCustomerId === payload.customerId) && remainingUnits > 0n && !['voided', 'draft', 'rejected'].includes(status);
  }), [creditNotes, payload.customerId]);
  
  // Filter customers only
  const customers = partners.filter(p => p.type === 'customer');
  
  // Filter invoices for selected customer
  const customerInvoices = useMemo(() => {
  if (!payload.customerId) return invoices;
  
  return invoices.filter(inv => 
    (inv.customerId === payload.customerId || inv.customer_id === payload.customerId) 
    && inv.status === 'issued'
  );
}, [invoices, payload.customerId]);

  const paymentAccounts = accounts.filter((account) => {
    const postable = account.is_postable ?? account.isPostable;
    const status = String(account.status ?? 'active').toLowerCase();
    return postable !== false && status === 'active';
  });

  const create = useMutation({
    mutationFn: () => {
      const body = {
      ...payload,
      amountTotal: moneyString(payload.amountTotal || '0'),
      allocations: payload.allocations
        .filter((allocation) => allocation.invoiceId && moneyUnits(allocation.amountApplied || '0') > 0n)
        .map((allocation) => ({
          invoiceId: allocation.invoiceId,
          amountApplied: moneyString(allocation.amountApplied || '0'),
        })),
      };
      return isEditing
        ? receiptsApi.update(editId, body, { idempotencyKey: generateUUID() })
        : receiptsApi.create(body, { idempotencyKey: generateUUID() });
    },
    onSuccess: (res) => {
      toast.success(isEditing ? 'Receipt draft updated successfully' : 'Receipt created successfully');
      const id = editId ?? res?.id ?? res?.data?.id;
      if (id) navigate(ROUTES.customerReceiptDetail(id));
      else navigate(ROUTES.customerReceipts);
    },
    onError: (e) => toast.error(e?.message ?? 'Failed to create receipt')
  });

  const withAllocations = (allocations) => ({
    ...payload,
    allocations,
    amountTotal: totalIsManual.current ? payload.amountTotal : totalFromAllocations(allocations)
  });

  const openBalanceOf = (invoiceId) => {
    const invoice = customerInvoices.find((row) => row.id === invoiceId);
    return invoice ? getDocumentOutstanding(invoice, 'invoice') ?? getDocumentSettlementBasis(invoice, 'invoice') ?? 0 : null;
  };

  const addAllocation = () => {
    setPayload({
      ...payload,
      allocations: [
        ...payload.allocations,
        {
          invoiceId: '',
          amountApplied: ''
        }
      ]
    });
  };

  const removeAllocation = (index) => {
    setPayload(withAllocations(payload.allocations.filter((_, i) => i !== index)));
  };

  const updateAllocation = (index, field, value) => {
    const newAllocations = [...payload.allocations];
    newAllocations[index] = { ...newAllocations[index], [field]: value };
    if (field === 'invoiceId' && value) {
      const openBalance = openBalanceOf(value);
      if (openBalance !== null) {
        newAllocations[index].amountApplied = suggestAllocation({
          openBalance,
          total: payload.amountTotal,
          totalIsManual: totalIsManual.current,
          otherAllocations: payload.allocations.filter((_, i) => i !== index)
        });
      }
    }
    setPayload(withAllocations(newAllocations));
  };

  const updateField = (field, value) => {
    setPayload({ ...payload, [field]: value });
  };

  const changeCustomer = (customerId) => {
    // Invoices belong to one customer, so allocations cannot carry over.
    setPayload({ ...withAllocations([]), customerId });
  };

  const changeTotal = (amountTotal) => {
    totalIsManual.current = amountTotal !== '';
    setPayload({
      ...payload,
      amountTotal,
      allocations: allocationsAfterTotalChange({
        allocations: payload.allocations,
        previousTotal: payload.amountTotal,
        nextTotal: amountTotal,
        openBalance: openBalanceOf(payload.allocations[0]?.invoiceId)
      })
    });
  };

  const handlePaymentMethodChange = (paymentMethodId) => {
    const method = paymentMethods.find((row) => row.id === paymentMethodId);
    const mappedAccountId = method?.default_account_id ?? method?.defaultAccountId ?? '';
    setPayload((current) => ({
      ...current,
      paymentMethodId,
      cashAccountId: mappedAccountId || current.cashAccountId,
    }));
  };

  const allocatedUnits = payload.allocations.reduce(
    (sum, allocation) => sum + moneyUnits(allocation.amountApplied || '0'),
    0n,
  );
  const amountTotalUnits = moneyUnits(payload.amountTotal || '0');
  const unallocatedUnits = amountTotalUnits - allocatedUnits;
  // Numbers below are presentation-only; validation and submission use fixed-point units/strings.
  const allocatedTotal = moneyNumberFromUnits(allocatedUnits);
  const unallocated = moneyNumberFromUnits(unallocatedUnits);
  const amountTotalDisplay = moneyNumberFromUnits(amountTotalUnits);

  const selectedCustomer = customers.find(c => c.id === payload.customerId);

  return (
    <div className="min-h-screen ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <HandCoins className="h-7 w-7 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">{isEditing ? "Edit Draft Customer Receipt" : "New Customer Receipt"}</h1>
              </div>
              <p className="text-sm text-gray-600">
                Record a payment received from a customer
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button leftIcon={ArrowLeft} 
                variant="outline"
                onClick={() => navigate(-1)}
                className="border-gray-300"
              >
                Cancel
              </Button>
              <Button leftIcon={isEditing ? Save : Plus} 
                onClick={() => create.mutate()}
                disabled={create.isPending}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {create.isPending ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Draft Changes' : 'Create Receipt')}
              </Button>
            </div>
          </div>
        </div>

        <SourcePrefillBanner prefill={prefill} note={settlementNote('invoice', prefill.detail)} />

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Sidebar - Summary */}
          <div className="lg:col-span-1 space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Receipt Summary</h3>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Customer</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {selectedCustomer ? (
                        <div>
                          <div>{selectedCustomer.name || selectedCustomer.businessName || 'Unknown'}</div>
                          {selectedCustomer.email && (
                            <div className="text-xs text-gray-500 mt-0.5">{selectedCustomer.email}</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">Not selected</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Receipt Date</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {formatDate(payload.receiptDate) || <span className="text-gray-400">Not set</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Allocations</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {payload.allocations.length}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Total Amount</span>
                    <span className="text-sm font-bold text-gray-900">
                      {formatMoney(amountTotalDisplay)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Allocated</span>
                    <span className="text-sm font-semibold text-blue-700">
                      {formatMoney(allocatedTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="text-xs font-semibold text-gray-700">Unallocated</span>
                    </div>
                    <span className={`text-sm font-bold ${unallocatedUnits < 0n ? 'text-red-600' : 'text-green-600'}`}>
                      {formatMoney(unallocated)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Card */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-blue-900 mb-2">Workflow</h4>
              <p className="text-xs text-blue-800">
                After creation, you can auto-allocate, manually reallocate, then post the receipt to the ledger.
              </p>
            </div>
          </div>

          {/* Main Content - Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-base font-semibold text-gray-900 mb-5">Receipt Information</h3>
              
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer <span className="text-red-500">*</span>
                  </label>
                  {partnersQuery.isLoading ? (
                    <div className="text-sm text-gray-500">Loading customers...</div>
                  ) : (
                    <Select
                      value={payload.customerId}
                      onChange={(e) => changeCustomer(e.target.value)}
                     
                    >
                      <option value="">Select a customer</option>
                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name || customer.businessName || customer.id}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Receipt Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={payload.receiptDate}
                    onChange={(e) => updateField('receiptDate', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method
                  </label>
                  {paymentMethodsQuery.isLoading ? (
                    <div className="text-sm text-gray-500">Loading payment methods...</div>
                  ) : (
                    <Select
                      value={payload.paymentMethodId}
                      onChange={(e) => handlePaymentMethodChange(e.target.value)}
                     
                    >
                      <option value="">Select method (optional)</option>
                      {paymentMethods.map((method) => (
                        <option key={method.id} value={method.id}>
                          {method.name || method.type || method.id}{method.default_account_name ? ` — ${method.default_account_code ? `${method.default_account_code} ` : ''}${method.default_account_name}` : ''}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>


                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cash Account <span className="text-red-500">*</span>
                  </label>
                  <AccountSelect
                    value={payload.cashAccountId}
                    onChange={(e) => updateField('cashAccountId', e.target.value)}
                    options={paymentAccounts.map((account) => ({
                      value: account.id,
                      label: `${account.code ? `${account.code} — ` : ''}${account.name || account.accountName || 'Unnamed account'}`
                    }))}
                    allowEmpty
                    emptyLabel="Select cash/bank account"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">Prefilled from the selected payment method when configured. You can override it for this receipt.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total Amount <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">{getBaseCurrency()}</span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={payload.amountTotal}
                      onChange={(e) => changeTotal(e.target.value)}
                      className="pl-12"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Memo
                  </label>
                  <Input
                    value={payload.memo}
                    onChange={(e) => updateField('memo', e.target.value)}
                    placeholder="Optional note or reference"
                  />
                </div>
              </div>
            </div>


            {/* Credit Notes */}
            {payload.customerId && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">Available Credit Notes</h3>
                    <p className="text-xs text-gray-500 mt-1">Credit notes are non-cash settlements. Open one to apply it to the relevant invoice before or after cash allocation.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button leftIcon={Plus}
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(prefillHref(ROUTES.creditNoteNew, { type: 'invoice', id: payload.allocations[0]?.invoiceId, partnerId: payload.customerId }))}
                      className="border-gray-300"
                    >
                      New Credit Note
                    </Button>
                    <Button leftIcon={Eye}
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(ROUTES.creditNotes)}
                      className="border-gray-300"
                    >
                      View All
                    </Button>
                  </div>
                </div>

                {creditNotesQuery.isLoading ? (
                  <div className="text-sm text-gray-500">Loading credit notes...</div>
                ) : availableCreditNotes.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-600">No available credit notes for this customer.</div>
                ) : (
                  <div className="space-y-3">
                    {availableCreditNotes.map((note) => {
                      const remaining = Number(note.balance?.remaining ?? note.remaining_amount ?? note.remaining ?? note.unapplied_amount ?? note.balance_remaining ?? note.total ?? 0);
                      const noteNo = note.credit_note_no || note.code || note.id;
                      return (
                        <div key={note.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-4">
                          <div>
                            <div className="text-sm font-semibold text-gray-900">{noteNo}</div>
                            <div className="text-xs text-gray-500 mt-1">Remaining: {formatMoney(remaining)}</div>
                          </div>
                          <Button leftIcon={Link2}
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(ROUTES.creditNoteDetail(note.id))}
                            className="border-green-600 text-green-700 hover:bg-green-50"
                          >
                            Open & Apply
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Allocations */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-gray-900">Invoice Allocations</h3>
                  <p className="text-xs text-gray-500 mt-1">Optional: Allocate this payment to specific invoices</p>
                </div>
                <Button leftIcon={Plus}
                  variant="outline"
                  size="sm"
                  onClick={addAllocation}
                  className="border-green-600 text-green-700 hover:bg-green-50"
                  disabled={!payload.customerId}
                >
                  Add Allocation
                </Button>
              </div>

              {!payload.customerId && payload.allocations.length === 0 && (
                <div className="bg-amber-50 rounded-lg border border-amber-200 p-4 text-center">
                  <p className="text-sm text-amber-800">Select a customer first to add invoice allocations</p>
                </div>
              )}

              {payload.customerId && payload.allocations.length === 0 && (
                <div className=" rounded-lg border border-gray-200 p-8 text-center">
                  <p className="text-sm text-gray-600">No allocations yet. Click "Add Allocation" to assign this payment to invoices.</p>
                </div>
              )}

              {payload.allocations.length > 0 && (
                <div className="space-y-4">
                  {payload.allocations.map((allocation, index) => (
                    <div key={index} className=" rounded-lg border border-gray-200 p-4">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-semibold text-gray-700">Allocation #{index + 1}</span>
                        <button
                          onClick={() => removeAllocation(index)}
                          className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Invoice <span className="text-red-500">*</span>
                          </label>
                          {invoicesQuery.isLoading ? (
                            <div className="text-xs text-gray-500 py-2">Loading invoices...</div>
                          ) : (
                            <Select
                              value={allocation.invoiceId}
                              onChange={(e) => updateAllocation(index, 'invoiceId', e.target.value)}
                             
                            >
                              <option value="">Select invoice</option>
                              {customerInvoices.map((invoice) => (
                                <option key={invoice.id} value={invoice.id}>
                                  {formatDocumentOptionLabel(invoice, 'invoice')}
                                </option>
                              ))}
                            </Select>
                          )}
                          {allocation.invoiceId && (() => {
                            const selectedInvoice = customerInvoices.find((invoice) => invoice.id === allocation.invoiceId);
                            if (!selectedInvoice) return null;
                            const gross = Number(selectedInvoice.total ?? 0);
                            const withholding = getDocumentWithholding(selectedInvoice, 'invoice') ?? 0;
                            const settlementBasis = getDocumentSettlementBasis(selectedInvoice, 'invoice') ?? gross;
                            const open = getDocumentOutstanding(selectedInvoice, 'invoice') ?? settlementBasis;
                            return (
                              <div className="mt-2 rounded-lg bg-gray-50 border border-gray-200 p-3 text-xs text-gray-700 space-y-1">
                                <div className="flex justify-between"><span>Gross invoice</span><span>{formatMoney(gross)}</span></div>
                                <div className="flex justify-between"><span>Withholding</span><span>{formatMoney(withholding)}</span></div>
                                <div className="flex justify-between"><span>Settlement basis</span><span>{formatMoney(settlementBasis)}</span></div>
                                <div className="flex justify-between font-semibold border-t border-gray-200 pt-1"><span>Open balance</span><span>{formatMoney(open)}</span></div>
                              </div>
                            );
                          })()}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Cash Received / Applied <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">{getBaseCurrency()}</span>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={allocation.amountApplied}
                              onChange={(e) => updateAllocation(index, 'amountApplied', e.target.value)}
                              className="pl-12"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}