import { json } from '@sveltejs/kit';
import { desc, sql } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const [[counts], [lastSync]] = await Promise.all([
		db.execute<{
			teams: number;
			games: number;
			finals: number;
			finals_with_video: number;
			videos: number;
		}>(sql`
			select
				(select count(*)::int from team) as teams,
				(select count(*)::int from game) as games,
				(select count(*)::int from game where status = 'final' and season_type > 1) as finals,
				(select count(*)::int from game g where g.status = 'final' and g.season_type > 1
					and exists (select 1 from video v where v.game_id = g.id and v.kind = 'full')) as finals_with_video,
				(select count(*)::int from video) as videos
		`).then((r) => r.rows),
		db.select().from(schema.syncRun).orderBy(desc(schema.syncRun.startedAt)).limit(1)
	]);
	const share = counts.finals ? counts.finals_with_video / counts.finals : null;
	return json({ ...counts, finalsWithVideoShare: share, lastSync: lastSync ?? null });
};
