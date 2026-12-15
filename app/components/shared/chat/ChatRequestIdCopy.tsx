import { useState } from "react";

import { Button } from "~/components/ui/Button";
import { useI18n } from "~/shared/i18n/context";

type ChatRequestIdCopyProps = {
  requestId: string;
};

/**
 * Visible, copyable request id for support escalations (timeout / error paths).
 * Surface: product (chat).
 */
export function ChatRequestIdCopy({ requestId }: ChatRequestIdCopyProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(requestId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-space-8 text-type-12 text-muted-foreground"
      data-testid="chat-request-id-visible"
    >
      <span className="font-medium">{t("chat.requestId.label")}</span>
      <code className="bg-muted/40 rounded-sm border border-border px-space-8 py-space-2 font-mono text-type-12 text-foreground">
        {requestId}
      </code>
      <span className="sr-only" data-testid="chat-request-id">
        {requestId}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void copy()}
      >
        {copied ? t("chat.requestId.copied") : t("chat.requestId.copy")}
      </Button>
    </div>
  );
}
