import { waitUntil } from '@vercel/functions';

/**
 * Lets work (mostly email) finish after the response has gone out. On Vercel this keeps the
 * function alive until it is done; on an ordinary server it changes nothing.
 */
export function background(work: Promise<unknown>): void {
  waitUntil(work);
}
