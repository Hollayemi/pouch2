import type { BankAccount } from "../../domain/types";
import type { Bank } from "../../domain/providers";

export type { Bank, BankAccount };

export type ResolveAccountRequest = {
  bankCode: string;
  accountNumber: string;
};

export type ResolveAccountResponse = {
  accountName: string;
  /** Whether the name matches the user's verified identity. Only matching accounts can be added. */
  matchesProfile: boolean;
};

export type AddBankAccountRequest = {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
};
