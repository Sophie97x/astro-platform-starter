import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';
import { isSameOriginDemoRequest, uploadDisabled } from '../../utils';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
    if (uploadDisabled || !isSameOriginDemoRequest(request)) {
        return Response.json({ error: 'Uploads are available only in the local demo.' }, { status: 403 });
    }

    let parameters: Record<string, unknown>;
    try {
        parameters = await request.json();
    } catch {
        return Response.json({ error: 'Expected JSON shape parameters.' }, { status: 400 });
    }
    if (!parameters || typeof parameters !== 'object') {
        return Response.json({ error: 'Expected JSON shape parameters.' }, { status: 400 });
    }
    const { name, seed, size, edges, growth, colors } = parameters;
    const integerInRange = (value: unknown, min: number, max: number) => (
        typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    );
    if (
        typeof name !== 'string' || !/^[a-z0-9][a-z0-9 _-]{0,79}$/i.test(name) ||
        !integerInRange(seed, 0, 999999) || !integerInRange(size, 1, 512) ||
        !integerInRange(edges, 3, 20) || !integerInRange(growth, 2, 9) ||
        !Array.isArray(colors) || colors.length !== 2 ||
        !colors.every((color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))
    ) {
        return Response.json({ error: 'Invalid shape parameters.' }, { status: 400 });
    }

    const blobStore = getStore('shapes');
    const result = await blobStore.setJSON(name, { name, seed, size, edges, growth, colors }, { onlyIfNew: true });
    if (!result.modified) {
        return Response.json({ error: 'A shape with this name already exists.' }, { status: 409 });
    }
    return Response.json({ message: `Stored shape "${name}"` });
};

export const GET: APIRoute = async ({ request }) => {
    try {
        const blobStore = getStore({ name: 'shapes', consistency: 'strong' });
        const data = await blobStore.list();
        const keys = data.blobs.map(({ key }) => key);
        return new Response(
            JSON.stringify({
                keys
            })
        );
    } catch (e) {
        console.error(e);
        return new Response(
            JSON.stringify({
                keys: [],
                error: 'Failed listing blobs'
            })
        );
    }
};
