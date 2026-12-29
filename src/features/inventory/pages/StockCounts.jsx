import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';

import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { usePagedList } from '../../../shared/paging/usePagedList.js';

export default function StockCounts() {
  const nav = useNavigate();

  const { rows, pager } = usePagedList({
    queryKey: ['inventory.stockCounts'],
    list: (client) => makeInventoryApi(client).listStockCounts()
  });

  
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
          { header:'', accessorKey:'id', cell: ({row}) => (<Button iconOnly rightIcon={ArrowRight} variant='ghost' onClick={() => nav(ROUTES.inventoryStockCountDetail(row.original.id))}>Open</Button>) }]} rows={rows} pager={pager} />
      </ContentCard>
    </>
  );
}
