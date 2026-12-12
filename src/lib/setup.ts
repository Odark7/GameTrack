export type SetupStatus = {
  supabase: boolean;
  igdb: boolean;
  appUrl: boolean;
};

export function getSetupStatus(): SetupStatus {
  return {
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    igdb: Boolean(process.env.IGDB_CLIENT_ID && process.env.IGDB_CLIENT_SECRET),
    appUrl: Boolean(process.env.NEXT_PUBLIC_APP_URL),
  };
}

export function isSetupComplete() {
  const s = getSetupStatus();
  return s.supabase && s.igdb;
}
