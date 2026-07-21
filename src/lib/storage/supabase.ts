"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { KeyValueTable } from "./repository";
import { TableSessionRepository, type SessionRepository } from "./repository";

const TABLE = "meeting_sessions";

/** Thin Supabase adapter for the KeyValueTable contract (schema: supabase/migrations). */
export class SupabaseTable implements KeyValueTable {
  constructor(private client: SupabaseClient) {}

  async upsert(id: string, data: unknown): Promise<void> {
    const { error } = await this.client
      .from(TABLE)
      .upsert({ id, data, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  }

  async get(id: string): Promise<unknown | null> {
    const { data, error } = await this.client.from(TABLE).select("data").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.data ?? null;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.client.from(TABLE).delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async list(): Promise<{ id: string; updatedAt: string }[]> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("id, updated_at")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({ id: r.id as string, updatedAt: r.updated_at as string }));
  }
}

let cached: SessionRepository | null | undefined;

/** Returns a cloud repository when Supabase env vars are configured, else null. */
export function getCloudRepository(): SessionRepository | null {
  if (cached !== undefined) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    cached = null;
    return null;
  }
  cached = new TableSessionRepository(new SupabaseTable(createClient(url, key)));
  return cached;
}
