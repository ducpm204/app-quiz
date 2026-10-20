import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const REQUIRED = ['/auth/profile', '/refresh', 'quiz_zh_token'];
const FORBIDDEN = ['quiz_zh_smoke', 'QuizSmoke123!', 'hatsukai123', 'demo@hatsukai.app'];

export function checkBundle(text) {
  return [
    ...REQUIRED.filter((value) => !text.includes(value)).map(
      (value) => `Missing application marker: ${value}`,
    ),
    ...FORBIDDEN.filter((value) => text.includes(value)).map((value) => `Test/demo data found: ${value}`),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let checked = 0;
  let failed = false;
  const root = process.argv[2] ?? 'dist';
  for (const platform of ['android', 'ios', 'web']) {
    const dir = join(root, '_expo', 'static', 'js', platform);
    let files;
    try {
      files = readdirSync(dir).filter((file) => /\.(js|hbc)$/.test(file));
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    for (const file of files) {
      const problems = checkBundle(readFileSync(join(dir, file), 'latin1'));
      checked++;
      if (problems.length) {
        failed = true;
        console.error(`${platform}/${file}:\n${problems.join('\n')}`);
      } else console.log(`[bundle] ${platform}/${file}: OK`);
    }
  }
  if (!checked) {
    failed = true;
    console.error(`No exported bundles found in ${root}. Run npm run build:bundles first.`);
  }
  if (failed) process.exitCode = 1;
}
