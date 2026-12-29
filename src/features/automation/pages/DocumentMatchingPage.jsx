import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw, Play } from 'lucide-react';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAutomationApi } from '../api/automation.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { FilterBar } from '../../../shared/components/data/FilterBar.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

const TYPE_LABELS = { 'invoice:customer_receipt': 'Invoice and receipt', 'bill:vendor_payment': 'Bill and vendor payment' };

function rowsOf(d){ return Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []; }

export default function DocumentMatchingPage() {
  const { http } = useApi();
  const api = useMemo(() => makeAutomationApi(http), [http]);
  const toast = useToast();
  const [params, setParams] = useState({ documentType:'', minScore:'0.80' });
  const matchesQ = useQuery({ queryKey:['automation.documentMatching.matches', params], queryFn:()=>api.listDocumentMatches(params) });
  const run = useMutation({ mutationFn:(payload)=>api.runDocumentMatching(payload), onSuccess:(res)=>{ const d = res?.data ?? {}; const created = d.createdProfiles?.length ? ` (created ${d.createdProfiles.length} default profile(s))` : ''; toast.success(`Matching ran on ${d.processed ?? 0} profile(s)${created}`); matchesQ.refetch(); }, onError:(e)=>toast.error(e?.message) });
  const rows = rowsOf(matchesQ.data);

  const columns = [
    { header: 'Type', render: (m) => TYPE_LABELS[`${m.source_entity_type}:${m.target_entity_type}`] ?? `${codeLabel(m.source_entity_type)} and ${codeLabel(m.target_entity_type)}` },
    { header: 'Source', render: (m) => <span className="font-medium text-slate-900">{m.source_code ?? '—'}</span> },
    { header: 'Target', render: (m) => m.target_code ?? '—' },
    { header: 'Score', render: (m) => (m.confidence_score != null ? Number(m.confidence_score).toFixed(2) : '—') },
    { header: 'Status', render: () => <Badge tone="warning">Suggested</Badge> }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Document Matching" subtitle="Review document-to-settlement suggestions and trigger matching cycles when fresh data arrives." actions={<Button leftIcon={Play} loading={run.isPending} onClick={()=>run.mutate(params.documentType ? { documentType: params.documentType } : {})}>Run matching</Button>} />
      <ContentCard>
        <FilterBar left={<div className="grid gap-3 md:grid-cols-3"><Select label="Document type" value={params.documentType} onChange={(e)=>setParams((s)=>({...s, documentType:e.target.value}))} options={[{value:'',label:'All document types'},{value:'invoice_receipt',label:'Invoices and receipts'},{value:'bill_payment',label:'Bills and vendor payments'}]} /><Input label="Minimum score" type="number" step="0.01" value={params.minScore} onChange={(e)=>setParams((s)=>({...s, minScore:e.target.value}))} /><div className="flex items-end"><Button variant="outline" leftIcon={RefreshCw} onClick={()=>matchesQ.refetch()}>Refresh results</Button></div></div>} right={<div className="text-xs text-slate-500">{rows.length} suggestions</div>} />
      </ContentCard>
      <ContentCard>
        <DataTable columns={columns} rows={rows} isLoading={matchesQ.isLoading} empty={{ title: 'No matching suggestions', description: 'Run a match cycle or lower your minimum score threshold.' }} />
      </ContentCard>
    </div>
  );
}
