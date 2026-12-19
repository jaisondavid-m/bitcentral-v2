const rawDisabledAds = import.meta.env.VITE_DISABLED_ADS;

// Ads are disabled by default unless VITE_DISABLED_ADS is explicitly set to "false"
export const ARE_ADS_DISABLED =
  rawDisabledAds === undefined || rawDisabledAds === ""
    ? true
    : !["false", "0", "no"].includes(String(rawDisabledAds).trim().toLowerCase());
