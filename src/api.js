// src/api.js

// fragments microservice API to use, defaults to localhost:8080 if not set in env
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080';

/**
 * Given an authenticated user, request all fragments for this user from the
 * fragments microservice (currently only running locally). We expect a user
 * to have an `id_token` attached, so we can send that along with the request.
 */
export async function getUserFragments(user) {
    console.log('Requesting user fragments data...');
    try {
        const fragmentsUrl = new URL('/v1/fragments', apiUrl);
        const res = await fetch(fragmentsUrl, {
            headers: {
                Authorization: `Bearer ${user.id_token}`,
            },
        });
        if (!res.ok) {
            throw new Error(`${res.status} ${res.statusText}`);
        }
        const data = await res.json();
        console.log('Successfully got user fragments data', { data });
        return data;
    } catch (err) {
        console.error('Unable to call GET /v1/fragment', { err });
    }
}