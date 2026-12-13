import { asc } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	teams: await db.select().from(schema.team).orderBy(asc(schema.team.fullName))
});
