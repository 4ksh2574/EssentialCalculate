export interface SemVerParts {
  major: number;
  minor: number;
  patch: number;
}

export function parseSemVer(version: string): SemVerParts {
  const clean = version.trim().replace(/^v/i, '');
  const match = clean.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error(`Invalid semantic version: "${version}"`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

/**
 * Increments the patch component of a semantic version by 1 (e.g. 1.0.0 -> 1.0.1, 1.0.1 -> 1.0.2).
 */
export function bumpPatchVersion(version: string): string {
  const { major, minor, patch } = parseSemVer(version);
  return `${major}.${minor}.${patch + 1}`;
}

/**
 * Converts a semantic version into a strictly monotonic Android versionCode integer
 * (e.g. 1.0.1 -> 10001, 1.0.2 -> 10002).
 */
export function toAndroidVersionCode(version: string): number {
  const { major, minor, patch } = parseSemVer(version);
  return major * 10000 + minor * 100 + patch;
}
