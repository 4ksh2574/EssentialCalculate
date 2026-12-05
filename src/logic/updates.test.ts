import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkForAppUpdate,
  compareSemVer,
  formatBytes,
  isAllowedDownloadUrl,
  normalizeGitHubRepo,
  selectApkAsset,
} from './updates';

test('compareSemVer orders patch, minor, and major releases accurately', () => {
  assert.equal(compareSemVer('1.0.2', '1.0.0'), 1);
  assert.equal(compareSemVer('v1.0.10', '1.0.2'), 1);
  assert.equal(compareSemVer('v1.0.2', '1.0.2'), 0);
  assert.equal(compareSemVer('1.0.1', '1.0.2'), -1);
  assert.equal(compareSemVer('1.1.0', '1.0.99'), 1);
});

test('normalizeGitHubRepo accepts owner/repo and GitHub URLs while rejecting unsafe inputs', () => {
  assert.equal(normalizeGitHubRepo('alphax/essential-calculate'), 'alphax/essential-calculate');
  assert.equal(
    normalizeGitHubRepo('https://github.com/alphax/essential-calculate/releases'),
    'alphax/essential-calculate',
  );
  assert.equal(
    normalizeGitHubRepo('https://github.com/alphax/essential-calculate.git'),
    'alphax/essential-calculate',
  );
  assert.equal(normalizeGitHubRepo('onlyowner'), null);
  assert.equal(normalizeGitHubRepo('../evil'), null);
  assert.equal(normalizeGitHubRepo('javascript:alert(1)/repo'), null);
  assert.equal(normalizeGitHubRepo(''), null);
});

test('isAllowedDownloadUrl only permits HTTPS GitHub release origins', () => {
  assert.equal(
    isAllowedDownloadUrl(
      'https://github.com/alphax/essential/releases/download/v1.0.3/EssentialCalculate-v1.0.3.apk',
    ),
    true,
  );
  assert.equal(
    isAllowedDownloadUrl('https://objects.githubusercontent.com/github-production-release-asset/foo.apk'),
    true,
  );
  assert.equal(
    isAllowedDownloadUrl('http://github.com/alphax/essential/releases/download/v1.0.3/app.apk'),
    false,
  );
  assert.equal(isAllowedDownloadUrl('https://evil.example.com/malware.apk'), false);
  assert.equal(isAllowedDownloadUrl('javascript:alert(1)'), false);
});

test('selectApkAsset prefers EssentialCalculate APK asset with valid HTTPS URL', () => {
  const picked = selectApkAsset([
    {
      name: 'notes.txt',
      browser_download_url: 'https://github.com/a/b/releases/download/v1.0.3/notes.txt',
    },
    {
      name: 'EssentialCalculate-v1.0.3.apk',
      browser_download_url:
        'https://github.com/a/b/releases/download/v1.0.3/EssentialCalculate-v1.0.3.apk',
      size: 6200000,
    },
  ]);
  assert.equal(picked?.name, 'EssentialCalculate-v1.0.3.apk');
  assert.equal(formatBytes(6200000), '5.9 MB');
});

test('checkForAppUpdate detects newer version and APK asset from GitHub Releases API', async () => {
  const mockFetch: typeof fetch = async (input) => {
    assert.equal(
      String(input),
      'https://api.github.com/repos/alphax/essentialcalculate/releases/latest',
    );
    return new Response(
      JSON.stringify({
        tag_name: 'v1.0.3',
        name: 'EssentialCalculate v1.0.3',
        body: 'Persistent APK signing & equation graphing.',
        published_at: '2026-12-05T12:00:00Z',
        html_url: 'https://github.com/alphax/essentialcalculate/releases/tag/v1.0.3',
        assets: [
          {
            name: 'EssentialCalculate-v1.0.3.apk',
            browser_download_url:
              'https://github.com/alphax/essentialcalculate/releases/download/v1.0.3/EssentialCalculate-v1.0.3.apk',
            size: 5400000,
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  const res = await checkForAppUpdate({
    currentVersion: '1.0.2',
    repoInput: 'alphax/essentialcalculate',
    fetchImpl: mockFetch,
  });

  assert.equal(res.status, 'update-available');
  if (res.status === 'update-available') {
    assert.equal(res.release.version, '1.0.3');
    assert.equal(res.release.isDirectApk, true);
    assert.equal(res.release.assetName, 'EssentialCalculate-v1.0.3.apk');
  }
});

test('checkForAppUpdate reports up-to-date when installed version matches latest tag', async () => {
  const mockFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        tag_name: 'v1.0.2',
        html_url: 'https://github.com/alphax/essentialcalculate/releases/tag/v1.0.2',
        assets: [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );

  const res = await checkForAppUpdate({
    currentVersion: '1.0.2',
    repoInput: 'alphax/essentialcalculate',
    fetchImpl: mockFetch,
  });
  assert.equal(res.status, 'up-to-date');
});

test('checkForAppUpdate handles missing repo and 404 releases cleanly', async () => {
  const noRepo = await checkForAppUpdate({ currentVersion: '1.0.2', repoInput: '' });
  assert.equal(noRepo.status, 'no-repo');

  const noRel = await checkForAppUpdate({
    currentVersion: '1.0.2',
    repoInput: 'alphax/essentialcalculate',
    fetchImpl: async () => new Response('Not Found', { status: 404 }),
  });
  assert.equal(noRel.status, 'no-releases');
});
