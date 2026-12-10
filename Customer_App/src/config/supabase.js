import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://fmojdwtqcdltgyxaogvn.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_E8rsddi_-jiOrVGm-_o6Rg_Ye_aQcxz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
