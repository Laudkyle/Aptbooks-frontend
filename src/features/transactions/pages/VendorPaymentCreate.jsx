import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, DollarSign, Building2, Save, Search, AlertCircle, X, Eye, Link2 } from 'lucide-react';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeVendorPaymentsApi } from '../api/vendorPayments.api.js';
import { makePartnersApi } from '../../business/api/partners.api.js';
import { makeCoaApi } from '../../accounting/chartOfAccounts/api/coa.api.js';
import { makePaymentConfigApi } from '../../business/api/paymentConfig.api.js';
import { makeBillsApi } from '../api/bills.api.js';
import { makeDebitNotesApi } from '../api/debitNotes.api.js';
import { makeGhanaComplianceApi } from '../../accounting/tax/api/ghanaCompliance.api.js';
import { qk } from '../../../shared/query/keys.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { formatDocumentOptionLabel, formatDocumentAmount, getDocumentOutstanding, getDocumentSettlementBasis, getDocumentWithholding } from '../utils/documentDisplay.js';
import { moneyNumberFromUnits, moneyString, moneyUnits } from '../../../shared/finance/money.js';
import { hydrateVendorPaymentDraft } from '../utils/draftHydration.js';

// Generate UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default function VendorPaymentCreate() {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const isEditing = !!editId;
  const { http } = useApi();
  const api = useMemo(() => makeVendorPaymentsApi(http), [http]);
  const partnersApi = useMemo(() => makePartnersApi(http), [http]);
  const coaApi = useMemo(() => makeCoaApi(http), [http]);
  const paymentConfigApi = useMemo(() => makePaymentConfigApi(http), [http]);
  const billsApi = useMemo(() => makeBillsApi(http), [http]);
  const debitNotesApi = useMemo(() => makeDebitNotesApi(http), [http]);
  const ghanaTaxApi = useMemo(() => makeGhanaComplianceApi(http), [http]);
  const toast = useToast();

  // Auto-generate idempotency key on mount
  const [idempotencyKey] = useState(() => generateUUID());
  
  const [formData, setFormData] = useState({
    vendorId: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethodId: '',
    cashAccountId: '',
    amountTotal: '',
    reference: '',
    memo: ''
  });

  const [allocations, setAllocations] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);

  const editQuery = useQuery({
    queryKey: ['vendor-payment-draft-edit', editId],
    queryFn: () => api.get(editId),
    enabled: isEditing
  });

  useEffect(() => {
    if (!isEditing || !editQuery.data) return;
    const detail = editQuery.data?.data ?? editQuery.data;
    const header = detail?.vendorPayment ?? {};
    if (String(header.status ?? '').toLowerCase() !== 'draft') {
      toast.error('Only draft vendor payments can be edited');
      navigate(ROUTES.vendorPaymentDetail(editId), { replace: true });
      return;
    }
    const hydrated = hydrateVendorPaymentDraft(detail);
    setFormData(hydrated.formData);
    setAllocations(hydrated.allocations);
  }, [isEditing, editId, editQuery.data]);

  // Fetch vendors
  const { data: vendorsData, isLoading: vendorsLoading } = useQuery({
    queryKey: ['partners', { type: 'vendor' }],
    queryFn: () => partnersApi.list({ type: 'vendor', limit: 500 }),
    staleTime: 60_000
  });

  // Fetch accounts (cash/bank accounts)
  const { data: accountsData, isLoading: accountsLoading } = useQuery({
    queryKey: ['coa.accounts.list'],
    queryFn: () => coaApi.list({ limit: 500 }),
    staleTime: 60_000
  });

  // Fetch payment methods
  const { data: paymentMethodsData, isLoading: methodsLoading } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: () => paymentConfigApi.listPaymentMethods(),
    staleTime: 60_000
  });

  const { data: debitNotesData, isLoading: debitNotesLoading } = useQuery({
    queryKey: ['debitNotes', { vendorId: formData.vendorId }],
    queryFn: () => debitNotesApi.list({ vendorId: formData.vendorId, limit: 100 }),
    enabled: !!formData.vendorId,
    staleTime: 30_000
  });

  // Fetch outstanding bills for selected vendor
  const { data: billsData, isLoading: billsLoading } = useQuery({
    queryKey: ['bills', { vendorId: formData.vendorId, status: 'issued' }],
    queryFn: () => billsApi.list({ vendorId: formData.vendorId, status: 'issued', limit: 100 }),
    enabled: !!formData.vendorId,
    staleTime: 30_000
  });

  const vendors = useMemo(() => {
    const data = vendorsData?.data || vendorsData || [];
    return Array.isArray(data) ? data : [];
  }, [vendorsData]);

  const accounts = useMemo(() => {
    const data = accountsData?.data || accountsData || [];
    return Array.isArray(data) ? data : [];
  }, [accountsData]);

  const paymentMethods = useMemo(() => {
    const data = paymentMethodsData?.data || paymentMethodsData || [];
    return Array.isArray(data) ? data : [];
  }, [paymentMethodsData]);

  const bills = useMemo(() => {
    const data = billsData?.data || billsData || [];
    return Array.isArray(data) ? data : [];
  }, [billsData]);

  const debitNotes = useMemo(() => {
    const data = debitNotesData?.data || debitNotesData || [];
    return Array.isArray(data) ? data : [];
  }, [debitNotesData]);

  const availableDebitNotes = useMemo(() => debitNotes.filter((note) => {
    const noteVendorId = note.vendor_id || note.vendorId;
    const status = (note.status || note.workflow_status || '').toLowerCase();
    const remainingRaw = note.balance?.remaining ?? note.remaining_amount ?? note.remaining ?? note.unapplied_amount ?? note.balance_remaining ?? note.total;
    const remainingUnits = moneyUnits(remainingRaw || '0');
    return (!formData.vendorId || noteVendorId === formData.vendorId) && remainingUnits > 0n && !['voided', 'draft', 'rejected'].includes(status);
  }), [debitNotes, formData.vendorId]);

  const vendorOptions = [
    { value: '', label: 'Select vendor...' },
    ...vendors.map(v => ({
      value: v.id,
      label: `${v.code || ''} - ${v.name || 'Unnamed'}`.trim()
    }))
  ];

  const paymentAccountOptions = accounts
    .filter((account) => {
      const postable = account.is_postable ?? account.isPostable;
      const status = String(account.status ?? 'active').toLowerCase();
      return postable !== false && status === 'active';
    })
    .map((account) => ({
      value: account.id,
      label: `${account.code || ''}${account.code ? ' — ' : ''}${account.name || account.accountName || 'Account'}`,
      account,
    }));

  const methodOptions = [
    { value: '', label: 'Select method...' },
    ...paymentMethods
      .filter(m => m.status === 'active')
      .map(m => ({
        value: m.id,
        label: `${m.name || ''} (${m.code || ''})${m.default_account_name ? ` — ${m.default_account_code ? `${m.default_account_code} ` : ''}${m.default_account_name}` : ''}`.trim(),
        method: m,
      }))
  ];

  const billOptions = [
    { value: '', label: 'Select bill...' },
    ...bills.map(b => ({
      value: b.id,
      label: formatDocumentOptionLabel(b, 'bill'),
      bill: b
    }))
  ];

  const handlePaymentMethodChange = (paymentMethodId) => {
    const method = paymentMethods.find((row) => row.id === paymentMethodId);
    const mappedAccountId = method?.default_account_id ?? method?.defaultAccountId ?? '';
    setFormData((current) => ({
      ...current,
      paymentMethodId,
      cashAccountId: mappedAccountId || current.cashAccountId,
    }));
  };

  const addAllocation = () => {
    setAllocations([...allocations, { billId: '', amountApplied: '' }]);
  };

  const removeAllocation = (index) => {
    setAllocations(allocations.filter((_, i) => i !== index));
  };

  const updateAllocation = (index, field, value) => {
    const updated = [...allocations];
    updated[index] = { ...updated[index], [field]: value };
    
    // Auto-fill amount if bill is selected
    if (field === 'billId' && value) {
      const selectedBill = bills.find(b => b.id === value);
      if (selectedBill && !updated[index].amountApplied) {
        const suggestedAmount = getDocumentOutstanding(selectedBill, 'bill') ?? getDocumentSettlementBasis(selectedBill, 'bill') ?? 0;
        updated[index].amountApplied = String(suggestedAmount);
      }
    }
    
    setAllocations(updated);
  };

  // Update vendor details when vendor changes
  useEffect(() => {
    if (formData.vendorId) {
      const vendor = vendors.find(v => v.id === formData.vendorId);
      setSelectedVendor(vendor);
      // Clear allocations when vendor changes
      setAllocations([]);
    } else {
      setSelectedVendor(null);
    }
  }, [formData.vendorId, vendors]);

  const partnerTaxProfileQuery = useQuery({
    queryKey: qk.partnerTaxProfiles(formData.vendorId ? { partnerId: formData.vendorId } : {}),
    queryFn: () => ghanaTaxApi.listPartnerProfiles({ partnerId: formData.vendorId }),
    enabled: Boolean(formData.vendorId),
    staleTime: 30_000,
  });

  const vendorTaxProfile = partnerTaxProfileQuery.data?.[0] ?? null;
  const withholdingCategory = vendorTaxProfile?.default_withholding_category || null;

  const thresholdQuery = useQuery({
    queryKey: qk.ghanaWithholdingThresholdPosition({
      partnerId: formData.vendorId,
      categoryCode: withholdingCategory,
      date: formData.paymentDate,
    }),
    queryFn: () => ghanaTaxApi.getWithholdingThresholdPosition({
      partnerId: formData.vendorId,
      categoryCode: withholdingCategory || undefined,
      date: formData.paymentDate,
    }),
    enabled: Boolean(formData.vendorId && formData.paymentDate && withholdingCategory),
    staleTime: 15_000,
  });

  const incomeWithholdingPreviewQuery = useQuery({
    queryKey: ['tax', 'ghana', 'withholding', 'vendorPaymentPreview', formData.vendorId, formData.paymentDate, formData.amountTotal, vendorTaxProfile?.withholding_tax_code_id || null],
    queryFn: () => ghanaTaxApi.previewWithholding({
      regime: 'income_wht',
      partnerId: formData.vendorId,
      eventDate: formData.paymentDate,
      paymentAmount: formData.amountTotal,
      taxCodeId: vendorTaxProfile.withholding_tax_code_id,
      categoryCode: withholdingCategory || undefined,
    }),
    enabled: Boolean(formData.vendorId && formData.paymentDate && moneyUnits(formData.amountTotal || '0') > 0n && vendorTaxProfile?.withholding_tax_code_id),
    staleTime: 5_000,
  });

  const create = useMutation({
    mutationFn: () => {
      const idempotencyKey = generateUUID(); 
      const payload = {
        vendorId: formData.vendorId,
        paymentDate: formData.paymentDate,
        paymentMethodId: formData.paymentMethodId || null,
        cashAccountId: formData.cashAccountId,
        amountTotal: moneyString(formData.amountTotal || '0'),
        reference: formData.reference || undefined,
        memo: formData.memo || undefined,
        allocations: allocations
          .filter(a => a.billId && a.amountApplied)
          .map(a => ({
            billId: a.billId,
            amountApplied: moneyString(a.amountApplied || '0')
          }))
      };
      return isEditing ? api.update(editId, payload, { idempotencyKey }) : api.create(payload, { idempotencyKey });
    },
    onSuccess: (res) => {
      toast.success(isEditing ? 'Vendor payment draft updated successfully' : 'Vendor payment created successfully');
      const id = editId ?? res?.id ?? res?.data?.id;
      if (id) navigate(ROUTES.vendorPaymentDetail(id));
      else navigate(ROUTES.vendorPayments);
    },
    onError: (e) => {
      const message = e?.response?.data?.error || e?.message || 'Failed to create vendor payment';
      toast.error(message);
    }
  });

  const totalAllocatedUnits = allocations.reduce((sum, a) => sum + moneyUnits(a.amountApplied || '0'), 0n);
  const paymentAmountUnits = moneyUnits(formData.amountTotal || '0');
  const unallocatedUnits = paymentAmountUnits - totalAllocatedUnits;
  // Presentation values only; financial decisions use fixed-point units.
  const totalAllocated = moneyNumberFromUnits(totalAllocatedUnits);
  const paymentAmount = moneyNumberFromUnits(paymentAmountUnits);
  const unallocated = moneyNumberFromUnits(unallocatedUnits);

  const isValid = 
    formData.vendorId &&
    formData.paymentDate &&
    formData.cashAccountId &&
    paymentAmountUnits > 0n &&
    unallocatedUnits >= 0n;

  const isLoading = vendorsLoading || accountsLoading || methodsLoading;

  return (
    <div className="min-h-screen ">
      {/* QuickBooks Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-100 rounded-md transition-colors"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">{isEditing ? "Edit Draft Vendor Payment" : "New Vendor Payment"}</h1>
                <p className="text-sm text-gray-600 mt-0.5">
                  Record a payment to a vendor
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                <X className="h-4 w-4 shrink-0" aria-hidden="true" /> Cancel
              </button>
              <button
                onClick={() => create.mutate()}
                disabled={create.isPending || !isValid || isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {create.isPending ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Draft Changes' : 'Save Payment')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {isLoading ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="text-sm text-gray-600">Loading payment form...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Payment Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Vendor & Payment Info */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 ">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Payment Information</h2>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Vendor <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.vendorId}
                        onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
                        options={vendorOptions}
                      />
                    </div>
                    <Input
                      label="Payment Date"
                      type="date"
                      value={formData.paymentDate}
                      onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                      required
                    />
                  </div>

                  {selectedVendor && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <div className="text-xs text-blue-800">
                        <strong>Vendor:</strong> {selectedVendor.name}
                        {selectedVendor.code && ` (${selectedVendor.code})`}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Payment Method
                      </label>
                      <Select
                        value={formData.paymentMethodId}
                        onChange={(e) => handlePaymentMethodChange(e.target.value)}
                        options={methodOptions}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cash/Bank Account <span className="text-red-500">*</span>
                      </label>
                      <AccountSelect
                        value={formData.cashAccountId}
                        onChange={(e) => setFormData({ ...formData, cashAccountId: e.target.value })}
                        options={paymentAccountOptions}
                        emptyLabel="Select payment account..."
                        allowEmpty
                      />
                      <p className="mt-1 text-xs text-gray-500">Prefilled from the selected payment method when configured. You can override it for this payment.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Input
                        label="Payment Amount"
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={formData.amountTotal}
                        onChange={(e) => setFormData({ ...formData, amountTotal: e.target.value })}
                        required
                      />
                      {paymentAmountUnits > 0n && (
                        <div className="mt-2 p-3 bg-blue-50 rounded-md">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-blue-700">Total Payment:</span>
                            <span className="font-semibold text-blue-900">${paymentAmount.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs mt-1">
                            <span className="text-blue-700">Allocated:</span>
                            <span className="font-semibold text-blue-900">${totalAllocated.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs mt-1 pt-1 border-t border-blue-200">
                            <span className="text-blue-700">Unallocated:</span>
                            <span className={`font-semibold ${unallocatedUnits < 0n ? 'text-red-600' : 'text-blue-900'}`}>
                              ${unallocated.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                    <Input
                      label="Reference / Check #"
                      placeholder="Check number, etc."
                      value={formData.reference}
                      onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Memo
                    </label>
                    <textarea
                      value={formData.memo}
                      onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
                      rows={3}
                      placeholder="Add notes about this payment..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                    />
                  </div>
                </div>
              </div>


              {/* Debit Notes */}
              {formData.vendorId && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Available Debit Notes</h3>
                      <p className="text-sm text-gray-500 mt-1">Debit notes are non-cash vendor settlements. Open one to apply it to the relevant bill.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(ROUTES.debitNoteNew)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-slate-50 transition-colors"
                      >
                        <Plus className="h-4 w-4 shrink-0" aria-hidden="true" /> New Debit Note
                      </button>
                      <button
                        onClick={() => navigate(ROUTES.debitNotes)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-slate-50 transition-colors"
                      >
                        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" /> View All
                      </button>
                    </div>
                  </div>
                  <div className="p-6">
                    {debitNotesLoading ? (
                      <div className="text-sm text-gray-600">Loading debit notes...</div>
                    ) : availableDebitNotes.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-600">No available debit notes for this vendor.</div>
                    ) : (
                      <div className="space-y-3">
                        {availableDebitNotes.map((note) => {
                          const remaining = Number(note.balance?.remaining ?? note.remaining_amount ?? note.remaining ?? note.unapplied_amount ?? note.balance_remaining ?? note.total ?? 0);
                          const noteNo = note.debit_note_no || note.code || note.id;
                          return (
                            <div key={note.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-4">
                              <div>
                                <div className="text-sm font-semibold text-gray-900">{noteNo}</div>
                                <div className="text-xs text-gray-500 mt-1">Remaining: ${remaining.toFixed(2)}</div>
                              </div>
                              <button
                                onClick={() => navigate(ROUTES.debitNoteDetail(note.id))}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-green-700 bg-green-50 border border-green-200 rounded-md hover:bg-green-100 transition-colors"
                              >
                                <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" /> Open & Apply
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bill Allocations */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200  flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Apply to Bills</h2>
                  </div>
                  <button
                    onClick={addAllocation}
                    disabled={!formData.vendorId || billsLoading}
                    className="px-3 py-1.5 text-sm font-medium text-green-700 bg-green-50 border border-green-300 rounded-md hover:bg-green-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    Add Bill
                  </button>
                </div>

                <div className="p-6">
                  {!formData.vendorId ? (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-600">
                        Select a vendor first to see outstanding bills
                      </p>
                    </div>
                  ) : billsLoading ? (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-600">Loading bills...</p>
                    </div>
                  ) : allocations.length === 0 ? (
                    <div className="text-center py-12">
                      <DollarSign className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No Bills Applied</h3>
                      <p className="text-sm text-gray-600 mb-4">
                        {bills.length > 0 
                          ? `${bills.length} outstanding bill${bills.length !== 1 ? 's' : ''} available`
                          : 'No outstanding bills found for this vendor'}
                      </p>
                      {bills.length > 0 && (
                        <button
                          onClick={addAllocation}
                          className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 transition-colors inline-flex items-center gap-2"
                        >
                          <Plus className="h-4 w-4" />
                          Apply to Bill
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {allocations.map((allocation, index) => {
                        const selectedBill = bills.find(b => b.id === allocation.billId);
                        return (
                          <div key={index} className="flex gap-3 items-start p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                            <div className="flex-1 grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  Bill
                                </label>
                                <Select
                                  value={allocation.billId}
                                  onChange={(e) => updateAllocation(index, 'billId', e.target.value)}
                                  options={billOptions}
                                />
                                {selectedBill && (() => {
                                  const gross = Number(selectedBill.total ?? 0);
                                  const withholding = getDocumentWithholding(selectedBill, 'bill') ?? 0;
                                  const settlementBasis = getDocumentSettlementBasis(selectedBill, 'bill') ?? gross;
                                  const open = getDocumentOutstanding(selectedBill, 'bill') ?? settlementBasis;
                                  return (
                                    <div className="mt-2 rounded-lg bg-gray-50 border border-gray-200 p-3 text-xs text-gray-700 space-y-1">
                                      <div className="flex justify-between"><span>Gross bill</span><span>{formatDocumentAmount(selectedBill)}</span></div>
                                      <div className="flex justify-between"><span>Withholding</span><span>${withholding.toFixed(2)}</span></div>
                                      <div className="flex justify-between"><span>Settlement basis</span><span>${settlementBasis.toFixed(2)}</span></div>
                                      <div className="flex justify-between font-semibold border-t border-gray-200 pt-1"><span>Open balance</span><span>${open.toFixed(2)}</span></div>
                                    </div>
                                  );
                                })()}
                              </div>
                              <Input
                                label="Cash Paid / Applied"
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={allocation.amountApplied}
                                onChange={(e) => updateAllocation(index, 'amountApplied', e.target.value)}
                              />
                            </div>
                            <button
                              onClick={() => removeAllocation(index)}
                              className="mt-7 p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              title="Remove allocation"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}

                      <div className="pt-3 border-t border-gray-200">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-700">Total Allocated:</span>
                          <span className="font-semibold text-gray-900">${totalAllocated.toFixed(2)}</span>
                        </div>
                        {unallocatedUnits !== 0n && (
                          <div className={`flex items-center justify-between text-sm mt-2 p-2 rounded ${
                            unallocatedUnits < 0n ? 'bg-red-50' : 'bg-yellow-50'
                          }`}>
                            <span className={`font-medium ${unallocatedUnits < 0n ? 'text-red-700' : 'text-yellow-700'}`}>
                              {unallocatedUnits < 0n ? 'Over-allocated:' : 'Unallocated:'}
                            </span>
                            <span className={`font-semibold ${unallocatedUnits < 0n ? 'text-red-900' : 'text-yellow-900'}`}>
                              ${Math.abs(unallocated).toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Summary */}
            <div className="space-y-6">
              {/* Payment Summary */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 ">
                  <h3 className="text-sm font-semibold text-gray-900">Payment Summary</h3>
                </div>
                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Payment Amount</span>
                    <span className="font-semibold text-gray-900">
                      ${paymentAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Bills Applied</span>
                    <span className="font-semibold text-gray-900">
                      {allocations.filter(a => a.billId).length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm pt-3 border-t border-gray-200">
                    <span className="text-gray-600">Total Allocated</span>
                    <span className="font-semibold text-gray-900">
                      ${totalAllocated.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm pb-3 border-b border-gray-200">
                    <span className="text-gray-600">Unallocated</span>
                    <span className={`font-semibold ${unallocatedUnits < 0n ? 'text-red-600' : unallocatedUnits > 0n ? 'text-yellow-600' : 'text-green-600'}`}>
                      ${unallocated.toFixed(2)}
                    </span>
                  </div>

                  <div className="text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <span>Idempotency Key:</span>
                      <code className="bg-gray-100 px-1 py-0.5 rounded text-[10px]">
                        {idempotencyKey.slice(0, 8)}...
                      </code>
                    </div>
                  </div>

                  {unallocatedUnits < 0n && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-800">
                          Allocated amount exceeds payment amount. Please adjust.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Ghana withholding preview */}
              {formData.vendorId && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-sm font-semibold text-gray-900">Ghana Withholding Check</h3>
                  </div>
                  <div className="p-6 space-y-3 text-sm">
                    {!vendorTaxProfile ? (
                      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800">
                        This vendor has no Ghana tax profile. Configure its withholding category before relying on automatic WHT checks.
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between"><span className="text-gray-600">Income WHT</span><span className="font-medium">{vendorTaxProfile.withholding_applicable === false ? 'Not applicable' : 'Configured'}</span></div>
                        <div className="flex items-center justify-between"><span className="text-gray-600">WHT category</span><span className="font-medium">{withholdingCategory || 'Not set'}</span></div>
                        <div className="flex items-center justify-between"><span className="text-gray-600">WHVAT eligibility</span><span className="font-medium">{vendorTaxProfile.vat_withholding_eligible === false ? 'Not eligible' : 'Eligible / subject to transaction test'}</span></div>
                        {thresholdQuery.data ? (
                          <div className="rounded-md bg-slate-50 p-3 space-y-1">
                            <div className="flex justify-between"><span>Prior qualifying payments</span><strong>{Number(thresholdQuery.data.qualifyingPayments || 0).toLocaleString('en-GH', { style: 'currency', currency: 'GHS' })}</strong></div>
                            <div className="flex justify-between"><span>Annual threshold</span><strong>{Number(thresholdQuery.data.thresholdAmount || 0).toLocaleString('en-GH', { style: 'currency', currency: 'GHS' })}</strong></div>
                            <div className="flex justify-between"><span>Remaining before threshold</span><strong>{Number(thresholdQuery.data.remainingAmount || 0).toLocaleString('en-GH', { style: 'currency', currency: 'GHS' })}</strong></div>
                          </div>
                        ) : null}
                        {incomeWithholdingPreviewQuery.data ? (
                          <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-blue-900">
                            <div className="flex justify-between"><span>Indicative WHT rate</span><strong>{Number(incomeWithholdingPreviewQuery.data.rate || 0).toFixed(2)}%</strong></div>
                            <div className="mt-1 flex justify-between"><span>Indicative WHT</span><strong>{Number(incomeWithholdingPreviewQuery.data.withheldAmount || 0).toLocaleString('en-GH', { style: 'currency', currency: 'GHS' })}</strong></div>
                            <div className="mt-1 flex justify-between"><span>Threshold status</span><strong>{String(incomeWithholdingPreviewQuery.data.thresholdStatus || 'not_applicable').replaceAll('_', ' ')}</strong></div>
                            <p className="mt-2 text-xs text-blue-700">This is an on-screen estimate from the entered payment amount. Final statutory capture at posting uses the bill tax lines and actual payment allocations.</p>
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Validation Status */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 ">
                  <h3 className="text-sm font-semibold text-gray-900">Required Fields</h3>
                </div>
                <div className="p-6 space-y-2">
                  {[
                    { label: 'Vendor', valid: !!formData.vendorId },
                    { label: 'Payment Date', valid: !!formData.paymentDate },
                    { label: 'Cash Account', valid: !!formData.cashAccountId },
                    { label: 'Payment Amount > 0', valid: paymentAmountUnits > 0n },
                    { label: 'No Over-allocation', valid: unallocatedUnits >= 0n }
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs ${
                        item.valid ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                      }`}>
                        {item.valid && '✓'}
                      </div>
                      <span className={item.valid ? 'text-gray-900' : 'text-gray-500'}>
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}