import type { User } from "../../domain/types";

export type { User };

export type LoginRequest = {
  /** Email address or phone number. */
  identifier: string;
  password: string;
};

export type RegisterRequest = {
  fullName: string;
  email: string;
  /** Formatted for display, e.g. "+234 801 234 5678". */
  phone: string;
  password: string;
};

/** Registering sends a one-time code to `contact`. The account exists only once the code is verified. */
export type RegisterResponse = {
  contact: string;
  expiresInSeconds: number;
};

export type OtpPurpose = "signup" | "reset";

export type VerifyOtpRequest = {
  purpose: OtpPurpose;
  contact: string;
  /** Six digits. */
  code: string;
};

/** What the backend's login and signup-verification endpoints return inside `data`. */
export type AuthPayload = {
  user: User;
  accessToken: string;
};

/** `auth` is present for a signup code (the user is now signed in), absent for a password-reset code. */
export type VerifyOtpResponse = {
  verified: boolean;
  auth?: AuthPayload;
};

export type ResendOtpRequest = {
  purpose: OtpPurpose;
  contact: string;
};

export type ForgotPasswordRequest = {
  email: string;
};
