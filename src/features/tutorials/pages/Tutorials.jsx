import React from 'react';
import { GraduationCap } from 'lucide-react';

import { ContentCard } from '../../../shared/components/layout/ContentCard.jsx';
import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { usePermissions } from '../../../shared/hooks/usePermissions.js';
import { TutorialStartButton } from '../../../shared/tutorials/TutorialStartButton.jsx';
import { TUTORIAL_AREAS, durationOf } from '../../../shared/tutorials/tutorials.js';

export default function Tutorials() {
  const { can } = usePermissions();
  return (
    <div className="space-y-8 pb-8">
      <PageHeader title="Tutorials" subtitle="Click Start and watch the app do the task for you. Tutorials use sample data, so nothing is added to your books." icon={GraduationCap} />
      {TUTORIAL_AREAS.map((area) => (
        <section key={area.title} className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">{area.title}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {area.tutorials.map((tutorial) => (
              <ContentCard key={tutorial.id} title={tutorial.title}>
                <div data-tutorial-id={tutorial.id}>
                  <p className="text-sm text-slate-600">{tutorial.summary}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">{durationOf(tutorial)}</span>
                    {tutorial.permissions.every(can)
                      ? <TutorialStartButton tutorial={tutorial}>Start</TutorialStartButton>
                      : <span className="text-xs text-slate-500">Your role cannot open these pages.</span>}
                  </div>
                </div>
              </ContentCard>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
