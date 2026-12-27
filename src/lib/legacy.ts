/** Reads what the first version (Velocity) left in the browser, so nobody loses their points. */

export interface OldBackup {
  session?: { name?: string; goals?: string; passcode?: string };
  stats?: { rankPoints?: number };
  tasks?: { id: string; title: string; description?: string; status?: string; workstationUrl?: string }[];
}

function unscramble(raw: string, secret = "VELOCITY_SECURE_METRICS_VECTOR_5892"): string {
  if (!raw.startsWith("encv1:")) return raw;
  const seed = secret + "_velocity_cbc_vault_v1";
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = (h << 5) + h + seed.charCodeAt(i);
  const key = Array.from({ length: 16 }, (_, i) => ((h >> ((i % 4) * 8)) & 0xff) ^ (seed.charCodeAt(i % seed.length) * (i + 13)));
  const text = decodeURIComponent(atob(raw.slice(6)));
  let out = "";
  for (let i = 0; i < text.length; i++) out += String.fromCharCode((text.charCodeAt(i) - (i % 7)) ^ key[i % 16]);
  return JSON.parse(out).payload;
}

export function readOldMoti(): OldBackup | null {
  const read = (key: string, secret?: string) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(unscramble(raw, secret)) : undefined;
    } catch {
      return undefined;
    }
  };
  const session = read("velocity_session");
  if (!session?.name) return null;
  const user = String(session.name).trim().toLowerCase();
  return {
    session,
    stats: read(`velocity_stats_${user}`, session.passcode) ?? read("velocity_stats", session.passcode),
    tasks: read(`velocity_tasks_${user}`, session.passcode) ?? read("velocity_tasks", session.passcode),
  };
}
