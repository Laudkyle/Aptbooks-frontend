import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, ArrowRight } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { codeLabel } from '../../../shared/utils/labels.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';
import { stockTransactionStatus } from '../utils/stockTransaction.js';

export default function Transactions() {
  const nav = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeInventoryApi(http), [http]);

  const { data } = useQuery({
    queryKey: ['inventory.transactions'],
    queryFn: async () => api.listTransactions()
  });

  const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : data?.rows ?? [];

  return (
    <>
      <PageHeader
        title="Inventory Transactions"
        subtitle="Draft, approve, post, and reverse inventory transactions."
        actions={
          <Button leftIcon={Plus} onClick={() => nav(ROUTES.inventoryTransactionsNew)}>
            New
          </Button>
        }
      />
      <ContentCard>
        <Table columns={[{ header:'Date', accessorKey:'txnDate' },          { header:'Type', render: (r) => codeLabel(r.txn_type ?? r.txnType) },
          { header:'Reference', accessorKey:'reference' },
          { header:'Status', render: (r) => codeLabel(stockTransactionStatus(r)) },
          { header:'', accessorKey:'id', cell: ({row}) => (<Button iconOnly rightIcon={ArrowRight} variant='ghost' onClick={() => nav(ROUTES.inventoryTransactionDetail(row.original.id))}>Open</Button>) }]} rows={rows} />
      </ContentCard>
    </>
  );
}
