"use client";

import { ErrorState } from "@/components/error-state";
import { PlainPage } from "@/components/site/plain-page";

export default function ErrorPage({ error, retry }) {
  return (
    <PlainPage variant="subtle">
      <ErrorState error={error} retry={retry} />
    </PlainPage>
  );
}
