
/* =========================================
   MAS
   CENTRAL DATABASE CONNECTION
   Supabase JavaScript Client
========================================= */

/* Use two independent ESM CDNs so one blocked host cannot freeze startup. */
async function loadSupabaseSDK() {
  const sources = [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
    "https://esm.sh/@supabase/supabase-js@2"
  ];

  let lastError;

  for (const source of sources) {
    try {
      const loaded = await Promise.race([
        import(source),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Supabase SDK CDN timeout")), 6500)
        )
      ]);

      if (typeof loaded.createClient === "function") {
        return loaded.createClient;
      }
      throw new Error("Supabase SDK did not expose createClient");
    } catch (error) {
      lastError = error;
      console.warn("MAS SDK source unavailable:", source, error);
    }
  }

  throw lastError || new Error("Unable to load Supabase SDK");
}

const createClient = await loadSupabaseSDK();

/* -----------------------------------------
   DATABASE CONFIGURATION
----------------------------------------- */

const SUPABASE_URL =
  "https://gjtgvczvclfwvlvcquxh.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_4DVTUZ-xTlqU2GpFvpb7lw_g-Kxomd4";

/* -----------------------------------------
   CREATE DATABASE CLIENT
----------------------------------------- */

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    },

    global: {
      headers: {
        "X-Client-Info": "mas-social-web"
      }
    },

    db: {
      schema: "public"
    }
  }
);

/* -----------------------------------------
   CONNECTION HELPERS
----------------------------------------- */

export async function checkDatabaseConnection() {
  try {
    const { error } = await supabase
      .from("profiles")
      .select("id")
      .limit(1);

    if (error) throw error;

    return {
      connected: true,
      message: "Database connection successful"
    };

  } catch (error) {
    console.error(
      "MAS DATABASE ERROR:",
      error
    );

    return {
      connected: false,
      message: error.message
    };
  }
}

/* -----------------------------------------
   CURRENT USER
----------------------------------------- */

export async function getCurrentUser() {
  const { data, error } =
    await supabase.auth.getUser();

  if (error) {
    return null;
  }

  return data.user || null;
}

/* -----------------------------------------
   CURRENT SESSION
----------------------------------------- */

export async function getCurrentSession() {
  const { data, error } =
    await supabase.auth.getSession();

  if (error) {
    console.error(error);
    return null;
  }

  return data.session || null;
}

/* -----------------------------------------
   AUTH STATE LISTENER
----------------------------------------- */

export function listenToAuthChanges(callback) {
  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange(
    (event, session) => {
      callback(event, session);
    }
  );

  return subscription;
}

/* -----------------------------------------
   DATABASE STATUS
----------------------------------------- */

console.info(
  "MAS DATABASE CLIENT INITIALIZED"
);
