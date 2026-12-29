import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, ArrowRight } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeInventoryApi } from '../api/inventory.api.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Table } from '../../../shared/components/ui/Table.jsx';

export default function Warehouses() {
  const nav = useNavigate();
  const { http } = useApi();
  const api = useMemo(() => makeInventoryApi(http), [http]);

  const { data } = useQuery({
    queryKey: ['inventory.warehouses'],
    queryFn: async () => api.listWarehouses()
  });

  const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : data?.rows ?? [];

  return (
    <>
      <PageHeader
        title="Warehouses"
        subtitle="Manage stock locations/warehouses."
        actions={
          <Button leftIcon={Plus} onClick={() => nav(ROUTES.inventoryWarehousesNew)}>
            New warehouse
          </Button>
        }
      />
      <ContentCard>
        <Table columns={[{ header:'Code', accessorKey:'code' },      { header:'Name', accessorKey:'name' },
          { header:'Items', accessorKey:'sku_count' },
          { header:'Stock value', render: (r) => formatMoney(r.inventory_value) }]} rows={rows} />
      </ContentCard>
    </>
  );
}
