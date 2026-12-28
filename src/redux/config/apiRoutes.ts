/**
 * Every backend path in one place.
 * These are best guesses: change them to match your NestJS controllers. The demo-mode mock backend
 * (../mock) serves exactly these paths, so a change here moves both.
 */
export const API_ROUTES = {
  auth: {
    login: "/auth/login",
    register: "/auth/register",
    verifyOtp: "/auth/otp/verify",
    resendOtp: "/auth/otp/resend",
    forgotPassword: "/auth/forgot-password",
  },
  users: {
    me: "/users/me",
  },
  kyc: {
    identity: "/kyc/identity",
  },
  bank: {
    banks: "/banks",
    accounts: "/bank-accounts",
    resolve: "/bank-accounts/resolve",
  },
  /** Home page, in one call. */
  overview: {
    summary: "/overview",
  },
  /** The Pouch: deposits land here, pockets are funded from here. */
  pouch: {
    balance: "/pouch",
    deposits: "/pouch/deposits",
    deposit: (id: string) => `/pouch/deposits/${id}`,
    fundPocket: "/pouch/allocate",
  },
  pockets: {
    list: "/pockets",
    create: "/pockets",
    detail: (id: string) => `/pockets/${id}`,
  },
  schedules: {
    list: "/schedules",
    preview: "/schedules/preview",
    create: "/schedules",
    detail: (id: string) => `/schedules/${id}`,
  },
  refunds: {
    list: "/refunds",
    create: "/refunds",
    eligibility: "/refunds/eligibility",
    detail: (id: string) => `/refunds/${id}`,
  },
  transactions: {
    list: "/transactions",
    detail: (ref: string) => `/transactions/${ref}`,
  },
  notifications: {
    list: "/notifications",
    read: (id: string) => `/notifications/${id}/read`,
    readAll: "/notifications/read-all",
  },
  /** Prototype-only. Served by the mock backend in demo mode. */
  dev: {
    state: "/dev/state",
    advance: "/dev/advance",
    reset: "/dev/reset",
    failNextPayout: "/dev/fail-next-payout",
    reviewRefund: (id: string) => `/dev/refunds/${id}/review`,
    depositWebhook: (id: string) => `/dev/deposits/${id}/webhook`,
  },
} as const;
