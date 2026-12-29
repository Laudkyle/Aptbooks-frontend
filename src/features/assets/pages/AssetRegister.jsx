import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, ArrowRight } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAssetsApi } from '../api/assets.api.js';
import { codeLabel } from '../../../shared/utils/labels.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';

export default function AssetRegister() {
  const nav = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeAssetsApi(http), [http]);

  const { data } = useQuery({
    queryKey: ['assets.fixedAssets'],
    queryFn: async () => api.listFixedAssets()
  });

  const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : data?.rows ?? [];

  return (
    <>
      <PageHeader
        title="Fixed Asset Register"
        subtitle="Create and manage fixed assets."
        actions={
          <Button leftIcon={Plus} onClick={() => nav(ROUTES.assetsRegisterNew)}>
            Register asset
          </Button>
        }
      />

      <ContentCard>
        <Table
          columns={[
            { header: 'Code', accessorKey: 'code' },
            { header: 'Name', accessorKey: 'name' },
            { header: 'Category', accessorKey: 'category_name' },
            { header: 'Location', accessorKey: 'location_name', cell: ({ row }) => [row.original.location_code, row.original.location_name].filter(Boolean).join(' — ') || '—' },
            { header: 'Department', accessorKey: 'department_name', cell: ({ row }) => [row.original.department_code, row.original.department_name].filter(Boolean).join(' — ') || '—' },
            { header: 'Status', accessorKey: 'status', cell: ({ row }) => <Badge>{codeLabel(row.original.status)}</Badge> },
            {
              header: '',
              accessorKey: 'id',
              cell: ({ row }) => (
                <Button iconOnly rightIcon={ArrowRight} variant="ghost" onClick={() => nav(ROUTES.assetsAssetDetail(row.original.id))}>
                  Open
                </Button>
              )
            }
          ]}
          rows={rows}
        />
      </ContentCard>
    </>
  );
}
