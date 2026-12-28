import { formatDate } from '../../../shared/utils/formatDate.js';
import { clientLogger } from "../../../shared/utils/clientLogger.js";
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileMinus2, Plus, Trash2, DollarSign, Calendar, User, FileText, Percent, Save } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeDebitNotesApi } from '../api/debitNotes.api.js';
import { makePartnersApi } from '../../../features/business/api/partners.api.js';
import { makeCoaApi } from '../../accounting/chartOfAccounts/api/coa.api.js';
import { makeTaxApi } from '../../accounting/tax/api/tax.api.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { applyTaxProfileToDocument, buildTransactionTaxPayload, computeDocumentSummary, normalizeRows } from '../../../shared/tax/frontendTax.js';
import { hydrateDebitNoteDraft } from '../utils/draftHydration.js'; import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { debitNoteFromBill } from '../utils/sourcePrefill.js'; import { getBaseCurrency } from '../../../shared/utils/baseCurrency.js';
import { SourcePrefillBanner } from '../components/SourcePrefillBanner.jsx'; import { useSourcePrefill } from '../hooks/useSourcePrefill.js';

const EMPTY_LINE = { description: '', quantity: 1, unitPrice: 0, expenseAccountId: '', taxCodeId: '', taxAmount: 0, withholdingApplicable: false, withholdingTaxCodeId: '', withholdingRate: '', recoverablePercent: 100, exemptionReasonCode: '' };

