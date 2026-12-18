import { ChatRequestIdCopy } from "~/components/shared/chat/ChatRequestIdCopy";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/Alert";
import { useI18n } from "~/shared/i18n/context";

export type ApiErrorDiagnosticsProps = {
  title?: string;
  message: string;
  requestId?: string;
};

/**
 * Surface tag: product — copyable HTTP correlation id for BFF/API failures.
 */
export function ApiErrorDiagnostics({
  title,
  message,
  requestId,
}: ApiErrorDiagnosticsProps) {
  const { t } = useI18n();
  return (
    <Alert
      role="alert"
      data-testid="api-error-diagnostics"
      className="border-destructive/20 bg-destructive/5 text-destructive"
    >
      <AlertTitle>{title ?? t("diagnostics.error.title")}</AlertTitle>
      <AlertDescription className="space-y-2">
        <p>{message}</p>
        {requestId ? (
          <ChatRequestIdCopy requestId={requestId} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("diagnostics.error.noRequestId")}
          </p>
        )}
      </AlertDescription>
    </Alert>
  );
}
