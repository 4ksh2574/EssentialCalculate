import fs from 'node:fs';
import path from 'node:path';

function parseSemVer(version) {
  const clean = String(version).trim().replace(/^v/i, '');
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

function bumpPatch(version) {
  const { major, minor, patch } = parseSemVer(version);
  return `${major}.${minor}.${patch + 1}`;
}

function toAndroidVersionCode(version) {
  const { major, minor, patch } = parseSemVer(version);
  return major * 10000 + minor * 100 + patch;
}

const rootDir = process.cwd();
const pkgPath = path.join(rootDir, 'package.json');
const changelogPath = path.join(rootDir, 'CHANGELOG.md');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const requestedTag = process.env.INPUT_TAG?.trim();
const releaseTag = process.env.RELEASE_TAG?.trim();
const explicitVersion = releaseTag || requestedTag;

const currentVersion = pkg.version || '1.0.1';
const nextVersion = explicitVersion
  ? (() => {
      const p = parseSemVer(explicitVersion);
      return `${p.major}.${p.minor}.${p.patch}`;
    })()
  : bumpPatch(currentVersion);

const nextTag = `v${nextVersion}`;
const versionCode = toAndroidVersionCode(nextVersion);

if (pkg.version !== nextVersion) {
  pkg.version = nextVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
}

if (fs.existsSync(changelogPath)) {
  const changelog = fs.readFileSync(changelogPath, 'utf8');
  if (!changelog.includes(`## [${nextVersion}]`)) {
    const today = new Date().toISOString().slice(0, 10);
    const entry = [
      `## [${nextVersion}] — ${today}`,
      '',
      `Automated Android APK build release (${nextTag}).`,
      '',
      '### Release',
      `- Version: ${nextVersion}`,
      `- Tag: ${nextTag}`,
      `- Android versionCode: ${versionCode}`,
      '',
    ].join('\n');

    const lines = changelog.split('\n');
    const headerIdx = lines.findIndex((l) => l.startsWith('# '));
    if (headerIdx !== -1) {
      const before = lines.slice(0, headerIdx + 1).join('\n');
      const after = lines.slice(headerIdx + 1).join('\n').replace(/^\n+/, '');
      fs.writeFileSync(changelogPath, `${before}\n\n${entry}\n${after}`.trimEnd() + '\n', 'utf8');
    }
  }
}

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `version=${nextVersion}\ntag=${nextTag}\nversion_code=${versionCode}\nchanged=${currentVersion !== nextVersion}\n`,
    'utf8',
  );
}

console.log(`Version prepared: ${currentVersion} -> ${nextVersion} (tag=${nextTag}, versionCode=${versionCode})`);
