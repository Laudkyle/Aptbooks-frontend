import React from 'react';
import { Link } from 'react-router-dom';

import { PageHeader } from '../../../shared/components/layout/PageHeader.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../shared/components/ui/Card.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { ROUTES } from '../../../app/constants/routes.js';
import { DashboardPlacementSlot } from '../../../shared/dashboard/DashboardPlacementSlot.jsx';
import { BookOpen } from 'lucide-react';

export default function ComplianceOverviewPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance Overview"
        subtitle="Leases, revenue, credit losses and deferred tax under IFRS."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button leftIcon={BookOpen} asChild variant="outline">
              <Link to={ROUTES.complianceIFRS16}>IFRS 16</Link>
            </Button>
            <Button leftIcon={BookOpen} asChild variant="outline">
              <Link to={ROUTES.complianceIFRS15}>IFRS 15</Link>
            </Button>
            <Button leftIcon={BookOpen} asChild variant="outline">
              <Link to={ROUTES.complianceIFRS9}>IFRS 9</Link>
            </Button>
            <Button leftIcon={BookOpen} asChild variant="outline">
              <Link to={ROUTES.complianceIAS12}>IAS 12</Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>How this area works</CardTitle>
            <CardDescription>Each standard ships as its own workbench: master data, calculations, posting, and disclosures.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border p-4">
                <div className="text-sm font-semibold text-brand-deep">Controls</div>
                <div className="mt-1 text-sm text-slate-600">Entries are checked, approved and never posted twice.</div>
              </div>
              <div className="rounded-xl border p-4">
                <div className="text-sm font-semibold text-brand-deep">Posting</div>
                <div className="mt-1 text-sm text-slate-600">Each standard posts its own journals into the right period.</div>
              </div>
              <div className="rounded-xl border p-4">
                <div className="text-sm font-semibold text-brand-deep">Traceability</div>
                <div className="mt-1 text-sm text-slate-600">Each run keeps the figures it used, so auditors can follow it.</div>
              </div>
              <div className="rounded-xl border p-4">
                <div className="text-sm font-semibold text-brand-deep">Disclosures</div>
                <div className="mt-1 text-sm text-slate-600">Each standard has the figures for your notes.</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick start</CardTitle>
            <CardDescription>Typical sequence for go-live.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold">1) Configure accounts</div>
              <div className="mt-1 text-slate-600">Pick the GL accounts each standard should post into.</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold">2) Load master data</div>
              <div className="mt-1 text-slate-600">Leases, contracts, temp differences, models, etc.</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold">3) Run & post</div>
              <div className="mt-1 text-slate-600">Generate schedules, compute runs, review, then post.</div>
            </div>
          </CardContent>
        </Card>
      </div>
      <DashboardPlacementSlot locationKey="compliance" />
    </div>
  );
}
