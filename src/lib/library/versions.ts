type Versions = {
  currentVersion: string | null;
  lastDownloadedVersion: string | null;
};

/** Hay versión nueva si ya descargó una anterior y la actual es distinta. */
export function hasNewVersion(item: Versions): boolean {
  return (
    item.currentVersion !== null &&
    item.lastDownloadedVersion !== null &&
    item.currentVersion !== item.lastDownloadedVersion
  );
}
