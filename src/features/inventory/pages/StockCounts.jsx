import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, ArrowRight } from 'lucide-react';

import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';

export default function StockCounts() {
  const nav = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeInventoryApi(http), [http]);

  const { data } = useQuery({
    queryKey: ['inventory.stockCounts'],
    queryFn: async () => api.listStockCounts()
  });

  const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : data?.rows ?? [];

  return (
    <>
      <PageHeader
        title="Stock Counts"
        subtitle="Create count sheets and post adjustments."
        actions={
          <Button leftIcon={Plus} onClick={() => nav(ROUTES.inventoryStockCountsNew)}>
            New
          </Button>
        }
      />
      <ContentCard>
        <Table columns={[{ header:'Date', render: (r) => formatDateOrDash(r.count_date) },        { header:'Warehouse', accessorKey:'warehouseName' },
          { header:'Status', render: (r) => codeLabel(r.status) },
          { header:'', accessorKey:'id', cell: ({row}) => (<Button iconOnly rightIcon={ArrowRight} variant='ghost' onClick={() => nav(ROUTES.inventoryStockCountDetail(row.original.id))}>Open</Button>) }]} rows={rows} />
      </ContentCard>
    </>
  );
}
