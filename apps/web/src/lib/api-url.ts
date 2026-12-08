/**
 * The API's address for calls made on the server. On Vercel the service binding sets API_URL;
 * locally it comes from .env. Read at call time, because bindings do not exist during the build.
 */
export const apiUrl = (path: string) => `${(process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "")}${path}`;
