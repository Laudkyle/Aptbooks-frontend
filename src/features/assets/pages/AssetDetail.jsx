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
import { confirmAction } from '../../../shared/components/ui/confirmAction.jsx';
import { useToast } from '../../../shared/components/ui/Toast.jsx';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { PERMISSIONS } from '../../../app/constants/permissions.js';
import { formatMoney } from '../../../shared/utils/formatMoney.js';
import { statusLabel } from '../../../shared/utils/labels.js';

export default function AssetDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const canManage = usePermissions().can(PERMISSIONS.assetsFixedAssetsManage);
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
    if (!(await confirmAction(`Delete the draft asset ${asset.name}?`, { confirmText: 'Delete draft', danger: true }))) return;
    try {
      await api.deleteFixedAsset(id);
      await qc.invalidateQueries({ queryKey: ['assets.fixedAssets'] });
      nav(ROUTES.assetsRegister);
    } catch (error) {
      toast.error(error?.response?.data?.message ?? error?.message ?? 'The asset could not be deleted.');
    }
  }

  if (!asset) return null;
  // The server accepts each action only from these statuses.
  const isDraft = asset.status === 'draft';
  const inBooks = ['active', 'retired'].includes(asset.status);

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
            {isDraft && canManage ? (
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
              <Badge>{statusLabel(asset.status)}</Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Acquisition date</div>
              <div className="font-medium">{formatDateOrDash(asset.acquisition_date ?? asset.acquisitionDate)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Cost</div>
              <div className="font-medium">{formatMoney(asset.cost ?? 0)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Salvage value</div>
              <div className="font-medium">{formatMoney(asset.salvage_value ?? 0)}</div>
            </div>
            {detail?.book?.carryingAmount != null ? (
              <div>
                <div className="text-sm text-muted-foreground">Value in the books</div>
                <div className="font-medium">{formatMoney(detail.book.carryingAmount)}</div>
              </div>
            ) : null}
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
            {isDraft && canManage ? <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetAcquire(id))}>Acquire</Button> : null}
            {inBooks && canManage ? (
              <>
                <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetTransfer(id))} variant="secondary">Transfer</Button>
                {asset.status === 'active' ? (
                  <>
                    <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetRevalue(id))} variant="secondary">Revalue</Button>
                    <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetImpair(id))} variant="secondary">Impair</Button>
                  </>
                ) : null}
                <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetDispose(id))} variant="secondary">Dispose</Button>
              </>
            ) : null}
            {canManage && asset.status !== 'disposed' ? (
              <>
                <div className="border-t my-2" />
                <Button rightIcon={ArrowRight} onClick={() => nav(ROUTES.assetsAssetDeprScheduleNew(id))} variant="secondary">New depreciation schedule</Button>
              </>
            ) : <p className="text-sm text-muted-foreground">Nothing more to do on this asset.</p>}
          </div>
        </ContentCard>
      </div>
    </>
  );
}
