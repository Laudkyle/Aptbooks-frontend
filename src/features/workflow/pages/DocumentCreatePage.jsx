import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, FilePlus2, Plus, Trash2, FileText } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeWorkflowDocumentsApi } from '../approvals/api/workflowDocuments.api.js';
import { makeDocumentTypesApi } from '../approvals/api/documentTypes.api.js'
import { ROUTES } from '../../../app/constants/routes.js';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/components/ui/Card.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { Select } from '../../../shared/components/ui/Select.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { generateUUID } from '../../../shared/utils/generateUUID.js';
import { RecordPicker } from '../components/RecordPicker.jsx';


export default function DocumentCreatePage() {
  const navigate = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeWorkflowDocumentsApi(http), [http]);
  const documentTypesApi = useMemo(() => makeDocumentTypesApi(http), [http]);
  const toast = useToast();

  const [payload, setPayload] = useState({
    title: '',
    document_type_id: '',
    entity_type: '',
    entity_id: '',
    entity_ref: ''
  });

  // Load document types
  const { data: typesData, isLoading: typesLoading } = useQuery({
    queryKey: ['documentTypes'],
    queryFn: () => documentTypesApi.list()
  });

  // Load entity types
  const { data: entityTypesData } = useQuery({
    queryKey: ['entityTypes'],
    queryFn: () => documentTypesApi.listEntityTypes()
  });

  const documentTypes = Array.isArray(typesData) ? typesData : typesData?.data ?? [];
  const entityTypes = Array.isArray(entityTypesData) ? entityTypesData : entityTypesData?.data?.supported ?? entityTypesData?.supported ?? [];

  const createMutation = useMutation({
    mutationFn: () => {
      const idempotencyKey = generateUUID();
      return api.createDocument(payload, { idempotencyKey });
    },
    onSuccess: (res) => {
      toast.success('Document created successfully');
      const id = res?.id ?? res?.data?.id;
      if (id) navigate(ROUTES.documentDetail(id));
    },
    onError: (e) => {
      toast.error(e?.message ?? 'Failed to create document');
    }
  });

  const updateField = (field, value) => {
    setPayload(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    // Validate required fields
    if (!payload.title?.trim()) {
      toast.error('Please enter a document title');
      return;
    }
    
    if (!payload.document_type_id) {
      toast.error('Please select a document type');
      return;
    }
    
    if (!payload.entity_type) {
      toast.error('Please choose what the document belongs to');
      return;
    }
    
    if (!payload.entity_id?.trim()) {
      toast.error('Please choose the record it belongs to');
      return;
    }
    
    createMutation.mutate();
  };

  return (
    <div className="min-h-screen ">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <FilePlus2 className="h-7 w-7 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">New Document</h1>
              </div>
              <p className="text-sm text-gray-600">
                Fill in the details below to create a new document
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
              <Button leftIcon={Plus} 
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {createMutation.isPending ? 'Creating...' : 'Create Document'}
              </Button>
            </div>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Document Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <Input label="Document Title" value={payload.title} onChange={(e) => updateField('title', e.target.value)} placeholder="Enter document title" required />
            <Select
              label="Document Type"
              value={payload.document_type_id}
              onChange={(e) => updateField('document_type_id', e.target.value)}
              options={[{ value: '', label: typesLoading ? 'Loading document types…' : 'Select document type' }, ...documentTypes.map((type) => ({ value: type.id, label: type.name }))]}
            />
            <Select
              label="Belongs to"
              value={payload.entity_type}
              onChange={(e) => setPayload((prev) => ({ ...prev, entity_type: e.target.value, entity_id: '', entity_ref: '' }))}
              options={[{ value: '', label: 'Select what it is about' }, ...entityTypes.map((type) => ({ value: type, label: codeLabel(type) }))]}
            />
            <RecordPicker type={payload.entity_type} value={payload.entity_id} onChange={(entityId, reference) => setPayload((prev) => ({ ...prev, entity_id: entityId, entity_ref: reference }))} />
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mt-6 bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <FileText className="h-5 w-5 text-blue-600 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-blue-900 mb-1">Next Steps</h3>
                <p className="text-sm text-blue-700">
                  After creating the document, you'll be able to upload versions and submit it for approval.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}