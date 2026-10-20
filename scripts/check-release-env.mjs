import { pathToFileURL } from 'node:url';

export function validateReleaseEnv(env) {
  const problems = [];
  const value = (env.EXPO_PUBLIC_API_URL ?? '').trim();
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') problems.push('EXPO_PUBLIC_API_URL must use HTTPS.');
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (
      /^(localhost$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]$)/.test(host) ||
      /\.(local|test)$/.test(host)
    ) {
      problems.push('EXPO_PUBLIC_API_URL must not point to a local development server.');
    }
    if (!/\/api\/v1\/?$/.test(url.pathname)) problems.push('EXPO_PUBLIC_API_URL must include /api/v1.');
    if (url.username || url.password || url.search || url.hash)
      problems.push('The API URL must not contain credentials, query parameters or a fragment.');
  } catch {
    problems.push('Set EXPO_PUBLIC_API_URL to an absolute production API URL.');
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const production =
    ['production', 'production-apk'].includes(process.env.EAS_BUILD_PROFILE) ||
    process.argv.includes('--production');
  if (production) {
    const problems = validateReleaseEnv(process.env);
    if (problems.length) {
      console.error(
        '[release-env] Production configuration is incomplete:\n' +
          problems.map((problem) => `  - ${problem}`).join('\n'),
      );
      process.exitCode = 1;
    } else console.log('[release-env] production configuration OK');
  } else console.log('[release-env] local/development profile: skipped');
}
