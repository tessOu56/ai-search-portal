import { useRef } from "react";
import { Form, Link, useLocation, useRouteLoaderData } from "react-router";

import { ThemeSwitcher } from "~/components/theme/ThemeSwitcher";
import { Container } from "~/components/ui/Container";
import { Select } from "~/components/ui/Select";
import {
  API_LOCALE,
  DEMO_DATA_HASH,
  LOGIN_PATH,
  loginPath,
} from "~/shared/api/paths";
import { useI18n } from "~/shared/i18n/context";
import {
  getBuildIdentity,
  shortCommitSha,
} from "~/shared/runtime/build-identity";
import { SITE_AUTHOR } from "~/shared/site-brand";

type RootData = {
  locale: string;
  version: string;
  demoLoginEnabled?: boolean;
  sessionAuthRole?: "requester" | "reviewer" | "admin" | null;
  commitSha?: string;
  deploySurface?: "test" | "production";
};

type WorkspaceFooterProps = {
  agentMode?: "live_llm" | "offline_fixture";
};

function footerBuildIdentity(root: RootData | undefined) {
  const baked = getBuildIdentity();
  return {
    commitSha: root?.commitSha ?? baked.commitSha,
    surface: root?.deploySurface ?? baked.surface,
  };
}

export function WorkspaceFooter({ agentMode }: WorkspaceFooterProps) {
  const { t } = useI18n();
  const location = useLocation();
  const root = useRouteLoaderData("root") as RootData | undefined;
  const locale = root?.locale ?? "zh-TW";
  const version = root?.version ?? "0.0.0";
  const demoLoginEnabled = Boolean(root?.demoLoginEnabled);
  const sessionAuthRole = root?.sessionAuthRole ?? null;
  const year = String(new Date().getFullYear());
  const localeFormRef = useRef<HTMLFormElement>(null);
  const nextPath = `${location.pathname}${location.search}`;
  const modeLabel =
    agentMode === "live_llm"
      ? t("chat.badge.live_llm")
      : agentMode
        ? t("chat.badge.offline_fixture")
        : null;
  const buildIdentity = footerBuildIdentity(root);
  const surfaceLabel = t(`footer.surface.${buildIdentity.surface}`);

  return (
    <footer className="border-t border-border py-space-16" role="contentinfo">
      <Container className="flex flex-wrap items-center justify-center gap-space-16 text-center text-type-12 text-muted-foreground md:text-type-14">
        <p>{t("footer.copyright", { year })}</p>
        <p>
          {t("footer.built_by")}{" "}
          <a
            href={SITE_AUTHOR.linkedIn}
            className="text-primary underline underline-offset-4"
            rel="me noopener noreferrer"
            target="_blank"
          >
            {t("footer.built_by_name")}
          </a>
          {" · "}
          <a
            href={SITE_AUTHOR.github}
            className="text-primary underline underline-offset-4"
            rel="me noopener noreferrer"
            target="_blank"
          >
            GitHub
          </a>
        </p>
        <p>
          <Link
            to="/release-notes"
            className="text-primary underline underline-offset-4"
            title={t("release-notes.footer.link")}
          >
            {t("footer.version", { version })}
          </Link>
        </p>
        <p>
          <Link
            to={DEMO_DATA_HASH}
            className="text-primary underline underline-offset-4"
            title={t("footer.synthetic.hint")}
            data-testid="footer-demo-data"
          >
            {t("footer.synthetic")}
          </Link>
        </p>
        <p className="hidden sm:block">
          <Link
            to="/vitals"
            className="text-primary underline underline-offset-4"
          >
            {t("footer.vitals")}
          </Link>
        </p>
        <p className="hidden md:block">
          <Link
            to="/case-study/search-timeout"
            className="text-primary underline underline-offset-4"
            data-testid="footer-case-study-search-timeout"
          >
            {t("footer.case_study_search_timeout")}
          </Link>
        </p>
        {demoLoginEnabled ? (
          sessionAuthRole ? (
            <Form
              method="post"
              action={LOGIN_PATH}
              className="flex flex-wrap items-center justify-center gap-space-8"
            >
              <input type="hidden" name="intent" value="logout" />
              <input type="hidden" name="next" value={nextPath} />
              <span>
                {t("login.current", {
                  role: t(`login.role.${sessionAuthRole}`),
                })}
              </span>
              <button
                type="submit"
                className="text-primary hover:underline"
                data-testid="demo-logout"
              >
                {t("login.logout")}
              </button>
            </Form>
          ) : (
            <p>
              <Link
                to={loginPath(nextPath)}
                className="text-primary hover:underline"
                data-testid="demo-login-link"
              >
                {t("footer.demo_login")}
              </Link>
            </p>
          )
        ) : null}
        {modeLabel ? <p title={t("chat.badge.sse")}>{modeLabel}</p> : null}
        <p
          className="font-mono text-type-12 text-muted-foreground"
          data-testid="build-identity"
        >
          {t("footer.build_identity", {
            sha: shortCommitSha(buildIdentity.commitSha),
            surface: surfaceLabel,
          })}
        </p>
        <Form
          ref={localeFormRef}
          method="post"
          action={API_LOCALE}
          className="flex items-center gap-space-8"
        >
          <input type="hidden" name="next" value={nextPath} />
          <span className="sr-only">{t("locale.switch")}</span>
          <Select
            name="locale"
            defaultValue={locale}
            options={[
              { value: "zh-TW", label: t("locale.zh-TW") },
              { value: "en", label: t("locale.en") },
            ]}
            aria-label={`${t("locale.switch")}: ${locale === "en" ? t("locale.en") : t("locale.zh-TW")}`}
            onValueChange={() => localeFormRef.current?.requestSubmit()}
          />
        </Form>
        <ThemeSwitcher
          themeLabel={t("theme.switch")}
          toLightLabel={t("theme.toLight")}
          toDarkLabel={t("theme.toDark")}
        />
      </Container>
    </footer>
  );
}
