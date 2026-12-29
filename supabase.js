
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://kepssuyufhbbftbbvfgm.supabase.co";

const SUPABASE_KEY = "sb_publishable_HLFYsUwQSlItXjzUTqi4fg_61gtk8Bt";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
