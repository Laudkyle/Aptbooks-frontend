import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FilePlus2, FileText, RefreshCw, Save, Users } from 'lucide-react';

import { useApi } from '../../../../shared/hooks/useApi.js';
import { usePermissions } from '../../../../shared/hooks/usePermissions.js';
import { PERMISSIONS } from '../../../../app/constants/permissions.js';
import { makeIntegrationsApi } from '../api/integrations.api.js';
import { PageHeader } from '../../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../../shared/components/layout/ContentCard.jsx';
import { DataTable } from '../../../../shared/components/data/DataTable.jsx';
import { PartnerSelect } from '../../../../shared/components/forms/PartnerSelect.jsx';
import { Badge } from '../../../../shared/components/ui/Badge.jsx';
import { Button } from '../../../../shared/components/ui/Button.jsx';
import { Input } from '../../../../shared/components/ui/Input.jsx';
import { Modal } from '../../../../shared/components/ui/Modal.jsx';
import { Select } from '../../../../shared/components/ui/Select.jsx';
import { Tabs } from '../../../../shared/components/ui/Tabs.jsx';
import { useToast } from '../../../../shared/components/ui/Toast.jsx';
import { downloadBlob } from '../../../../shared/utils/fileDownload.js';
import { formatAmount } from '../../../../shared/utils/formatMoney.js';
import { formatDateTimeOrDash } from '../../../../shared/utils/formatDate.js';
import { statusLabel } from '../../../../shared/utils/labels.js';

const FIELDS = [
  ['legalName', 'legal_name', 'Legal name'],
  ['tin', 'tin', 'Tax identification number (TIN)'],
  ['classification', 'classification', 'Business type'],
  ['addressLine1', 'address_line1', 'Address line 1'],
  ['addressLine2', 'address_line2', 'Address line 2'],
  ['city', 'city', 'City'],
  ['stateProvince', 'state_province', 'Region'],
  ['postalCode', 'postal_code', 'Postal code'],
  ['countryCode', 'country_code', 'Country code']
];
const YES_NO = [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }];
const RUNS_KEY = ['integrations', 'tax-forms', 'runs'];

function ProfileForm({ api, vendorId, profile, canManage }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(FIELDS.map(([key, column]) => [key, profile?.[column] ?? ''])),
    isReportable: Boolean(profile?.is_reportable)
  }));
  const save = useMutation({
    mutationFn: () => api.saveVendorTaxProfile(vendorId, { ...values, metadata: profile?.metadata ?? {} }),
    onSuccess: () => { toast.success('Vendor tax details saved'); qc.invalidateQueries({ queryKey: ['integrations', 'tax-forms', 'profile', vendorId] }); },
    onError: (error) => toast.error(error?.message ?? 'The details could not be saved')
  });
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Select label="Include in the yearly forms" value={String(values.isReportable)} disabled={!canManage} onChange={(e) => set('isReportable', e.target.value === 'true')} options={YES_NO} />
        {FIELDS.map(([key, , label]) => <Input key={key} label={label} value={values[key]} disabled={!canManage} onChange={(e) => set(key, e.target.value)} />)}
      </div>
      {canManage ? <div className="flex justify-end"><Button leftIcon={Save} loading={save.isPending} onClick={() => save.mutate()}>Save details</Button></div> : null}
    </div>
  );
}

