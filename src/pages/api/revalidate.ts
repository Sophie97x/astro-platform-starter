import type { APIRoute } from 'astro';
import { purgeCache } from '@netlify/functions';
import { cacheDemoTags, isSameOriginDemoRequest } from '../../utils';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
    if (!isSameOriginDemoRequest(request)) {
        return Response.json({ error: 'Cache purges are available only in the local demo.' }, { status: 403 });
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: 'Expected JSON with a tags array.' }, { status: 400 });
    }
    const tags = (body as { tags?: unknown } | null)?.tags;
    if (
        !Array.isArray(tags) || tags.length < 1 || tags.length > cacheDemoTags.length ||
        !tags.every((tag) => cacheDemoTags.includes(tag))
    ) {
        return Response.json({ error: 'Expected one or more demo cache tags.' }, { status: 400 });
    }

    await purgeCache({ tags });
    return Response.json({ invalidated: tags });
};
