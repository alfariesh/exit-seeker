// The app's icons and the Hugeicons Pro "stroke-sharp" file each one comes from (D-026).
// Only names live in the repository: the SVG data is Pro content and may not be published, so
// scripts/build-icons.mjs reads it from the owner's licensed copy into icon-data.generated.ts (git-ignored).
export const iconFiles = {
  activity: 'business/activity-01',
  bell: 'alert/notification-01',
  checkCircle: 'check/checkmark-circle-02',
  chevronRight: 'arrows/arrow-right-01',
  clock: 'date-time/clock-01',
  close: 'add-remove/cancel-01',
  error: 'alert/alert-circle',
  externalLink: 'link-unlink/link-square-02',
  freeze: 'weather/snow',
  info: 'alert/information-circle',
  link: 'link-unlink/link-01',
  liquidity: 'editing/droplet',
  lock: 'security/lock',
  logout: 'login-logout/logout-01',
  money: 'business/money-01',
  palette: 'education/paint-board',
  refresh: 'editing/refresh',
  sampleWallets: 'editing/wallet-cards',
  server: 'programming/server-stack-01',
  settings: 'settings/settings-01',
  swapVertical: 'arrows/arrow-up-down',
  tools: 'settings/wrench-01',
  trendDown: 'business/chart-down',
  users: 'users/user-group',
  viewOff: 'editing/view-off',
  wallet: 'business/wallet-01',
  warning: 'alert/alert-02',
} as const

export type IconName = keyof typeof iconFiles