export default function VendorTaxForms() {
  const { http } = useApi();
  const api = useMemo(() => makeIntegrationsApi(http), [http]);
  const canManage = usePermissions().hasAny([PERMISSIONS.taxFormsManage]);
  const qc = useQueryClient();
  const toast = useToast();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [viewing, setViewing] = useState(null);
  const [vendorId, setVendorId] = useState('');

  const runsQ = useQuery({ queryKey: RUNS_KEY, queryFn: api.taxFormRuns });
  const formsQ = useQuery({ queryKey: [...RUNS_KEY, viewing?.id], queryFn: () => api.taxForms(viewing.id), enabled: Boolean(viewing) });
  const profileQ = useQuery({ queryKey: ['integrations', 'tax-forms', 'profile', vendorId], queryFn: () => api.vendorTaxProfile(vendorId), enabled: Boolean(vendorId) });
  const onError = (error) => toast.error(error?.message ?? 'That did not work');
  const refresh = () => qc.invalidateQueries({ queryKey: RUNS_KEY });

  const create = useMutation({
    mutationFn: async () => {
      const run = await api.createTaxFormRun({ taxYear: Number(year), formType: 'vendor_payments' });
      return api.generateTaxFormRun(run.id);
    },
    onSuccess: () => { toast.success('Forms prepared'); refresh(); },
    onError
  });
  const generate = useMutation({ mutationFn: api.generateTaxFormRun, onSuccess: () => { toast.success('Forms prepared again'); refresh(); }, onError });
  const exportCsv = useMutation({
    mutationFn: async (run) => downloadBlob((await api.exportTaxForms(run.id)).data, `vendor-tax-forms-${run.tax_year}.csv`),
    onError
  });

  const runColumns = [
    { header: 'Year', render: (run) => <span className="font-medium">{run.tax_year}</span> },
    { header: 'Vendors', render: (run) => run.form_count },
    { header: 'Status', render: (run) => <Badge tone={run.status === 'generated' ? 'success' : 'muted'}>{statusLabel(run.status)}</Badge> },
    { header: 'Prepared', render: (run) => formatDateTimeOrDash(run.generated_at) },
    {
      header: 'Actions',
      render: (run) => (
        <div className="flex gap-2">
          <Button iconOnly size="sm" variant="outline" leftIcon={Eye} onClick={() => setViewing(run)}>View forms</Button>
          {canManage ? <Button iconOnly size="sm" variant="outline" leftIcon={RefreshCw} disabled={run.status === 'finalized'} onClick={() => generate.mutate(run.id)}>Prepare again</Button> : null}
          <Button iconOnly size="sm" variant="outline" leftIcon={Download} disabled={!run.form_count} onClick={() => exportCsv.mutate(run)}>Download CSV</Button>
        </div>
      )
    }
  ];
  const formColumns = [
    { header: 'Vendor', render: (form) => [form.vendor_code, form.vendor_name].filter(Boolean).join(' ') || '—' },
    { header: 'Total paid', render: (form) => formatAmount(form.totals?.paid_total ?? 0) }
  ];
  const yearNumber = Number(year);
  const yearValid = Number.isInteger(yearNumber) && yearNumber >= 1900 && yearNumber <= 2100;

  return (
    <div className="space-y-4">
      <PageHeader title="Vendor Tax Forms" subtitle="Yearly totals paid to each vendor you report to the tax authority." icon={FileText} />
      <Tabs
        tabs={[
          {
            key: 'forms',
            label: 'Yearly forms',
            icon: FileText,
            content: (
              <ContentCard>
                {canManage ? (
                  <div className="mb-4 flex items-end gap-3">
                    <div className="w-40"><Input label="Tax year" type="number" value={year} onChange={(e) => setYear(e.target.value)} /></div>
                    <Button leftIcon={FilePlus2} loading={create.isPending} disabled={!yearValid} onClick={() => create.mutate()}>Prepare forms</Button>
                  </div>
                ) : null}
                {runsQ.isError ? <div className="text-sm text-red-700">{runsQ.error?.message}</div> : (
                  <DataTable columns={runColumns} rows={runsQ.data ?? []} isLoading={runsQ.isLoading} empty={{ title: 'No forms prepared', description: 'First mark the vendors to include on the Vendor details tab.' }} />
                )}
              </ContentCard>
            )
          },
          {
            key: 'vendors',
            label: 'Vendor details',
            icon: Users,
            content: (
              <ContentCard>
                <PartnerSelect label="Vendor" type="vendor" value={vendorId} onChange={(e) => setVendorId(e.target.value)} emptyLabel="Select vendor" />
                {profileQ.isError ? <div className="mt-4 text-sm text-red-700">{profileQ.error?.message}</div> : null}
                {vendorId && profileQ.isSuccess ? <ProfileForm key={vendorId} api={api} vendorId={vendorId} profile={profileQ.data} canManage={canManage} /> : null}
              </ContentCard>
            )
          }
        ]}
      />
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={`Vendor tax forms ${viewing?.tax_year ?? ''}`}>
        <DataTable columns={formColumns} rows={formsQ.data ?? []} isLoading={formsQ.isLoading} empty={{ title: 'No vendors', description: 'No vendor is marked for the yearly forms.' }} />
      </Modal>
    </div>
  );
}
