import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Plus, Tags, X } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAutomationApi } from '../api/automation.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { Textarea } from '../../../shared/components/ui/Textarea.jsx';
import { Modal } from '../../../shared/components/ui/Modal.jsx';
import { DataTable } from '../../../shared/components/data/DataTable.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

function rowsOf(d){ return Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []; }

const TARGET_OPTIONS = [
  { value: 'transaction', label: 'Any transaction' },
  { value: 'expense', label: 'Expense' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'bank_statement_line', label: 'Bank statement line' }
];
const EMPTY_RULE = { name:'', targetKind:'transaction', keywordPattern:'', excludePattern:'', outputValue:'', priority:'100' };

// The backend stores the rule's result in output_json; this page writes and reads it as { classification }.
function outputLabel(output) {
  if (!output) return '—';
  if (typeof output === 'string') return output;
  return output.classification ?? JSON.stringify(output);
}

function toPayload(rule) {
  return {
    name: rule.name,
    targetKind: rule.targetKind,
    keywordPattern: rule.keywordPattern,
    excludePattern: rule.excludePattern || undefined,
    output: { classification: rule.outputValue },
    priority: Number(rule.priority || 100)
  };
}

function renderPreview(res) {
  const data = res?.data;
  if (!data) return 'Run a sample classification to inspect the result.';
  if (!data.matchedRule) return 'No rule matched this text.';
  const score = Number(data.confidenceScore ?? 0).toFixed(2);
  return `${outputLabel(data.classification)} · rule "${data.matchedRule.name}" · score ${score}`;
}

export default function AIClassificationPage() {
  const { http } = useApi();
  const api = useMemo(() => makeAutomationApi(http), [http]);
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [rule, setRule] = useState(EMPTY_RULE);
  const [sampleText, setSampleText] = useState('');
  const [sampleKind, setSampleKind] = useState('transaction');
  const rulesQ = useQuery({ queryKey:['automation.aiClassification.rules'], queryFn:()=>api.listClassificationRules() });
  const classify = useMutation({ mutationFn:(payload)=>api.classifyPreview(payload), onError:(e)=>toast.error(e?.response?.data?.error || e.message) });
  const create = useMutation({ mutationFn:(payload)=>api.createClassificationRule(payload), onSuccess:()=>{ toast.success('Classification rule created'); setOpen(false); setRule(EMPTY_RULE); qc.invalidateQueries({ queryKey:['automation.aiClassification.rules'] }); }, onError:(e)=>toast.error(e?.response?.data?.error || e.message) });
  const rules = rowsOf(rulesQ.data);

  const columns = [
    { header: 'Name', render: (r) => <span className="font-medium text-slate-900">{r.name ?? '—'}</span> },
    { header: 'Applies to', render: (r) => TARGET_OPTIONS.find((o) => o.value === r.target_kind)?.label ?? r.target_kind ?? '—' },
    { header: 'Keywords', render: (r) => r.keyword_pattern ?? '—' },
    { header: 'Output', render: (r) => outputLabel(r.output_json) },
    { header: 'Priority', render: (r) => r.priority ?? 100 }
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Rules Classification" subtitle="Deterministic classification rules for transaction coding, suggestion generation, and workflow assistance." icon={Bot} actions={<Button leftIcon={Plus} onClick={()=>setOpen(true)}>New rule</Button>} />
      <div className="grid gap-4 xl:grid-cols-5">
        <ContentCard className="xl:col-span-3" title="Classification rules">
          <DataTable columns={columns} rows={rules} isLoading={rulesQ.isLoading} empty={{ title: 'No classification rules', description: 'Create a rule to classify expense, invoice, or statement text automatically.' }} />
        </ContentCard>
        <ContentCard className="xl:col-span-2" title="Preview classification" actions={<Button leftIcon={Tags} disabled={!sampleText.trim()} onClick={()=>classify.mutate({ text: sampleText, sourceKind: sampleKind })}>Classify</Button>}>
          <Select label="Text type" value={sampleKind} onChange={(e)=>setSampleKind(e.target.value)} options={TARGET_OPTIONS} />
          <Textarea label="Sample text" value={sampleText} onChange={(e)=>setSampleText(e.target.value)} placeholder="Paste a narration, memo, or invoice description" />
          <div className="mt-4 rounded-2xl border border-border-subtle bg-slate-50 p-4">
            <div className="text-sm font-medium text-slate-700">Result</div>
            <div className="mt-2 text-sm text-slate-600">{renderPreview(classify.data)}</div>
          </div>
        </ContentCard>
      </div>
      <Modal open={open} title="Create classification rule" onClose={()=>setOpen(false)} footer={<div className="flex justify-end gap-2"><Button leftIcon={X} variant="ghost" onClick={()=>setOpen(false)}>Cancel</Button><Button leftIcon={Plus} loading={create.isPending} disabled={!rule.name || !rule.keywordPattern || !rule.outputValue} onClick={()=>create.mutate(toPayload(rule))}>Create rule</Button></div>}>
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Name" value={rule.name} onChange={(e)=>setRule((s)=>({...s, name:e.target.value}))} />
          <Select label="Applies to" value={rule.targetKind} onChange={(e)=>setRule((s)=>({...s, targetKind:e.target.value}))} options={TARGET_OPTIONS} />
          <Input label="Classification (output)" value={rule.outputValue} onChange={(e)=>setRule((s)=>({...s, outputValue:e.target.value}))} placeholder="e.g. Fuel expense" />
          <Input label="Priority (lower wins ties)" type="number" value={rule.priority} onChange={(e)=>setRule((s)=>({...s, priority:e.target.value}))} />
          <Input className="md:col-span-2" label="Keywords (each word found raises the score)" value={rule.keywordPattern} onChange={(e)=>setRule((s)=>({...s, keywordPattern:e.target.value}))} placeholder="e.g. shell fuel" />
          <Input className="md:col-span-2" label="Exclude if any of these words appear (optional)" value={rule.excludePattern} onChange={(e)=>setRule((s)=>({...s, excludePattern:e.target.value}))} />
        </div>
      </Modal>
    </div>
  );
}
