import React, { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { upload } from "@canva/asset";
import { addElementAtPoint } from "@canva/design";
import type { ImageElementAtPoint } from "@canva/design";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormField,
  Grid,
  ImageCard,
  Link,
  LoadingIndicator,
  Rows,
  Select,
  Text,
  TextInput,
} from "@canva/app-ui-kit";
import type { SelectOption } from "@canva/app-ui-kit";
import { notification, requestOpenExternalUrl } from "@canva/platform";
import type { Oauth } from "@canva/user";
import { FormattedMessage, useIntl } from "react-intl";
import {
  API_BASE,
  fetchAccountAccess,
  fetchSvgMarkup,
  searchIcons,
  svgToDataUrl,
} from "./api";
import type { AccountAccess, IconSearchIcon, LibraryOption } from "./types";

const ICON_SIZE = 192;
const RESULT_COLUMNS = 3;
const ACCOUNT_URL = `${API_BASE}/account`;
const OAUTH_SCOPE = new Set(["icons:read", "offline_access"]);

export function App({ oauth }: { oauth: Oauth }) {
  const intl = useIntl();
  const [query, setQuery] = useState("");
  const [library, setLibrary] = useState("all");
  const [legalOnly, setLegalOnly] = useState(true);
  const [icons, setIcons] = useState<IconSearchIcon[]>([]);
  const [availableLibraries, setAvailableLibraries] = useState<LibraryOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [busyIconId, setBusyIconId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPage, setNextPage] = useState(2);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [searchError, setSearchError] = useState(false);
  const [insertError, setInsertError] = useState(false);
  const [account, setAccount] = useState<AccountAccess | null>(null);
  const [accountChecking, setAccountChecking] = useState(true);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState(false);
  const [managementError, setManagementError] = useState(false);
  const [searchRevision, setSearchRevision] = useState(0);
  const loadMoreControllerRef = useRef<AbortController | null>(null);
  const filterKey = `${query}\u0000${library}\u0000${legalOnly ? "1" : "0"}`;
  const activeFilterKeyRef = useRef(filterKey);

  useEffect(() => {
    activeFilterKeyRef.current = filterKey;
  }, [filterKey]);

  const getOauthAccessToken = useCallback(async (forceRefresh = false) => {
    try {
      const response = await oauth.getAccessToken({ forceRefresh });
      const token = response?.token?.trim();
      return token || undefined;
    } catch {
      return undefined;
    }
  }, [oauth]);

  const refreshAccount = useCallback(async (showError = false) => {
    setAccountChecking(true);
    setAccountError(false);
    try {
      let accessToken: string | undefined;
      try {
        const response = await oauth.getAccessToken();
        accessToken = response?.token?.trim() || undefined;
      } catch {
        accessToken = undefined;
        try {
          await oauth.deauthorize();
        } catch {
          // Ignore deauthorization error if already deauthorized
        }
      }
      if (!accessToken) {
        setAccount(null);
        try {
          await oauth.deauthorize();
        } catch {
          // Ignore deauthorization error if already deauthorized
        }
        return;
      }
      setAccount(await fetchAccountAccess(accessToken));
    } catch {
      // Access token was revoked (e.g. user selected "Remove from your apps") or expired.
      // Purge stored session state and deauthorize the client so reconnecting requires explicit credentials.
      setAccount(null);
      setAccountError(showError);
      try {
        await oauth.deauthorize();
      } catch {
        // Ignore deauthorization error if already deauthorized
      }
    } finally {
      setAccountChecking(false);
    }
  }, [oauth]);

  useEffect(() => {
    const handle = window.setTimeout(() => void refreshAccount(), 0);
    return () => window.clearTimeout(handle);
  }, [refreshAccount]);

  const connectAccount = async () => {
    setAccountBusy(true);
    setAccountError(false);
    try {
      const response = await oauth.requestAuthorization({
        scope: OAUTH_SCOPE,
        queryParams: { prompt: "login" },
      });
      if (response.status === "completed") {
        await refreshAccount(true);
        setSearchRevision((current) => current + 1);
      }
    } catch {
      setAccountError(true);
    } finally {
      setAccountBusy(false);
    }
  };

  const selectedIcon = useMemo(
    () => icons.find((icon) => icon.id === selectedId),
    [icons, selectedId],
  );

  const libraryOptions = useMemo<SelectOption<string>[]>(() => {
    return [
      {
        value: "all",
        label: intl.formatMessage({
          defaultMessage: "All libraries",
          description: "Option label that searches every available icon library.",
        }),
      },
      ...availableLibraries.map(({ id, name }) => ({ value: id, label: name })),
    ];
  }, [availableLibraries, intl]);

  useEffect(() => {
    const controller = new AbortController();
    loadMoreControllerRef.current?.abort();
    const handle = window.setTimeout(() => {
      setLoading(true);
      setLoadingMore(false);
      setSearchError(false);
      setInsertError(false);
      void getOauthAccessToken()
        .then((accessToken) => searchIcons({
          query,
          library,
          legalOnly,
          page: 1,
          signal: controller.signal,
          accessToken,
        }))
        .then((result) => {
          if (controller.signal.aborted) return;
          setIcons(result.icons);
          setAvailableLibraries(result.libraryOptions);
          setNextPage(2);
          setHasMore(result.icons.length > 0 && result.icons.length < result.total);
          setSelectedId((current) => {
            if (!current) return "";
            const normalizedCurrent = current.replace(/^iconify-akar-icons-/, "akar-icons-");
            const match = result.icons.find(
              (icon) => icon.id === current || icon.id === normalizedCurrent,
            );
            return match?.id || "";
          });
          setTotal(result.total);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSearchError(true);
            setIcons([]);
            setSelectedId("");
            setHasMore(false);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 180);

    return () => {
      window.clearTimeout(handle);
      controller.abort();
    };
  }, [searchRevision, getOauthAccessToken, legalOnly, library, query]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;

    const requestFilterKey = filterKey;
    const requestedPage = nextPage;
    const controller = new AbortController();
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = controller;
    setLoadingMore(true);
    setSearchError(false);

    try {
      const accessToken = await getOauthAccessToken();
      const result = await searchIcons({
        query,
        library,
        legalOnly,
        page: requestedPage,
        signal: controller.signal,
        accessToken,
      });
      if (controller.signal.aborted || activeFilterKeyRef.current !== requestFilterKey) return;

      const seen = new Set(icons.map((icon) => icon.id));
      const additions = result.icons.filter((icon) => !seen.has(icon.id));
      const combined = [...icons, ...additions];
      setAvailableLibraries(result.libraryOptions);
      setIcons(combined);
      setHasMore(result.icons.length > 0 && combined.length < result.total);
      setNextPage(requestedPage + 1);
      setTotal(result.total);
    } catch {
      if (!controller.signal.aborted) setSearchError(true);
    } finally {
      if (!controller.signal.aborted && activeFilterKeyRef.current === requestFilterKey) {
        setLoadingMore(false);
      }
    }
  }, [filterKey, getOauthAccessToken, hasMore, icons, legalOnly, library, loading, loadingMore, nextPage, query]);

  useEffect(() => () => loadMoreControllerRef.current?.abort(), []);

  async function insertIcon(icon: IconSearchIcon | undefined) {
    if (!icon || !account || busyIconId) return;
    setBusyIconId(icon.id);
    setInsertError(false);

    try {
      const svg = await fetchSvgMarkup(icon);
      const dataUrl = svgToDataUrl(svg);
      const asset = await upload({
        type: "image",
        url: dataUrl,
        thumbnailUrl: dataUrl,
        mimeType: "image/svg+xml",
        name: intl.formatMessage({
          defaultMessage: "IconSearch icon",
          description: "Asset name assigned to an icon uploaded to the user's Canva design.",
        }),
        aiDisclosure: "none",
        width: ICON_SIZE,
        height: ICON_SIZE,
      });

      await asset.whenUploaded();

      const element: ImageElementAtPoint = {
        type: "image",
        ref: asset.ref,
        altText: {
          text: intl.formatMessage({
            defaultMessage: "Icon added from IconSearch",
            description: "Accessible alternative text for an icon inserted into a Canva design.",
          }),
          decorative: false,
        },
        top: 120,
        left: 120,
        width: ICON_SIZE,
        height: ICON_SIZE,
      };

      await addElementAtPoint(element);
      void notification.addToast({
        messageText: intl.formatMessage({
          defaultMessage: "The selected icon was added to your design.",
          description: "Success notification shown after an icon is added to the design.",
        }),
      });
    } catch {
      setInsertError(true);
    } finally {
      setBusyIconId("");
    }
  }

  const selectedIndex = selectedIcon ? icons.indexOf(selectedIcon) : -1;
  const selectedRowEnd = Math.min(
    icons.length,
    Math.ceil((selectedIndex + 1) / RESULT_COLUMNS) * RESULT_COLUMNS,
  ) - 1;

  async function manageAccount() {
    setManagementError(false);
    try {
      await requestOpenExternalUrl({ url: ACCOUNT_URL });
    } catch {
      setManagementError(true);
    }
  }

  return (
    <main className="app-shell">
      <Rows spacing="2u">
        <Text tone="secondary">
          <FormattedMessage
            defaultMessage="Find open-source icons and add them to your design."
            description="Brief instructions at the top of the Canva app."
          />
        </Text>

        <FormField
          label={(
            <FormattedMessage
              defaultMessage="Search"
              description="Label for the icon search field."
            />
          )}
          value={query}
          control={({ id, error }) => (
            <TextInput
              id={id}
              type="search"
              value={query}
              error={error}
              onChange={setQuery}
              placeholder={intl.formatMessage({
                defaultMessage: "Try home, arrow, or logo",
                description: "Example queries shown inside the icon search field.",
              })}
            />
          )}
        />

        <Rows spacing="1u">
          <FormField
            label={(
              <FormattedMessage
                defaultMessage="Icon library"
                description="Label for the icon library filter."
              />
            )}
            value={library}
            control={({ id, error }) => (
              <Select
                id={id}
                value={library}
                error={error}
                options={libraryOptions}
                onChange={setLibrary}
                searchable
                stretch
              />
            )}
          />

          <Checkbox
            checked={legalOnly}
            onChange={(_value, checked) => setLegalOnly(checked)}
            label={(
              <FormattedMessage
                defaultMessage="Commercial-use licenses only"
                description="Filter label for icons with licenses that allow commercial use."
              />
            )}
          />
        </Rows>

        <div role="status">
          {loading ? (
            <Rows spacing="1u" align="center">
              <LoadingIndicator size="medium" />
              <Text tone="secondary">
                <FormattedMessage
                  defaultMessage="Searching…"
                  description="Short status message shown while icon results are loading."
                />
              </Text>
            </Rows>
          ) : !searchError && (
            <Text tone="secondary">
              {icons.length ? (
                <FormattedMessage
                  defaultMessage="{count, number} matching icons"
                  description="Status message showing the number of icon results that match the current filters."
                  values={{ count: total }}
                />
              ) : (
                <FormattedMessage
                  defaultMessage="No icons found. Try another search."
                  description="Empty state shown when no icons match the current filters."
                />
              )}
            </Text>
          )}
        </div>
        {searchError && !hasMore ? (
          <Rows spacing="1u">
            <Alert tone="critical">
              <FormattedMessage
                defaultMessage="Could not load icons from IconSearch."
                description="Error shown when the icon catalog request fails."
              />
            </Alert>
            <Button
              variant="secondary"
              onClick={() => setSearchRevision((current) => current + 1)}
              stretch
            >
              {intl.formatMessage({
                defaultMessage: "Retry search",
                description: "Button that retries the current icon search after a failed request.",
              })}
            </Button>
          </Rows>
        ) : null}

        {icons.length > 0 && (
          <Grid columns={RESULT_COLUMNS} spacing="1u">
            {icons.map((icon, index) => (
              <Fragment key={icon.id}>
                <Rows spacing="0.5u">
                  <div className="icon-thumbnail">
                    <ImageCard
                      thumbnailUrl={icon.svgUrl}
                      alt={icon.displayName}
                      ariaLabel={intl.formatMessage(
                        {
                          defaultMessage: "Select {icon} from {library}",
                          description: "Accessible label for selecting an icon result by name and library.",
                        },
                        { icon: icon.displayName, library: icon.libraryName },
                      )}
                      thumbnailAspectRatio={1}
                      thumbnailPadding="1u"
                      borderRadius="standard"
                      selectable
                      selected={icon.id === selectedId}
                      onClick={() => {
                        setInsertError(false);
                        setSelectedId((current) => current === icon.id ? "" : icon.id);
                      }}
                    />
                  </div>
                  <Text size="small" lineClamp={2} alignment="center">
                    {icon.displayName}
                  </Text>
                </Rows>

                {selectedIcon && index === selectedRowEnd && (
                  <div className="selected-icon-panel">
                    <Box background="neutralSubtle" border="ui" borderRadius="standard" padding="1.5u">
                      <Rows spacing="1u">
                        <Text><strong>{selectedIcon.displayName}</strong></Text>
                        <Text size="small" tone="secondary">
                          <FormattedMessage
                            defaultMessage="{library} · {license}"
                            description="Library and license of the selected icon. Both are proper names."
                            values={{
                              library: selectedIcon.libraryName,
                              license: selectedIcon.license || intl.formatMessage({
                                defaultMessage: "Open source",
                                description: "Fallback license label for an open-source icon.",
                              }),
                            }}
                          />
                        </Text>
                        {(insertError || accountError) && (
                          <Alert tone="critical">
                            {insertError ? (
                              <FormattedMessage
                                defaultMessage="The icon could not be added. Try again."
                                description="Error shown when an icon cannot be inserted into a Canva design."
                              />
                            ) : (
                              <FormattedMessage
                                defaultMessage="Could not connect your IconSearch account. Try again."
                                description="Error shown when IconSearch authorization fails."
                              />
                            )}
                          </Alert>
                        )}
                        <Button
                          variant="primary"
                          loading={busyIconId === selectedIcon.id || accountBusy}
                          disabled={Boolean(busyIconId) || accountBusy || accountChecking || loading}
                          onClick={() => account ? void insertIcon(selectedIcon) : void connectAccount()}
                          stretch
                        >
                          {account
                            ? intl.formatMessage({
                                defaultMessage: "Add to design",
                                description: "Button that adds the selected icon to the Canva design.",
                              })
                            : intl.formatMessage({
                                defaultMessage: "Connect IconSearch to add",
                                description: "Button that connects an IconSearch account before adding the selected icon.",
                              })}
                        </Button>
                      </Rows>
                    </Box>
                  </div>
                )}
              </Fragment>
            ))}
          </Grid>
        )}

        {hasMore && (
          <Rows spacing="1u">
            {searchError && (
              <Alert tone="critical">
                <FormattedMessage
                  defaultMessage="Could not load more icons. Try again."
                  description="Error shown when the next page of icon results fails to load."
                />
              </Alert>
            )}
            <Button
              variant="secondary"
              loading={loadingMore}
              disabled={loading || loadingMore}
              onClick={() => void loadMore()}
              stretch
            >
              {intl.formatMessage({
                defaultMessage: "Load more icons",
                description: "Button label that loads the next page of icon search results.",
              })}
            </Button>
          </Rows>
        )}
      </Rows>

      <footer className="account-footer">
        <Rows spacing="0.5u" align="center">
          <div role="status">
            <Text size="small" tone="secondary" alignment="center">
              {accountChecking ? (
                <FormattedMessage
                  defaultMessage="Checking IconSearch access…"
                  description="Footer status while retrieving the connected IconSearch account."
                />
              ) : account?.tier === "founder" ? (
                <FormattedMessage
                  defaultMessage="IconSearch founder access. Free for life."
                  description="Footer monetization status for an active IconSearch Founder account."
                />
              ) : account ? (
                <FormattedMessage
                  defaultMessage="You’re using the free IconSearch plan."
                  description="Footer monetization status for a connected IconSearch Free account."
                />
              ) : (
                <FormattedMessage
                  defaultMessage="IconSearch is free. Connect to add icons."
                  description="Footer monetization status for guests who can search without an account."
                />
              )}
            </Text>
          </div>
          {!accountChecking && (
            <Text size="small" alignment="center">
              <Link href={ACCOUNT_URL} requestOpenExternalUrl={manageAccount}>
                <FormattedMessage
                  defaultMessage="Manage IconSearch account"
                  description="Footer link to the IconSearch account management page."
                />
              </Link>
            </Text>
          )}
          {account?.email && (
            <Text size="small" tone="secondary" alignment="center">
              <FormattedMessage
                defaultMessage="Connected as {email}"
                description="Account details for the connected IconSearch account."
                values={{ email: account.email }}
              />
            </Text>
          )}
          {managementError && (
            <Alert tone="critical">
              <FormattedMessage
                defaultMessage="Could not open your IconSearch account. Try again."
                description="Error shown when the external account management link fails."
              />
            </Alert>
          )}
        </Rows>
      </footer>
    </main>
  );
}
