import { clientLogger } from "../../../shared/utils/clientLogger.js";
import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, DollarSign, Calendar, User, FileText, FilePlus2, Save } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { useApi } from '../../../shared/hooks/useApi.js';
import { qk } from '../../../shared/query/keys.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { CurrencySelect } from '../../../shared/components/forms/CurrencySelect.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { makeOpsDocsApi } from '../api/opsDocs.api.js';
import { makePartnersApi } from '../../business/api/partners.api.js';
import { makePeriodsApi } from '../../accounting/periods/api/periods.api.js';
import { endpoints } from '../../../shared/api/endpoints.js';
import { getPhase1ModuleConfig } from './moduleConfigs.js';
import { hasBlankLines, makeEmptyForm, partnerRoleOf, sanitizePayload, toCurrency, withPartner } from './helpers.js';
import { hydrateOperationalDraft } from '../utils/draftHydration.js';
import { formatDate } from '../../../shared/utils/formatDate.js';
import { getBaseCurrency } from '../../../shared/utils/baseCurrency.js';
import { SourcePrefillBanner } from '../components/SourcePrefillBanner.jsx';
import { useSourcePrefill } from '../hooks/useSourcePrefill.js';
import { OPERATIONAL_SOURCES, operationalFromSource } from '../utils/sourcePrefill.js';

