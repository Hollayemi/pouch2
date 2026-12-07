import type { User } from "../../domain/types";

export type KycIdType = "BVN" | "NIN";

export type SubmitKycRequest = {
  idType: KycIdType;
  idNumber: string;
};

export type SubmitKycResponse = {
  verified: boolean;
  /** Why verification failed, safe to show to the user. */
  reason?: string;
  user: User;
};
