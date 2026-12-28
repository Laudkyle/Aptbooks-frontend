import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, FilePlus2, Plus, ReceiptText, RefreshCw, Trash2 } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeBillsApi } from '../api/bills.api.js';
import { makePartnersApi } from '../../../features/business/api/partners.api.js';
import { makeCoaApi } from '../../accounting/chartOfAccounts/api/coa.api.js';
import { makeTaxApi } from '../../accounting/tax/api/tax.api.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { AccountSelect } from '../../../shared/components/forms/AccountSelect.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { JsonPanel } from '../../../shared/components/data/JsonPanel.jsx';
import { applyTaxProfileToDocument, buildTransactionTaxPayload, computeDocumentSummary, normalizeRows } from '../../../shared/tax/frontendTax.js';
import { hydrateBillDraft } from '../utils/draftHydration.js';
import { billFromOperational } from '../utils/sourcePrefill.js';
import { useSourcePrefill } from '../hooks/useSourcePrefill.js';
import { SourcePrefillBanner } from '../components/SourcePrefillBanner.jsx';
import { usePaymentTermsDueDate } from '../../../shared/hooks/usePaymentTermsDueDate.js';
import { getBaseCurrency } from '../../../shared/utils/baseCurrency.js';
import { cellText } from '../../../shared/utils/formatDate.js';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function emptyLine() {
  return {
    description: '',
    quantity: 1,
    unitPrice: 0,
    expenseAccountId: '',
    taxCodeId: '',
    taxRate: 0,
    withholdingApplicable: false,
    withholdingTaxCodeId: '',
    withholdingRate: 0,
    recoverablePercent: 100,
    exemptionReasonCode: ''
  };
}

