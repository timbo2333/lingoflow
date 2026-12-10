(function() {
  "use strict";

  // This file is intentionally public. It may contain only browser-safe
  // Supabase connection details. Never add a secret/service-role key,
  // database password, access token, refresh token, or user credential.
  window.LingoFlowSupabaseConfig = Object.freeze({
    publicContentEnabled: true,
    projectUrl: "https://yebabpjplbgidzwpjhoy.supabase.co",
    publishableKey: "sb_publishable_sxcyPm2JaPMKQ1fihoy_pA_lnGiTXL_"
  });
  // Browser SDK URL/integrity are pinned privately in supabase-auth-service.js.
})();
