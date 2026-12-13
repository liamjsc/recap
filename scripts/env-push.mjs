import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Copies the .env values whose keys .env.example lists to Vercel production through stdin, so
// no value reaches argv or the terminal and local-only keys such as CONSOLE_PASSWORD stay local.
// KEY=value arguments override .env, e.g. the production BETTER_AUTH_URL.
const overrides = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const at = arg.indexOf('=');
		if (at < 1) throw new Error(`Expected KEY=value, got ${arg}`);
		return [arg.slice(0, at), arg.slice(at + 1)];
	})
);
const local = { ...parseEnv(readFileSync('.env', 'utf8')), ...overrides };
const keys = Object.keys(parseEnv(readFileSync('.env.example', 'utf8')));
const missing = keys.filter((key) => !local[key]);
if (missing.length) throw new Error(`.env has no value for ${missing.join(', ')}`);

let failed = false;
for (const key of keys) {
	const run = spawnSync('vercel', ['env', 'add', key, 'production', '--force', '--yes'], {
		input: local[key],
		encoding: 'utf8'
	});
	failed ||= run.status !== 0;
	console.log(`${run.status === 0 ? 'set' : 'FAILED'} ${key}`);
	if (run.status !== 0) console.error(run.stderr.split('\n').slice(-4).join('\n'));
}
process.exit(failed ? 1 : 0);