// Generate UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default function DebitNoteCreate() {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const isEditing = !!editId;
  const { http } = useApi();
  const debitNotesApi = useMemo(() => makeDebitNotesApi(http), [http]);
  const partnersApi = useMemo(() => makePartnersApi(http), [http]);
  const coaApi = useMemo(() => makeCoaApi(http), [http]);
  const taxApi = useMemo(() => makeTaxApi(http), [http]);
  const toast = useToast();

  const [payload, setPayload] = useState({
    vendorId: '',
    debitNoteDate: new Date().toISOString().split('T')[0],
    memo: '',
    lines: [EMPTY_LINE]
  });

  const prefill = useSourcePrefill({
    accepts: ['bill'],
    enabled: !isEditing,
    onApply: ({ detail, partnerId }) => {
      // Lines copied from the bill keep its tax, so the vendor's tax defaults must not be added to them.
      if (detail) lastAppliedVendorTaxProfileRef.current = debitNoteFromBill(detail).vendorId;
      setPayload((current) => ({ ...current, ...(detail ? debitNoteFromBill(detail) : { vendorId: partnerId }) }));
    }
  });

  const editQuery = useQuery({
    queryKey: ['debitNote-draft-edit', editId],
    queryFn: () => debitNotesApi.get(editId),
    enabled: isEditing
  });

  useEffect(() => {
    if (!isEditing || !editQuery.data) return;
    const detail = editQuery.data?.data ?? editQuery.data;
    if (!['draft', 'rejected'].includes(String(detail?.status ?? '').toLowerCase())) {
      toast.error('Only draft or rejected debit notes can be edited');
      navigate(ROUTES.debitNoteDetail(editId), { replace: true });
      return;
    }
    const hydrated = hydrateDebitNoteDraft(detail);
    setPayload(hydrated);
    lastAppliedVendorTaxProfileRef.current = hydrated.vendorId;
  }, [isEditing, editId, editQuery.data]);

  // Load partners (vendors only)
  const partnersQuery = useQuery({
    queryKey: ['partners'],
    queryFn: () => partnersApi.list()
  });

  // Load chart of accounts
  const coaQuery = useQuery({
    queryKey: ['coa'],
    queryFn: () => coaApi.list()
  });

  // Load tax codes
  const taxCodesQuery = useQuery({
    queryKey: ['tax-codes'],
    queryFn: () => taxApi.listCodes(),
    staleTime: 60000 // 1 minute
  });

  const selectedVendorTaxProfileQuery = useQuery({
    queryKey: ['partners', payload.vendorId, 'taxProfile'],
    queryFn: () => partnersApi.getTaxProfile(payload.vendorId),
    enabled: !!payload.vendorId
  });

  const partners = normalizeRows(partnersQuery.data);
  const accounts = normalizeRows(coaQuery.data);
  const taxCodes = normalizeRows(taxCodesQuery.data);

  // Filter vendors only
  const vendors = partners.filter(p => p.type === 'vendor');
  
  // Filter expense accounts only
  const expenseAccounts = accounts.filter(acc => 
    acc.account_type_code?.toLowerCase().includes('expense') ||
    acc.category_name?.toLowerCase().includes('expense')
  );

  // Filter active tax codes
  const activeTaxCodes = taxCodes.filter(tax => tax.status === 'active' || tax.is_active);
  const withholdingTaxCodes = activeTaxCodes.filter((tax) => String(tax.tax_category || tax.taxCategory || '').toLowerCase() === 'withholding');

  const summary = useMemo(() => computeDocumentSummary({ lines: payload.lines, taxCodes: activeTaxCodes, pricingMode: 'exclusive' }), [payload.lines, activeTaxCodes]);
  const lastAppliedVendorTaxProfileRef = useRef('');
  const apiPayload = useMemo(() => buildTransactionTaxPayload(payload, { partnerKey: 'vendorId', dateKey: 'debitNoteDate', referenceKey: null, accountField: 'expenseAccountId', taxCodes: activeTaxCodes }), [payload, activeTaxCodes]);

  const create = useMutation({
    mutationFn: () => {
      const idempotencyKey = generateUUID();
      return isEditing ? debitNotesApi.update(editId, apiPayload, { idempotencyKey }) : debitNotesApi.create(apiPayload, { idempotencyKey });
    },
    onSuccess: (res) => {
      toast.success(isEditing ? 'Debit note draft updated successfully' : 'Debit note created successfully');
      const id = editId ?? res?.id ?? res?.data?.id;
      if (id) navigate(ROUTES.debitNoteDetail(id));
      else navigate(ROUTES.debitNotes);
    },
    onError: (e) => {
      const message = e?.response?.data?.error ?? e?.response?.data?.message ?? e?.message ?? 'Failed to create debit note';
      toast.error(message);
      clientLogger.error('Create debit note failed', e);
    }
  });


  useEffect(() => {
    if (!payload.vendorId) {
      lastAppliedVendorTaxProfileRef.current = '';
      return;
    }
    const profile = selectedVendorTaxProfileQuery.data;
    if (!profile || lastAppliedVendorTaxProfileRef.current === payload.vendorId) return;
    setPayload((current) => applyTaxProfileToDocument(current, profile));
    lastAppliedVendorTaxProfileRef.current = payload.vendorId;
  }, [payload.vendorId, selectedVendorTaxProfileQuery.data]);

  const addLine = useCallback(() => {
    setPayload(prev => ({
      ...prev,
      lines: [...prev.lines, EMPTY_LINE]
    }));
  }, []);

  const removeLine = useCallback((index) => {
    if (payload.lines.length === 1) {
      toast.error('At least one line item is required');
      return;
    }
    setPayload(prev => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index)
    }));
  }, [payload.lines.length]);

  const updateLine = useCallback((index, field, value) => {
    setPayload(prev => {
      const newLines = [...prev.lines];
      newLines[index] = { ...newLines[index], [field]: value };

      if (field === 'withholdingApplicable' && !value) {
        newLines[index].withholdingTaxCodeId = '';
        newLines[index].withholdingRate = '';
      }

      if (field === 'withholdingTaxCodeId') {
        newLines[index].withholdingApplicable = !!value;
      }

      if (field === 'taxCodeId' && value) {
        newLines[index].exemptionReasonCode = '';
      }

      if (field === 'taxCodeId' && !value) {
        newLines[index].taxAmount = 0;
      }

      if (field === 'taxCodeId' && value) {
        const selectedTaxCode = activeTaxCodes.find(tax => tax.id === value);
        if (selectedTaxCode && selectedTaxCode.rate) {
          const quantity = parseFloat(newLines[index].quantity) || 1;
          const unitPrice = parseFloat(newLines[index].unitPrice) || 0;
          const subtotal = quantity * unitPrice;
          const taxRate = parseFloat(selectedTaxCode.rate) || 0;
          const taxAmount = subtotal * (taxRate / 100);
          newLines[index].taxAmount = taxAmount.toFixed(2);
        }
      }

      if ((field === 'quantity' || field === 'unitPrice') && newLines[index].taxCodeId) {
        const selectedTaxCode = activeTaxCodes.find(tax => tax.id === newLines[index].taxCodeId);
        if (selectedTaxCode && selectedTaxCode.rate) {
          const quantity = parseFloat(newLines[index].quantity) || 1;
          const unitPrice = parseFloat(newLines[index].unitPrice) || 0;
          const subtotal = quantity * unitPrice;
          const taxRate = parseFloat(selectedTaxCode.rate) || 0;
          const taxAmount = subtotal * (taxRate / 100);
          newLines[index].taxAmount = taxAmount.toFixed(2);
        }
      }

      return { ...prev, lines: newLines };
    });
  }, [activeTaxCodes]);

  const updateField = useCallback((field, value) => {
    if (field === 'vendorId') lastAppliedVendorTaxProfileRef.current = '';
    setPayload(prev => ({ ...prev, [field]: value }));
  }, []);

  const subtotal = summary.subtotal;
  const totalTax = summary.taxTotal;
  const totalWithholding = summary.withholdingTotal;
  const total = summary.grandTotal;
  const netTotal = summary.payableTotal;

  const selectedVendor = vendors.find(v => v.id === payload.vendorId);

  const handleSubmit = useCallback(() => {
    // Validate required fields
    if (!payload.vendorId) {
      toast.error('Please select a vendor');
      return;
    }
    
    if (!payload.debitNoteDate) {
      toast.error('Please select a debit note date');
      return;
    }
    
    if (payload.lines.some(line => !line.description.trim())) {
      toast.error('Please fill in all line item descriptions');
      return;
    }
    
    if (payload.lines.some(line => !line.expenseAccountId)) {
      toast.error('Please select an expense account for all line items');
      return;
    }
    
    if (payload.lines.some(line => line.quantity <= 0)) {
      toast.error('Quantity must be greater than 0 for all line items');
      return;
    }
    
    if (payload.lines.some(line => line.unitPrice < 0)) {
      toast.error('Unit price cannot be negative');
      return;
    }

    if (payload.lines.some((line) => line.withholdingApplicable && !line.withholdingTaxCodeId)) {
      toast.error('Please select a withholding tax code for each line where withholding applies');
      return;
    }
    
    // Submit with fresh idempotency key
    create.mutate();
  }, [payload, create]);

  const handleBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  return (
    <div className="min-h-screen ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <FileMinus2 className="h-7 w-7 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">{isEditing ? "Edit Draft Debit Note" : "New Debit Note"}</h1>
              </div>
              <p className="text-sm text-gray-600">
                Create a vendor credit for AP adjustments and bill applications
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button leftIcon={ArrowLeft} 
                variant="outline"
                onClick={handleBack}
                disabled={create.isPending}
                className="border-gray-300"
              >
                Cancel
              </Button>
              <Button leftIcon={isEditing ? Save : Plus} 
                onClick={handleSubmit}
                disabled={create.isPending}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {create.isPending ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Draft Changes' : 'Create Debit Note')}
              </Button>
            </div>
          </div>
        </div>

        <SourcePrefillBanner prefill={prefill} />

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Sidebar - Summary */}
          <div className="lg:col-span-1 space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Debit Note Summary</h3>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <User className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Vendor</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {selectedVendor ? (
                        <div>
                          <div>{selectedVendor.name || selectedVendor.business_name || 'Unknown'}</div>
                          {selectedVendor.email && (
                            <div className="text-xs text-gray-500 mt-0.5">{selectedVendor.email}</div>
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
                    <div className="text-xs text-gray-500">Debit Note Date</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {formatDate(payload.debitNoteDate) || <span className="text-gray-400">Not set</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Line Items</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {payload.lines.length}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium text-gray-900">
                      {formatMoney(subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Tax</span>
                    <span className="font-medium text-gray-900">
                      {formatMoney(totalTax)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Withholding</span>
                    <span className="font-medium text-gray-900">
                      {formatMoney(totalWithholding)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Net amount</span>
                    <span className="font-medium text-gray-900">
                      {formatMoney(netTotal)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-blue-600" />
                        <span className="text-sm font-semibold text-gray-700">Total Credit</span>
                      </div>
                      <span className="text-lg font-bold text-gray-900">
                        {formatMoney(total)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Next Steps Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Next Steps</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-xs">
                  <div className="mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 bg-blue-100 text-blue-600 font-semibold">
                    1
                  </div>
                  <div>
                    <div className="font-medium text-gray-700">Create debit note</div>
                    <div className="text-gray-500 mt-0.5">Fill in the form and save as draft</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-xs">
                  <div className="mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-100 text-gray-400 font-semibold">
                    2
                  </div>
                  <div>
                    <div className="font-medium text-gray-700">Issue the note</div>
                    <div className="text-gray-500 mt-0.5">Make it available for use</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-xs">
                  <div className="mt-0.5 h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-100 text-gray-400 font-semibold">
                    3
                  </div>
                  <div>
                    <div className="font-medium text-gray-700">Apply to bill</div>
                    <div className="text-gray-500 mt-0.5">Reduce vendor bill balance</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content - Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-base font-semibold text-gray-900 mb-5">Basic Information</h3>
              
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vendor <span className="text-red-500">*</span>
                  </label>
                  {partnersQuery.isLoading ? (
                    <div className="text-sm text-gray-500">Loading vendors...</div>
                  ) : (
                    <Select
                      value={payload.vendorId}
                      onChange={(e) => updateField('vendorId', e.target.value)}
                     
                      required
                    >
                      <option value="">Select a vendor</option>
                      {vendors.map((vendor) => (
                        <option key={vendor.id} value={vendor.id}>
                          {vendor.name || vendor.business_name || vendor.id}
                          {vendor.code ? ` (${vendor.code})` : ''}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Debit Note Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={payload.debitNoteDate}
                    onChange={(e) => updateField('debitNoteDate', e.target.value)}
                    required
                  />
                </div>

                <div className="md:col-span-2">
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

            {/* Line Items */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-semibold text-gray-900">Line Items</h3>
                <Button leftIcon={Plus}
                  variant="outline"
                  size="sm"
                  onClick={addLine}
                  className="border-blue-600 text-blue-700 hover:bg-blue-50"
                >
                  Add Line
                </Button>
              </div>

              <div className="space-y-4">
                {payload.lines.map((line, index) => (
                  <div key={index} className=" rounded-lg border border-gray-200 p-4">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-semibold text-gray-700">Item #{index + 1}</span>
                      {payload.lines.length > 1 && (
                        <button
                          onClick={() => removeLine(index)}
                          className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors"
                          type="button"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1.5">
                          Description <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={line.description}
                          onChange={(e) => updateLine(index, 'description', e.target.value)}
                          placeholder="Credit item description"
                          required
                        />
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Expense Account <span className="text-red-500">*</span>
                          </label>
                          {coaQuery.isLoading ? (
                            <div className="text-xs text-gray-500 py-2">Loading accounts...</div>
                          ) : (
                            <AccountSelect
                              value={line.expenseAccountId}
                              onChange={(e) => updateLine(index, 'expenseAccountId', e.target.value)}
                              filters={{ accountTypeCodes: ['EXPENSE'] }}
                              required
                            />
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Tax Code (Optional)
                          </label>
                          {taxCodesQuery.isLoading ? (
                            <div className="text-xs text-gray-500 py-2">Loading tax codes...</div>
                          ) : (
                            <div className="relative">
                              <Select
                                value={line.taxCodeId}
                                onChange={(e) => updateLine(index, 'taxCodeId', e.target.value)}
                               
                              >
                                <option value="">No tax</option>
                                {activeTaxCodes.map((tax) => {
                                  const taxRate = parseFloat(tax.rate) || 0;
                                  const displayName = tax.name || tax.code || 'Unknown tax code';
                                  return (
                                    <option key={tax.id} value={tax.id}>
                                      {displayName} {taxRate > 0 ? `(${taxRate}%)` : ''}
                                    </option>
                                  );
                                })}
                              </Select>
                            </div>
                          )}
                        </div>

                        <div className="md:col-span-2 grid gap-4 md:grid-cols-2">
                          <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
                            <input
                              type="checkbox"
                              checked={!!line.withholdingApplicable}
                              onChange={(e) => updateLine(index, 'withholdingApplicable', e.target.checked)}
                            />
                            Withholding applies
                          </label>

                          {line.withholdingApplicable ? (
                            <Select
                              label="Withholding tax code"
                              value={line.withholdingTaxCodeId || ''}
                              onChange={(e) => updateLine(index, 'withholdingTaxCodeId', e.target.value)}
                              options={[{ value: '', label: 'No withholding tax code' }, ...withholdingTaxCodes.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))]}
                            />
                          ) : null}

                          {line.withholdingApplicable ? (
                            <Input
                              label="Withholding rate override (%)"
                              type="number"
                              value={line.withholdingRate}
                              onChange={(e) => updateLine(index, 'withholdingRate', Number(e.target.value))}
                            />
                          ) : null}
                          <Input
                            label="Recoverable tax (%)"
                            type="number"
                            value={line.recoverablePercent}
                            onChange={(e) => updateLine(index, 'recoverablePercent', Number(e.target.value))}
                          />

                          {!line.taxCodeId ? (
                            <Input
                              label="Exemption reason"
                              value={line.exemptionReasonCode}
                              onChange={(e) => updateLine(index, 'exemptionReasonCode', e.target.value)}
                              placeholder="optional"
                            />
                          ) : null}
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Quantity <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={line.quantity}
                            onChange={(e) => updateLine(index, 'quantity', parseFloat(e.target.value) || 1)}
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Unit Price <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">{getBaseCurrency()}</span>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.unitPrice}
                              onChange={(e) => updateLine(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                              className="pl-12"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Tax Amount
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs">{getBaseCurrency()}</span>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.taxAmount}
                              onChange={(e) => updateLine(index, 'taxAmount', parseFloat(e.target.value) || 0)}
                              className="pl-12"
                              disabled={line.taxCodeId} // Auto-calculated when tax code is selected
                            />
                          </div>
                          {line.taxCodeId && (
                            <div className="text-xs text-gray-500 mt-1">
                              Auto-calculated based on tax code
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-gray-300 flex justify-between items-center">
                      <div className="flex flex-col">
                        <span className="text-xs text-gray-600">Line Total</span>
                        {line.taxCodeId && (
                          <span className="text-xs text-gray-500 mt-0.5">
                            Includes tax: {formatMoney(line.taxAmount || 0)}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-bold text-gray-900">
                        {formatMoney(((line.quantity * line.unitPrice) + (parseFloat(line.taxAmount) || 0)).toFixed(2))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals Summary */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex justify-end">
                  <div className="w-full md:w-80 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium text-gray-900">{formatMoney(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Total Tax</span>
                      <span className="font-medium text-gray-900">{formatMoney(totalTax)}</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                      <span className="text-gray-900">Total Credit</span>
                      <span className="text-gray-900">{formatMoney(total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}