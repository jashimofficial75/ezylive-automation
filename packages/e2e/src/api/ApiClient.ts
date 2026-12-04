import type { APIRequestContext } from '@playwright/test';

/** Thin wrapper over the proxied /api/* surface, for mixing API checks into UI tests. */
export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  /** Returns the signed-in user for the request context's session cookie, or null if signed out. */
  /** Deletes a room (broadcast) the signed-in user owns; used by the `createdRooms` cleanup fixture. */
  async deleteRoom(id: string) {
    const res = await this.request.delete(`/api/studios/rooms/${encodeURIComponent(id)}`);
    return res.status();
  }

  async me() {
    const res = await this.request.get('/api/auth/me');
    if (res.status() === 401) return null;
    if (!res.ok()) throw new Error(`GET /api/auth/me -> ${res.status()}`);
    return res.json();
  }

  async plans() {
    const res = await this.request.get('/api/plans');
    if (!res.ok()) throw new Error(`GET /api/plans -> ${res.status()}`);
    return res.json();
  }
}
