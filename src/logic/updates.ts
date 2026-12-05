import { parseSemVer } from './version';

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size?: number;
  content_type?: string;
}

export interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

export interface UpdateReleaseInfo {
  version: string;
  tag: string;
  name: string;
  notes: string;
  publishedAt: string | null;
  downloadUrl: string;
  releaseUrl: string;
  assetName: string | null;
  assetSizeBytes: number | null;
  isDirectApk: boolean;
}

export type UpdateCheckResult =
  | {
      status: 'update-available';
      currentVersion: string;
      repo: string;
      release: UpdateReleaseInfo;
      checkedAt: number;
    }
  | {
      status: 'up-to-date';
      currentVersion: string;
      repo: string;
      latestVersion: string;
      checkedAt: number;
    }
  | {
      status: 'no-repo';
      currentVersion: string;
      message: string;
      checkedAt: number;
    }
  | {
      status: 'no-releases';
      currentVersion: string;
      repo: string;
      message: string;
      checkedAt: number;
    }
  | {
      status: 'error';
      currentVersion: string;
      repo: string;
      message: string;
      checkedAt: number;
    };

const ALLOWED_DOWNLOAD_HOSTS = [
  'github.com',
  'githubusercontent.com',
];

function stripVersionPrefixAndPrerelease(version: string): string {
  return version.trim().replace(/^v/i, '').split(/[+-]/)[0] || '';
}

/**
 * Compares two semantic version strings (e.g. "1.0.2" vs "v1.0.10").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemVer(a: string, b: string): number {
  const pa = parseSemVer(stripVersionPrefixAndPrerelease(a));
  const pb = parseSemVer(stripVersionPrefixAndPrerelease(b));

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;
  return 0;
}

/**
 * Normalizes and strictly validates a GitHub repository identifier ("owner/repo" or GitHub URL).
 */
export function normalizeGitHubRepo(input: string | undefined | null): string | null {
  if (!input) return null;
  let cleaned = input.trim();
  if (!cleaned) return null;

  cleaned = cleaned
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const [owner, repo] = parts;
  if (
    owner === '.' ||
    owner === '..' ||
    repo === '.' ||
    repo === '..' ||
    !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(owner) ||
    !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repo)
  ) {
    return null;
  }

  return `${owner}/${repo}`;
}

/**
 * Strictly validates release/APK download URLs to HTTPS GitHub origins only.
 */
export function isAllowedDownloadUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_DOWNLOAD_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
}

export function selectApkAsset(assets: GitHubReleaseAsset[] | undefined): GitHubReleaseAsset | null {
  if (!Array.isArray(assets) || assets.length === 0) return null;
  const validApks = assets.filter(
    (asset) =>
      typeof asset?.name === 'string' &&
      asset.name.toLowerCase().endsWith('.apk') &&
      isAllowedDownloadUrl(asset.browser_download_url),
  );
  if (validApks.length === 0) return null;

  return (
    validApks.find((a) => a.name.toLowerCase().includes('essentialcalculate')) ??
    validApks[0]
  );
}

export function formatBytes(bytes: number | null | undefined): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface CheckForUpdateOptions {
  currentVersion: string;
  repoInput?: string | null;
  fetchImpl?: typeof fetch;
}

export async function checkForAppUpdate({
  currentVersion,
  repoInput,
  fetchImpl = fetch,
}: CheckForUpdateOptions): Promise<UpdateCheckResult> {
  const checkedAt = Date.now();
  const normalizedCurrent = stripVersionPrefixAndPrerelease(currentVersion) || '1.0.0';
  const repo = normalizeGitHubRepo(repoInput);

  if (!repo) {
    return {
      status: 'no-repo',
      currentVersion: normalizedCurrent,
      message: 'Set your GitHub repo (owner/repo) to check releases.',
      checkedAt,
    };
  }

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(repo.split('/')[0])}/${encodeURIComponent(repo.split('/')[1])}/releases/latest`;

  try {
    const response = await fetchImpl(endpoint, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    if (response.status === 404) {
      return {
        status: 'no-releases',
        currentVersion: normalizedCurrent,
        repo,
        message: 'No published GitHub releases found yet.',
        checkedAt,
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        currentVersion: normalizedCurrent,
        repo,
        message:
          response.status === 403
            ? 'GitHub API rate limit reached. Try again later.'
            : `Update check failed (HTTP ${response.status}).`,
        checkedAt,
      };
    }

    const payload = (await response.json()) as GitHubReleasePayload;
    const rawTag = payload.tag_name?.trim();
    if (!rawTag) {
      return {
        status: 'no-releases',
        currentVersion: normalizedCurrent,
        repo,
        message: 'Latest release does not specify a version tag.',
        checkedAt,
      };
    }

    const latestVersion = stripVersionPrefixAndPrerelease(rawTag);
    let cmp = 0;
    try {
      cmp = compareSemVer(latestVersion, normalizedCurrent);
    } catch {
      return {
        status: 'error',
        currentVersion: normalizedCurrent,
        repo,
        message: `Unrecognized release version "${rawTag}".`,
        checkedAt,
      };
    }

    if (cmp <= 0) {
      return {
        status: 'up-to-date',
        currentVersion: normalizedCurrent,
        repo,
        latestVersion,
        checkedAt,
      };
    }

    const apkAsset = selectApkAsset(payload.assets);
    const safeReleaseUrl = isAllowedDownloadUrl(payload.html_url)
      ? (payload.html_url as string)
      : `https://github.com/${repo}/releases/latest`;

    const downloadUrl = apkAsset?.browser_download_url ?? safeReleaseUrl;
    if (!isAllowedDownloadUrl(downloadUrl)) {
      return {
        status: 'error',
        currentVersion: normalizedCurrent,
        repo,
        message: 'Release download URL failed security validation.',
        checkedAt,
      };
    }

    const cleanNotes = (payload.body || '')
      .replace(/\r\n/g, '\n')
      .trim()
      .slice(0, 600);

    return {
      status: 'update-available',
      currentVersion: normalizedCurrent,
      repo,
      checkedAt,
      release: {
        version: latestVersion,
        tag: rawTag.startsWith('v') ? rawTag : `v${latestVersion}`,
        name: payload.name?.trim() || `EssentialCalculate ${rawTag}`,
        notes: cleanNotes || `New release ${rawTag} is ready to download.`,
        publishedAt: payload.published_at ?? null,
        downloadUrl,
        releaseUrl: safeReleaseUrl,
        assetName: apkAsset?.name ?? `EssentialCalculate-${rawTag}.apk`,
        assetSizeBytes: apkAsset?.size ?? null,
        isDirectApk: Boolean(apkAsset),
      },
    };
  } catch {
    return {
      status: 'error',
      currentVersion: normalizedCurrent,
      repo,
      message: 'Unable to reach GitHub Releases. Check your internet connection.',
      checkedAt,
    };
  }
}

/**
 * Initiates direct APK/file download without popups or window.open.
 * In Android APK WebView, MainActivity's DownloadListener hands this straight to DownloadManager.
 */
export function triggerDirectDownload(downloadUrl: string, fileName?: string | null): boolean {
  if (!isAllowedDownloadUrl(downloadUrl)) {
    return false;
  }
  if (typeof document === 'undefined') {
    return false;
  }

  const safeName = (fileName || 'EssentialCalculate-update.apk').replace(/[^A-Za-z0-9._-]/g, '_');
  const anchor = document.createElement('a');
  anchor.href = downloadUrl;
  anchor.download = safeName;
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}
