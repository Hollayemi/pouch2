import { useRouter } from 'expo-router';
import { ACTIVATION_FEE_KOBO } from '../domain/config';
import { pouchBalances } from '../domain/ledger';
import { usePouchStore } from '../context/PouchStore';

/**
 * Entry points into the money flows, with the PRD's gates applied in one place:
 * KYC before any deposit, a Pouch to deposit into, a verified payout account and unscheduled money to allocate.
 */
export function useFlows() {
  const router = useRouter();
  const { state, isKycVerified } = usePouchStore();

  const startDeposit = (pouchId?: string) => {
    if (!isKycVerified) return router.push('/kyc');
    if (state.pouches.length === 0) return router.push('/pouches/create');
    if (pouchId) return router.push({ pathname: '/pouches/[id]/deposit', params: { id: pouchId } });
    if (state.pouches.length === 1) return router.push({ pathname: '/pouches/[id]/deposit', params: { id: state.pouches[0].id } });
    return router.push({ pathname: '/pick-pouch', params: { next: 'deposit' } });
  };

  const startAllocation = (pouchId?: string) => {
    if (!isKycVerified) return router.push('/kyc');
    if (!state.bankAccounts.some((b) => b.verificationStatus === 'verified')) return router.push('/bank/add');
    const fundable = state.pouches.filter((p) => pouchBalances(state, p.id).unscheduledKobo > ACTIVATION_FEE_KOBO);
    const target = pouchId ?? (fundable.length === 1 ? fundable[0].id : undefined);
    if (target) return router.push({ pathname: '/pouches/[id]/allocate', params: { id: target } });
    if (state.pouches.length === 0) return router.push('/pouches/create');
    return router.push({ pathname: '/pick-pouch', params: { next: 'allocate' } });
  };

  return { startDeposit, startAllocation };
}