// Generate UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default function OperationalDocCreate({ moduleKey }) {
  const config = getPhase1ModuleConfig(moduleKey);
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const isEditing = !!editId;
  const toast = useToast();
  const { http } = useApi();
  const api = useMemo(() => makeOpsDocsApi(http, config.endpoints), [http, config]);
  const partnersApi = useMemo(() => makePartnersApi(http), [http]);
  const periodsApi = useMemo(() => makePeriodsApi(http), [http]);
  
  const [form, setForm] = useState(() => makeEmptyForm(config));
  const [, setSearchParams] = useSearchParams();
  const partnerRole = partnerRoleOf(config, form);

  const prefill = useSourcePrefill({
    accepts: OPERATIONAL_SOURCES[moduleKey],
    enabled: !isEditing,
    onApply: ({ type, detail, partnerId, today }) => setForm((prev) => ({
      ...prev,
      ...(detail ? operationalFromSource(moduleKey, type, detail, today) : { partnerId })
    }))
  });

  const editQuery = useQuery({
    queryKey: ['phase1-draft-edit', moduleKey, editId],
    queryFn: () => api.get(editId),
    enabled: isEditing
  });

  useEffect(() => {
    if (!isEditing || !editQuery.data) return;
    const detail = editQuery.data?.data ?? editQuery.data;
    const header = detail?.header ?? {};
    if (!['draft', 'rejected'].includes(String(header.status ?? '').toLowerCase())) {
      toast.error(`Only draft or rejected ${config.title.toLowerCase()} can be edited`);
      navigate(config.routeDetail(editId), { replace: true });
      return;
    }
    setForm(hydrateOperationalDraft(detail, makeEmptyForm(config)));
  }, [isEditing, editId, editQuery.data, moduleKey]);

  // Fetch periods for date-based documents
  const periodsQuery = useQuery({
    queryKey: ['periods', 'open'],
    queryFn: () => periodsApi.list({ status: 'open' }),
    enabled: config.requirePeriod || config.key === 'journal' // Enable for documents that need periods
  });

  const partnersQuery = useQuery({
    queryKey: ['partners', partnerRole],
    queryFn: () => partnerRole ? partnersApi.list({ type: partnerRole }) : Promise.resolve([])
  });
  
  const employeesQuery = useQuery({
    queryKey: ['hr.employees.options'],
    queryFn: async () => (await http.get(endpoints.modules.transactions.advances.employeeOptions)).data,
    enabled: config.key === 'advances'
  });

  const sourceDocsQuery = useQuery({
    queryKey: ['transactions', 'source-docs', config.key, form.returnType, form.refundType],
    enabled: config.requireSourceDocument,
    queryFn: async () => {
      if (config.key === 'goodsReceipts') {
        const srcApi = makeOpsDocsApi(http, getPhase1ModuleConfig('purchaseOrders').endpoints);
        return srcApi.list({ limit: 200, offset: 0 });
      }
      if (config.key === 'returns') {
        const sourceKey = form.returnType === 'purchase_return' ? 'purchaseOrders' : 'salesOrders';
        const srcApi = makeOpsDocsApi(http, getPhase1ModuleConfig(sourceKey).endpoints);
        return srcApi.list({ limit: 200, offset: 0 });
      }
      if (config.key === 'refunds') {
        const sourceKey = form.refundType === 'vendor_refund' ? 'vendorPayments' : 'customerReceipts';
        const endpointsMap = form.refundType === 'vendor_refund' ? endpoints.modules.transactions.vendorPayments : endpoints.modules.transactions.customerReceipts;
        const srcApi = makeOpsDocsApi(http, endpointsMap);
        return srcApi.list({ limit: 200, offset: 0 });
      }
      return [];
    }
  });

  const partners = Array.isArray(partnersQuery.data) ? partnersQuery.data : partnersQuery.data?.data ?? [];
  const periods = Array.isArray(periodsQuery.data) ? periodsQuery.data : periodsQuery.data?.data ?? [];
  const employees = Array.isArray(employeesQuery.data) ? employeesQuery.data : employeesQuery.data?.data ?? [];
  const sourceDocs = Array.isArray(sourceDocsQuery.data) ? sourceDocsQuery.data : sourceDocsQuery.data?.data ?? [];
  
  const filteredPartners = partnerRole ? partners.filter(p => p.type === partnerRole) : partners;
  
  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  // Changing the kind of return, refund or advance changes who it can be with.
  const updateExtraField = (key, value) => {
    const next = { ...form, [key]: value };
    if (partnerRoleOf(config, next) === partnerRole) return setForm(next);
    setSearchParams({}, { replace: true });
    return setForm(withPartner(next, ''));
  };
  const changePartner = (partnerId) => {
    // A refund belongs to the partner of the receipt, payment or note it returns.
    if (!form.refundSourceId) return updateField('partnerId', partnerId);
    setSearchParams({}, { replace: true });
    return setForm(withPartner(form, partnerId));
  };

  const changeSourceDocument = (sourceDocumentId) => {
    updateField('sourceDocumentId', sourceDocumentId);
    // Fill in from the order, unless the user has already entered their own lines.
    if (!sourceDocumentId || isEditing || !hasBlankLines(form)) return;
    const type = OPERATIONAL_SOURCES[moduleKey]?.find((source) => (source === 'purchaseOrder') === (partnerRole === 'vendor'));
    if (type) setSearchParams({ from: `${type}:${sourceDocumentId}` }, { replace: true });
  };
  
  const addLine = () => setForm((prev) => ({ 
    ...prev, 
    lines: [...(prev.lines || []), { 
      description: '', 
      quantity: 1, 
      unitPrice: 0, 
      lineTotal: 0, 
      accountId: '' 
    }] 
  }));
  
  const updateLine = (idx, key, value) => setForm((prev) => {
    const lines = [...(prev.lines || [])];
    lines[idx] = { ...lines[idx], [key]: value };
    if (key === 'quantity' || key === 'unitPrice') {
      const qty = Number(lines[idx].quantity || 0);
      const price = Number(lines[idx].unitPrice || 0);
      lines[idx].lineTotal = Number((qty * price).toFixed(2));
    }
    return { ...prev, lines };
  });
  
  const removeLine = (idx) => setForm((prev) => ({ 
    ...prev, 
    lines: (prev.lines || []).filter((_, i) => i !== idx) 
  }));

  const linesTotal = useMemo(() => 
    (form.lines || []).reduce((sum, line) => sum + Number(line.lineTotal || 0), 0), 
    [form.lines]
  );

  const create = useMutation({
    mutationFn: () => {
      // Generate fresh idempotency key for each mutation attempt
      const idempotencyKey = generateUUID();
      const body = sanitizePayload(config, form);
      return isEditing ? api.update(editId, body, { idempotencyKey }) : api.create(body, { idempotencyKey });
    },
    onSuccess: (created) => {
      toast.success(isEditing ? `${config.singular} draft updated successfully.` : `${config.singular} created successfully.`);
      const id = editId ?? created?.id ?? created?.data?.id;
      if (id) navigate(config.routeDetail(id));
      else navigate(config.routeList);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || `Failed to create ${config.singular.toLowerCase()}.`);
      clientLogger.error(`Create ${config.singular} failed`, err);
    }
  });

  const partnerOptions = filteredPartners.map((p) => ({ 
    value: p.id, 
    label: p.name || p.businessName || p.id 
  }));
  
  const periodOptions = periods.map((p) => ({ value: p.id, label: p.name || p.code || p.id }));
  const employeeOptions = employees.map((e) => ({ value: e.id, label: [e.first_name, e.last_name].filter(Boolean).join(' ') || e.employee_no }));
  const sourceDocumentOptions = sourceDocs.map((d) => ({ value: d.id, label: [d.document_no || d.code || d.reference, d.partner_name, d.memo || d.description].filter(Boolean).join(' — ') || d.id }));

  const selectedPartner = filteredPartners.find(p => p.id === form.partnerId);
  const selectedPeriod = periods.find(p => p.id === form.periodId);

  const handleSubmit = () => {
    // Validate required fields
    if (partnerRole && !form.partnerId) {
      toast.error(`Please select a ${partnerRole}`);
      return;
    }
    
    // Validate period for documents that need it
    if ((config.requirePeriod || config.key === 'journal') && !form.periodId) {
      toast.error('Please select an accounting period');
      return;
    }
    
    if (!form.date) {
      toast.error('Please select a date');
      return;
    }
    if (config.requireCashAccount && !form.cashAccountId) return toast.error('Please select a cash or bank account');
    if (config.requireDueDate && !form.dueDate) {
      toast.error('Please select a due date');
      return;
    }
    
    if (config.lineMode !== 'none') {
      if ((form.lines || []).some(line => !line.description?.trim())) {
        toast.error('Please fill in all line item descriptions');
        return;
      }
      
      if ((form.lines || []).some(line => !line.accountId)) {
        toast.error('Please select an account for all line items');
        return;
      }
    }
    
    // Submit with fresh idempotency key
    create.mutate();
  };

  const Icon = config.icon || FilePlus2;

  return (
    <div className="min-h-screen ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Icon className="h-7 w-7 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">{isEditing ? `Edit Draft ${config.singular}` : `New ${config.singular}`}</h1>
              </div>
              <p className="text-sm text-gray-600">
                Fill in the details below to create a new {config.singular.toLowerCase()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button leftIcon={ArrowLeft} 
                variant="outline"
                onClick={() => navigate(config.routeList)}
                className="border-gray-300"
              >
                Cancel
              </Button>
              <Button leftIcon={isEditing ? Save : Plus} 
                onClick={handleSubmit}
                disabled={create.isPending}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {create.isPending ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Draft Changes' : `Create ${config.singular}`)}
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
              <h3 className="text-sm font-semibold text-gray-900 mb-4">{config.singular} Summary</h3>
              
              <div className="space-y-3">
                {/* Period selection in summary if needed */}
                {(config.requirePeriod || config.key === 'journal') && (
                  <div className="flex items-start gap-3">
                    <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-xs text-gray-500">Accounting Period</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {selectedPeriod ? (
                          <div>
                            <div>{selectedPeriod.name || selectedPeriod.code}</div>
                            {selectedPeriod.startDate && selectedPeriod.endDate && (
                              <div className="text-xs text-gray-500 mt-0.5">
                                {formatDate(selectedPeriod.startDate)} - {formatDate(selectedPeriod.endDate)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">Not selected</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {partnerRole && (
                  <div className="flex items-start gap-3">
                    <User className="h-4 w-4 text-gray-400 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-xs text-gray-500 capitalize">{partnerRole}</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {selectedPartner ? (
                          <div>
                            <div>{selectedPartner.name || selectedPartner.businessName || 'Unknown'}</div>
                            {selectedPartner.email && (
                              <div className="text-xs text-gray-500 mt-0.5">{selectedPartner.email}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">Not selected</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-xs text-gray-500">Date</div>
                    <div className="text-sm font-medium text-gray-900 mt-0.5">
                      {formatDate(form.date) || <span className="text-gray-400">Not set</span>}
                    </div>
                  </div>
                </div>

                {config.requireDueDate && (
                  <div className="flex items-start gap-3">
                    <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-xs text-gray-500">Due Date</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {formatDate(form.dueDate) || <span className="text-gray-400">Not set</span>}
                      </div>
                    </div>
                  </div>
                )}

                {config.lineMode !== 'none' && (
                  <div className="flex items-start gap-3">
                    <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-xs text-gray-500">Line Items</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {(form.lines || []).length}
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-semibold text-gray-700">Total</span>
                    </div>
                    <span className="text-lg font-bold text-gray-900">
                      {toCurrency(linesTotal || form.amountTotal || 0, form.currencyCode || getBaseCurrency())}
                    </span>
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
                {/* Period Selection - Added from JournalCreate */}
                {(config.requirePeriod || config.key === 'journal') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Accounting Period <span className="text-red-500">*</span>
                    </label>
                    {periodsQuery.isLoading ? (
                      <div className="text-sm text-gray-500">Loading periods...</div>
                    ) : (
                      <Select
                        value={form.periodId}
                        onChange={(e) => updateField('periodId', e.target.value)}
                        options={[
                          { value: '', label: 'Select accounting period...' },
                          ...periodOptions
                        ]}
                      />
                    )}
                    {periods.length === 0 && !periodsQuery.isLoading && (
                      <p className="text-xs text-amber-600 mt-1">No open periods available. Please open a period first.</p>
                    )}
                  </div>
                )}

                {partnerRole && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                      {partnerRole} <span className="text-red-500">*</span>
                    </label>
                    {partnersQuery.isLoading ? (
                      <div className="text-sm text-gray-500">Loading {partnerRole}s...</div>
                    ) : (
                      <Select
                        value={form.partnerId}
                        onChange={(e) => changePartner(e.target.value)}
                        options={[
                          { value: '', label: `Select a ${partnerRole}...` },
                          ...partnerOptions
                        ]}
                      />
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reference
                  </label>
                  <Input
                    value={form.reference}
                    onChange={(e) => updateField('reference', e.target.value)}
                    placeholder="External reference (optional)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => updateField('date', e.target.value)}
                  />
                </div>

                {config.requireDueDate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Due Date {config.requireDueDate && <span className="text-red-500">*</span>}
                    </label>
                    <Input
                      type="date"
                      value={form.dueDate}
                      onChange={(e) => updateField('dueDate', e.target.value)}
                    />
                    <p className="text-xs text-gray-500 mt-1">Must be on or after date</p>
                  </div>
                )}

                {config.key === 'advances' && form.advanceType === 'staff' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Employee <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={form.employeeId}
                      onChange={(e) => updateField('employeeId', e.target.value)}
                      options={[{ value: '', label: 'Select employee...' }, ...employeeOptions]}
                    />
                  </div>
                )}

                {config.requireCashAccount && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cash / Bank Account <span className="text-red-500">*</span>
                    </label>
                    <AccountSelect
                      value={form.cashAccountId}
                      onChange={(e) => updateField('cashAccountId', e.target.value)}
                      allowEmpty
                      emptyLabel="Select cash/bank account..."
                    />
                  </div>
                )}

                {config.requirePrimaryAccount && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Primary Account <span className="text-red-500">*</span>
                    </label>
                    <AccountSelect
                      value={form.primaryAccountId}
                      onChange={(e) => updateField('primaryAccountId', e.target.value)}
                      allowEmpty
                      emptyLabel="Select primary account..."
                    />
                  </div>
                )}

                {config.requireSourceDocument && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Source Document
                    </label>
                    <Select
                      value={form.sourceDocumentId}
                      onChange={(e) => changeSourceDocument(e.target.value)}
                      options={[{ value: '', label: 'Select source document...' }, ...sourceDocumentOptions]}
                    />
                  </div>
                )}

                <div>
                  <CurrencySelect
                    label="Currency"
                    value={form.currencyCode}
                    onChange={(e) => updateField('currencyCode', e.target.value)}
                    allowEmpty
                  />
                </div>

                {(config.extraFields || []).map((field) => (
                  field.type === 'select' ? (
                    <div key={field.key}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {field.label}
                      </label>
                      <Select
                        value={form[field.key]}
                        onChange={(e) => updateExtraField(field.key, e.target.value)}
                        options={field.options || []}
                      />
                    </div>
                  ) : null
                ))}

                {config.requireAmountTotal && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Amount Total <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.amountTotal}
                      onChange={(e) => updateField('amountTotal', e.target.value)}
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Memo
                  </label>
                  <Textarea
                    rows={3}
                    value={form.memo}
                    onChange={(e) => updateField('memo', e.target.value)}
                    placeholder="Optional memo or note"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            {config.lineMode !== 'none' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-semibold text-gray-900">Line Items</h3>
                  <Button leftIcon={Plus}
                    variant="outline"
                    size="sm"
                    onClick={addLine}
                    className="border-green-600 text-green-700 hover:bg-green-50"
                  >
                    Add Line
                  </Button>
                </div>

                <div className="space-y-4">
                  {(form.lines || []).map((line, index) => (
                    <div key={index} className=" rounded-lg border border-gray-200 p-4">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-semibold text-gray-700">Item #{index + 1}</span>
                        {(form.lines || []).length > 1 && (
                          <button
                            onClick={() => removeLine(index)}
                            className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid gap-4 md:grid-cols-4">
                        <div className="md:col-span-4">
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Description <span className="text-red-500">*</span>
                          </label>
                          <Input
                            value={line.description}
                            onChange={(e) => updateLine(index, 'description', e.target.value)}
                            placeholder="Item description"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Quantity <span className="text-red-500">*</span>
                          </label>
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            value={line.quantity}
                            onChange={(e) => updateLine(index, 'quantity', parseFloat(e.target.value) || 1)}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Unit Price <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                              {form.currencyCode || getBaseCurrency()}
                            </span>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.unitPrice}
                              onChange={(e) => updateLine(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                              className="pl-12"
                            />
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-gray-700 mb-1.5">
                            Account <span className="text-red-500">*</span>
                          </label>
                          <AccountSelect
                            value={line.accountId}
                            onChange={(e) => updateLine(index, 'accountId', e.target.value)}
                            allowEmpty
                            filters={config.lineMode === 'expense' ? { accountTypeCodes: ['EXPENSE'] } : undefined}
                          />
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-300 flex justify-between items-center">
                        <span className="text-xs text-gray-600">Line Total</span>
                        <span className="text-sm font-bold text-gray-900">
                          {toCurrency(line.quantity * line.unitPrice, form.currencyCode || getBaseCurrency())}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-gray-900">Total</span>
                    <span className="text-lg font-bold text-gray-900">
                      {toCurrency(linesTotal, form.currencyCode || getBaseCurrency())}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}