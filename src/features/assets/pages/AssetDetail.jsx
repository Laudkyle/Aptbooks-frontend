import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';

import { useApi } from '../../../shared/hooks/useApi.js';
import { makeAssetsApi } from '../api/assets.api.js';
import { ROUTES } from '../../../app/constants/routes.js';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { formatDateOrDash } from '../../../shared/utils/formatDate.js';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { Badge } from '../../../shared/components/ui/Badge.jsx';

export default function AssetDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { http } = useApi();
  const api = useMemo(() => makeAssetsApi(http), [http]);

  const { data: detail } = useQuery({
    queryKey: ['assets.fixedAsset', id],
    queryFn: async () => api.getFixedAsset(id),
    enabled: !!id
  });

  const asset = detail?.asset ?? detail ?? null;

  async function onDeleteDraft() {
    if (!asset) return;
    // Only backend allows DELETE for draft assets.
    await api.deleteFixedAsset(id);
    await qc.invalidateQueries({ queryKey: ['assets.fixedAssets'] });
    nav(-1);
  }

  if (!asset) return null;

  return (
    <>
      <PageHeader
        title={asset.name ?? 'Fixed Asset'}
        subtitle={asset.code ? `Code: ${asset.code}` : 'Fixed asset'}
        actions={
          <div className="flex items-center gap-2">
            <Button leftIcon={ArrowLeft} variant="ghost" onClick={() => nav(-1)}>
              Back
            </Button>
            {asset.status === 'draft' ? (
              <Button leftIcon={Trash2} variant="danger" onClick={onDeleteDraft}>
                Delete draft
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ContentCard className="xl:col-span-2">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <div className="text-sm text-muted-foreground">Status</div>
              <Badge>{asset.status ?? 'draft'}</Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Acquisition date</div>
              <div className="font-medium">{formatDateOrDash(asset.acquisition_date ?? asset.acquisitionDate)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Cost</div>
              <div className="font-medium">{asset.cost ?? '—'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Salvage value</div>
              <div className="font-medium">{asset.salvage_value ?? asset.salvageValue ?? '—'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Category</div>
              <div className="font-medium">{asset.category_name || '—'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Location</div>
              <div className="font-medium">{[asset.location_code, asset.location_name].filter(Boolean).join(' — ') || '—'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Department</div>
              <div className="font-medium">{[asset.department_code, asset.department_name].filter(Boolean).join(' — ') || '—'}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Cost center</div>
              <div className="font-medium">{[asset.cost_center_code, asset.cost_center_name].filter(Boolean).join(' — ') || '—'}</div>
            </div>
          </div>
        </ContentCard>

        <ContentCard>
          <div className="text-sm font-semibold mb-2">Actions</div>
          <div className="grid grid-cols-1 gap-2">
            <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetAcquire(id))}>
              Acquire
            </Button>
            <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetTransfer(id))} variant="secondary">
              Transfer
            </Button>
            <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetRevalue(id))} variant="secondary">
              Revalue
            </Button>
            <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetImpair(id))} variant="secondary">
              Impair
            </Button>
            <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetDispose(id))} variant="secondary">
              Dispose
            </Button>

            <div className="border-t my-2" />

            <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetDeprScheduleNew(id))} variant="secondary">
              New depreciation schedule
            </Button>
          </div>
        </ContentCard>
      </div>
    </>
  );
}
