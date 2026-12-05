/**
 * Stand-in for the regulated financial partner (PRD D-01). The real KYC, bank-name lookup and payment
 * calls will replace these functions; nothing else in the app talks to a provider, so the swap is local.
 * Behaviour is deterministic so each path can be tested by hand.
 */

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type Bank = { code: string; name: string };

export const NIGERIAN_BANKS: Bank[] = [
  { code: '044', name: 'Access Bank' },
  { code: '058', name: 'GTBank' },
  { code: '011', name: 'First Bank' },
  { code: '033', name: 'UBA' },
  { code: '057', name: 'Zenith Bank' },
  { code: '070', name: 'Fidelity Bank' },
  { code: '232', name: 'Sterling Bank' },
  { code: '221', name: 'Stanbic IBTC' },
  { code: '032', name: 'Union Bank' },
  { code: '035', name: 'Wema Bank' },
  { code: '214', name: 'FCMB' },
  { code: '050', name: 'Ecobank' },
  { code: '076', name: 'Polaris Bank' },
  { code: '101', name: 'Providus Bank' },
  { code: '50211', name: 'Kuda' },
  { code: '50515', name: 'Moniepoint' },
  { code: '999992', name: 'OPay' },
  { code: '999991', name: 'PalmPay' },
];

export const mockProvider = {
  /** An ID number starting with 0 is rejected, so the failure path can be tried. */
  async verifyIdentity(input: { idType: 'BVN' | 'NIN'; idNumber: string }): Promise<{ verified: boolean; reason?: string }> {
    await wait(1800);
    if (input.idNumber.startsWith('0')) {
      return { verified: false, reason: `We could not match this ${input.idType} to the details on your account. Check the number and try again.` };
    }
    return { verified: true };
  },

  /** An account number ending in an even digit belongs to the user; an odd digit belongs to someone else. */
  async resolveAccount(input: { accountNumber: string; fullName: string }): Promise<{ accountName: string }> {
    await wait(900);
    const lastDigit = Number(input.accountNumber.slice(-1));
    if (lastDigit % 2 === 0) {
      const parts = input.fullName.toUpperCase().split(/\s+/).filter(Boolean);
      return { accountName: [...parts].reverse().join(' ') };
    }
    return { accountName: 'CHIDINMA OKORO' };
  },
};
