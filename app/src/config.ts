/** App-wide settings. Change these without touching the code. */
export const CONFIG = {
  appName: 'SL Science Lab',
  /**
   * Subscriptions master switch. false (v1): every lab is free, no Subscribe tab, no paywall.
   * When the app is connected to a backend, the backend's setting (GET /api/config) overrides this,
   * so subscriptions can be switched on at rollout without a new app build.
   */
  subscriptionsEnabled: (import.meta.env.VITE_SUBSCRIPTIONS_ENABLED as string | undefined) === 'true',
  /** Labs anyone can open without a subscription (only matters when subscriptions are on). */
  freeLabs: ['p03', 'p04', 'p19', 'et03'],
  /**
   * TEMPORARY, until the backend is deployed: each new sign-in name is also sent to this Google Form
   * ("Chem Lab sign-ins", owned by the app owner), so the owner can see who uses the app in the form's Responses.
   * Set to null to switch it off. Remove once the backend counts users.
   */
  signInForm: {
    action: 'https://docs.google.com/forms/d/e/1FAIpQLSd8kllks0Hp2NAXeih00pWnBdGxwOoKOHcFyuU3_PjW_fy3nw/formResponse',
    field: 'entry.666720951',
  } as { action: string; field: string } | null,
  /** Backend base URL, e.g. https://api.example.lk. Empty means offline demo mode (no real payments). */
  apiBase: (import.meta.env.VITE_API_BASE as string | undefined) ?? '',
  plans: [
    { id: 'monthly', name: 'Monthly', price: null as string | null, note: 'Every lab, cancel any time' },
    { id: 'yearly', name: 'Full Advanced Level year', price: null as string | null, note: 'Every lab for 12 months' },
  ],
};
