"use client";

import { discardAction } from "@/actions/content";
import { saveSeoAction } from "@/actions/site";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RecordForm } from "@/components/admin/record-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SEO_FIELDS } from "@/cms/pages";

const groups = [{ fields: SEO_FIELDS }];

export function SeoEditor({ pages, host, context }) {
  return pages.map((item) => (
    <Card key={item.page} spotlight={false}>
      <CardHeader className="flex-row flex-wrap items-center justify-between">
        <CardTitle>{item.label}</CardTitle>
        <StatusBadge row={item} />
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="rounded-md border border-border bg-background p-4">
          <p className="text-xs break-all text-muted-foreground">
            {host}
            {item.path}
          </p>
          <p className="mt-1 line-clamp-1 text-lg font-semibold text-primary-text">{item.title}</p>
          <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
          {item.noindex && <p className="mt-2 text-sm font-semibold text-destructive">Cachée de Google</p>}
        </div>
        <RecordForm
          compact
          groups={groups}
          values={item.values}
          updatedAt={item.updatedAt}
          context={context}
          onSave={(request, values) => saveSeoAction(item.page, request, values)}
        >
          {item.hasChanges && (
            <ConfirmButton
              action={() => discardAction("seo", item.page)}
              title="Abandonner les modifications ?"
              description="Les textes redeviennent ceux du site."
              confirmLabel="Abandonner"
              variant="ghost"
            >
              Abandonner
            </ConfirmButton>
          )}
        </RecordForm>
      </CardContent>
    </Card>
  ));
}