export default function BillCreate() {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const isEditing = !!editId;
  const { http } = useApi();
  const billsApi = useMemo(() => makeBillsApi(http), [http]);
  const partnersApi = useMemo(() => makePartnersApi(http), [http]);
  const coaApi = useMemo(() => makeCoaApi(http), [http]);
  const taxApi = useMemo(() => makeTaxApi(http), [http]);
  const toast = useToast();

  const [payload, setPayload] = useState({
    vendorId: '',
    billDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    memo: '',
    taxDate: new Date().toISOString().slice(0, 10),
    pricingMode: 'exclusive',
    supplyType: 'services',
    placeOfSupplyCountryCode: '',
    supplierReference: '',
    jurisdictionId: '',
    lines: [emptyLine()]
  });
  const [taxPreview, setTaxPreview] = useState(null);

  const prefill = useSourcePrefill({
    accepts: ['purchaseOrder', 'goodsReceipt'],
    enabled: !isEditing,
    onApply: ({ type, detail, partnerId, today }) => setPayload((current) => ({
      ...current,
      ...(detail ? billFromOperational(type, detail, today) : { vendorId: partnerId })
    }))
  });
  const currencyNote = prefill.source?.currency && prefill.source.currency !== getBaseCurrency()
    ? `The ${prefill.source.label} is in ${prefill.source.currency}, but bills are recorded in ${getBaseCurrency()}. Convert the prices before saving.`
    : '';
  const receiptNote = prefill.type === 'purchaseOrder'
    ? 'If a goods receipt was already posted for this order, open that receipt and create the bill there, so the cost is not recorded twice.'
    : '';

  const editQuery = useQuery({
    queryKey: ['bill-draft-edit', editId],
    queryFn: () => billsApi.get(editId),
    enabled: isEditing
  });

  const partnersQuery = useQuery({ queryKey: ['partners', 'vendors', 'tax'], queryFn: () => partnersApi.list({ type: 'vendor' }) });
  const coaQuery = useQuery({ queryKey: ['coa', 'bill-tax'], queryFn: () => coaApi.list() });
  const selectedVendorTaxProfileQuery = useQuery({
    queryKey: ['partners', payload.vendorId, 'taxProfile'],
    queryFn: () => partnersApi.getTaxProfile(payload.vendorId),
    enabled: !!payload.vendorId
  });
  const taxCodesQuery = useQuery({ queryKey: ['tax-codes', 'bill-create'], queryFn: () => taxApi.listCodes({ status: 'active' }) });
  const jurisdictionsQuery = useQuery({ queryKey: ['tax-jurisdictions', 'bill-create'], queryFn: () => taxApi.listJurisdictions() });

  const vendors = normalizeRows(partnersQuery.data).filter((p) => String(p.type ?? '').toLowerCase() === 'vendor');
  const accounts = normalizeRows(coaQuery.data);
  const taxCodes = normalizeRows(taxCodesQuery.data);
  const primaryTaxCodes = taxCodes.filter((code) => String(code.tax_type ?? code.taxType ?? '').toUpperCase() !== 'WITHHOLDING');
  const withholdingTaxCodes = taxCodes.filter((code) => String(code.tax_type ?? code.taxType ?? '').toUpperCase() === 'WITHHOLDING');
  const jurisdictions = normalizeRows(jurisdictionsQuery.data);
  const expenseAccounts = accounts.filter((acc) =>
    String(acc.account_type_code ?? acc.accountType ?? acc.category ?? '').toLowerCase().includes('expense')
  );

  const summary = useMemo(() => computeDocumentSummary({ lines: payload.lines, taxCodes, pricingMode: payload.pricingMode }), [payload.lines, payload.pricingMode, taxCodes]);
  const showDocumentReferenceField = !!payload.vendorId;
  const selectedVendor = vendors.find((p) => p.id === payload.vendorId);
  const lastAppliedVendorTaxProfileRef = useRef('');
  const setDueDate = useCallback((dueDate) => setPayload((current) => ({ ...current, dueDate })), []);
  usePaymentTermsDueDate({ partner: selectedVendor, date: payload.billDate, dueDate: payload.dueDate, enabled: !isEditing, onDueDate: setDueDate });
  const apiPayload = useMemo(
    () => buildTransactionTaxPayload(payload, { partnerKey: 'vendorId', dateKey: 'billDate', referenceKey: null, accountField: 'expenseAccountId', taxCodes }),
    [payload, taxCodes]
  );


  useEffect(() => {
    if (!isEditing || !editQuery.data) return;
    const detail = editQuery.data?.data ?? editQuery.data;
    const header = detail?.bill ?? {};
    if (!['draft', 'rejected'].includes(String(header.status ?? '').toLowerCase())) {
      toast.error('Only draft or rejected bills can be edited');
      navigate(ROUTES.billDetail(editId), { replace: true });
      return;
    }
    const hydrated = hydrateBillDraft(detail);
    setPayload(hydrated);
    lastAppliedVendorTaxProfileRef.current = hydrated.vendorId;
  }, [isEditing, editId, editQuery.data]);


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

  const create = useMutation({
    mutationFn: () => isEditing
      ? billsApi.update(editId, apiPayload, { idempotencyKey: generateUUID() })
      : billsApi.create(apiPayload, { idempotencyKey: generateUUID() }),
    onSuccess: (res) => {
      toast.success(isEditing ? 'Bill draft updated successfully' : 'Bill created successfully');
      const id = editId ?? res?.id ?? res?.data?.id;
      navigate(id ? ROUTES.billDetail(id) : ROUTES.bills);
    },
    onError: (e) => toast.error(e?.response?.data?.message ?? e?.message ?? 'Failed to create bill')
  });

  const previewTaxes = useMutation({
    mutationFn: () => billsApi.determineTaxes(apiPayload, { idempotencyKey: generateUUID() }),
    onSuccess: (res) => {
      setTaxPreview(res);
      toast.success('Tax determination refreshed');
    },
    onError: (e) => {
      setTaxPreview({ fallbackSummary: summary, error: e?.response?.data ?? e?.message });
      toast.error('Preview endpoint unavailable. Local calculation shown instead.');
    }
  });

  const setField = (key, value) => {
    if (key === 'vendorId') lastAppliedVendorTaxProfileRef.current = '';
    setPayload((s) => ({ ...s, [key]: value }));
  };
  const updateLine = (index, key, value) => {
    setPayload((s) => {
      const lines = [...s.lines];
      lines[index] = { ...lines[index], [key]: value };

      if (key === 'taxCodeId') {
        const code = primaryTaxCodes.find((item) => item.id === value);
        lines[index].taxRate = Number(code?.rate ?? code?.tax_rate ?? 0);
      }

      if (key === 'withholdingApplicable' && !value) {
        lines[index].withholdingTaxCodeId = '';
        lines[index].withholdingRate = 0;
      }

      if (key === 'withholdingTaxCodeId') {
        const code = withholdingTaxCodes.find((item) => item.id === value);
        lines[index].withholdingApplicable = !!value;
        lines[index].withholdingRate = Number(code?.rate ?? code?.tax_rate ?? 0);
      }

      return { ...s, lines };
    });
  };
  const addLine = () => setPayload((s) => ({ ...s, lines: [...s.lines, emptyLine()] }));
  const removeLine = (index) => setPayload((s) => ({ ...s, lines: s.lines.filter((_, i) => i !== index) }));

  const handleSubmit = () => {
    if (!payload.vendorId) return toast.error('Select a vendor');
    if (!payload.billDate || !payload.dueDate) return toast.error('Bill date and due date are required');
    if (payload.lines.some((line) => !line.description || !line.expenseAccountId)) return toast.error('Complete all bill lines');
    if (payload.lines.some((line) => line.withholdingApplicable && !line.withholdingTaxCodeId)) {
      return toast.error('Select a withholding tax code for each line where withholding applies');
    }
    create.mutate();
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader title={isEditing ? "Edit draft bill" : "New Bill"} subtitle="Capture AP documents with recoverability, withholding overlays, jurisdiction-aware tax treatment, and filing metadata." icon={FilePlus2} />
      <SourcePrefillBanner prefill={prefill} note={[currencyNote, receiptNote].filter(Boolean).join(' ')} />
      <div className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
        <div className="space-y-6">
          <ContentCard title="Commercial details" actions={<Button variant="outline" leftIcon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>}>
            <div className="grid gap-4 md:grid-cols-2">
              <Select label="Vendor" value={payload.vendorId} onChange={(e) => setField('vendorId', e.target.value)} options={[{ value: '', label: 'Select vendor' }, ...vendors.map((p) => ({ value: p.id, label: p.name || p.businessName || p.id }))]} />
              <Select label="Jurisdiction" value={payload.jurisdictionId} onChange={(e) => setField('jurisdictionId', e.target.value)} options={[{ value: '', label: 'Auto determine' }, ...jurisdictions.map((j) => ({ value: j.id, label: `${j.code} — ${j.name}` }))]} />
              <Input label="Bill date" type="date" value={payload.billDate} onChange={(e) => setField('billDate', e.target.value)} />
              <Input label="Due date" type="date" value={payload.dueDate} onChange={(e) => setField('dueDate', e.target.value)} />
              <Input label="Tax point date" type="date" value={payload.taxDate} onChange={(e) => setField('taxDate', e.target.value)} />
              <Input label="Place of supply country" value={payload.placeOfSupplyCountryCode} onChange={(e) => setField('placeOfSupplyCountryCode', e.target.value.toUpperCase())} placeholder="e.g. GH" />
              <Select label="Pricing mode" value={payload.pricingMode} onChange={(e) => setField('pricingMode', e.target.value)} options={[{ value: 'exclusive', label: 'Tax exclusive' }, { value: 'inclusive', label: 'Tax inclusive' }]} />
              <Select label="Supply type" value={payload.supplyType} onChange={(e) => setField('supplyType', e.target.value)} options={[{ value: 'services', label: 'Services' }, { value: 'goods', label: 'Goods' }, { value: 'mixed', label: 'Mixed supply' }, { value: 'import', label: 'Import' }]} />
              {showDocumentReferenceField ? <Input label="Supplier reference" value={payload.supplierReference} onChange={(e) => setField('supplierReference', e.target.value)} placeholder="Supplier invoice number / IRN" /> : null}
              <div className="md:col-span-2">
                <Textarea label="Memo" rows={3} value={payload.memo} onChange={(e) => setField('memo', e.target.value)} placeholder="Memo, document reference, or import note" />
              </div>
            </div>
          </ContentCard>

          <ContentCard title="Bill lines" actions={<Button leftIcon={Plus} onClick={addLine}>Add line</Button>}>
            <div className="space-y-4">
              {payload.lines.map((line, index) => {
                const calc = summary.lines[index]?._calc;
                return (
                  <div key={index} className="rounded-2xl border border-border-subtle bg-surface-2 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-text-strong">Line {index + 1}</div>
                      {payload.lines.length > 1 ? <Button variant="outline" size="sm" leftIcon={Trash2} onClick={() => removeLine(index)}>Remove</Button> : null}
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      <Input label="Description" value={line.description} onChange={(e) => updateLine(index, 'description', e.target.value)} />
                      <AccountSelect label="Expense account" value={line.expenseAccountId} onChange={(e) => updateLine(index, 'expenseAccountId', e.target.value)} filters={prefill.type ? undefined : { accountTypeCodes: ['EXPENSE'] }} allowEmpty />
                      <Select label="Tax code" value={line.taxCodeId} onChange={(e) => updateLine(index, 'taxCodeId', e.target.value)} options={[{ value: '', label: 'No tax code' }, ...primaryTaxCodes.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))]} />
                      <Input label="Quantity" type="number" value={line.quantity} onChange={(e) => updateLine(index, 'quantity', Number(e.target.value))} />
                      <Input label="Unit price" type="number" value={line.unitPrice} onChange={(e) => updateLine(index, 'unitPrice', Number(e.target.value))} />
                      <Input label="Tax rate (%)" type="number" value={line.taxRate} onChange={(e) => updateLine(index, 'taxRate', Number(e.target.value))} />
                      <label className="flex items-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-sm">
                        <input type="checkbox" checked={!!line.withholdingApplicable} onChange={(e) => updateLine(index, 'withholdingApplicable', e.target.checked)} />
                        Withholding applies
                      </label>
                      {line.withholdingApplicable ? <Select label="Withholding tax code" value={line.withholdingTaxCodeId || ''} onChange={(e) => updateLine(index, 'withholdingTaxCodeId', e.target.value)} options={[{ value: '', label: 'No withholding tax code' }, ...withholdingTaxCodes.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }))]} /> : null}
                      {line.withholdingApplicable ? <Input label="Withholding rate override (%)" type="number" value={line.withholdingRate} onChange={(e) => updateLine(index, 'withholdingRate', Number(e.target.value))} /> : null}
                      <Input label="Recoverable tax (%)" type="number" value={line.recoverablePercent} onChange={(e) => updateLine(index, 'recoverablePercent', Number(e.target.value))} />
                      {!line.taxCodeId ? <Input label="Exemption reason" value={line.exemptionReasonCode} onChange={(e) => updateLine(index, 'exemptionReasonCode', e.target.value)} placeholder="optional" /> : null}
                    </div>
                    <div className="grid gap-3 md:grid-cols-5 text-xs">
                      <div className="rounded-xl bg-white p-3 border border-border-subtle"><div className="text-text-muted">Taxable base</div><div className="mt-1 font-semibold text-text-strong">{calc ? calc.taxableBase.toFixed(2) : '0.00'}</div></div>
                      <div className="rounded-xl bg-white p-3 border border-border-subtle"><div className="text-text-muted">Input tax</div><div className="mt-1 font-semibold text-text-strong">{calc ? calc.taxAmount.toFixed(2) : '0.00'}</div></div>
                      <div className="rounded-xl bg-white p-3 border border-border-subtle"><div className="text-text-muted">Withholding</div><div className="mt-1 font-semibold text-text-strong">{calc ? calc.withholdingAmount.toFixed(2) : '0.00'}</div></div>
                      <div className="rounded-xl bg-white p-3 border border-border-subtle"><div className="text-text-muted">Non-deductible tax</div><div className="mt-1 font-semibold text-text-strong">{calc ? calc.nonRecoverableTaxAmount.toFixed(2) : '0.00'}</div></div>
                      <div className="rounded-xl bg-white p-3 border border-border-subtle"><div className="text-text-muted">Line total</div><div className="mt-1 font-semibold text-text-strong">{calc ? calc.total.toFixed(2) : '0.00'}</div></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ContentCard>
        </div>

        <div className="space-y-6">
          <ContentCard title="Tax and posting summary" actions={<Button variant="outline" leftIcon={RefreshCw} onClick={() => previewTaxes.mutate()} loading={previewTaxes.isPending}>Determine</Button>}>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-text-muted">Vendor</span><span className="font-medium text-text-strong">{selectedVendor?.name || 'Not selected'}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Subtotal</span><span className="font-medium text-text-strong">{summary.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Input tax</span><span className="font-medium text-text-strong">{summary.taxTotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Withholding</span><span className="font-medium text-text-strong">{summary.withholdingTotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Recoverable tax</span><span className="font-medium text-text-strong">{summary.recoverableTaxTotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Non-deductible tax</span><span className="font-medium text-text-strong">{summary.nonRecoverableTaxTotal.toFixed(2)}</span></div>
              <div className="flex justify-between border-t border-border-subtle pt-3"><span className="font-semibold text-text-strong">Gross bill</span><span className="font-semibold text-text-strong">{summary.grandTotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="font-semibold text-text-strong">Expected payable</span><span className="font-semibold text-text-strong">{summary.payableTotal.toFixed(2)}</span></div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button leftIcon={ReceiptText} onClick={handleSubmit} loading={create.isPending}>{isEditing ? "Save draft changes" : "Create bill"}</Button>
            </div>
          </ContentCard>

          <ContentCard title="Filing readiness">
            <div className="space-y-2 text-sm text-text-body">
              <p>Supplier reference: <span className="font-medium text-text-strong">{payload.supplierReference || 'Missing'}</span></p>
              <p>Tax point date: <span className="font-medium text-text-strong">{cellText(payload.taxDate) || 'Missing'}</span></p>
              <p>Jurisdiction: <span className="font-medium text-text-strong">{jurisdictions.find((j) => j.id === payload.jurisdictionId)?.name || 'Auto'}</span></p>
              <p>Pricing mode: <span className="font-medium text-text-strong">{payload.pricingMode}</span></p>
            </div>
          </ContentCard>

          <ContentCard title="Tax preview payload">
            <JsonPanel title="Preview response" value={taxPreview ?? { localFallback: summary }} />
          </ContentCard>
        </div>
      </div>
    </div>
  );
}
