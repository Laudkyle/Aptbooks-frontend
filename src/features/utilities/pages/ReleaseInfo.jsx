import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '../../../shared/hooks/useApi.js';
import { makeUtilitiesApi } from '../api/utilities.api.js';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { DetailList } from '../../../shared/components/data/DetailList.jsx';

export default function ReleaseInfo() {
  const { http } = useApi();
  const api = useMemo(() => makeUtilitiesApi(http), [http]);

  const q = useQuery({ queryKey: ['releaseInfo'], queryFn: api.releaseInfo, staleTime: 60_000 });

  return (
    <div className="space-y-4">
      <PageHeader title="Release Info" subtitle="The version of AptBooks that is running now." />
      <ContentCard title="Current release">
        {q.isLoading ? (
          <div className="text-sm text-slate-700">Loading...</div>
        ) : q.isError ? (
          <div className="text-sm text-red-700">{q.error?.message ?? 'Failed to load release info.'}</div>
        ) : (
          <DetailList data={q.data?.data} />
        )}
      </ContentCard>
    </div>
  );
}
