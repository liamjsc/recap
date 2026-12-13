import { sql } from 'drizzle-orm';
import { ESPN, parseTeams } from '$lib/espn';
import { db, schema } from './db';

async function getJson(url: string): Promise<unknown> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${res.status} from ${url}`);
	return res.json();
}

/** Upserts the 30 teams from ESPN. Idempotent. */
export async function syncTeams(): Promise<number> {
	const teams = parseTeams(await getJson(`${ESPN}/teams?limit=50`));
	await db
		.insert(schema.team)
		.values(teams)
		.onConflictDoUpdate({
			target: schema.team.id,
			set: {
				abbr: sql`excluded.abbr`,
				name: sql`excluded.name`,
				location: sql`excluded.location`,
				fullName: sql`excluded.full_name`,
				conference: sql`excluded.conference`,
				division: sql`excluded.division`,
				color: sql`excluded.color`,
				altColor: sql`excluded.alt_color`,
				logoUrl: sql`excluded.logo_url`
			}
		});
	return teams.length;
}
