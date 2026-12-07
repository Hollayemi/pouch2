import { useRouter } from 'expo-router';
import { ACTIVATION_FEE_KOBO } from '../domain/config';
import { pouchBalances } from '../domain/ledger';
import { usePouchStore } from '../context/PouchStore';

/**
 * Entry points into the money flows, with the gates applied in one place. Money moves in one direction:
 * a deposit funds the Pouch, the Pouch is allocated to a pocket, and a pocket releases to the bank on a schedule.
 */
export function useFlows() {
  const router = useRouter();
  const { state, isKycVerified } = usePouchStore();

  /** Add money to the Pouch. Deposits never name a pocket. */
  const startDeposit = () => {
    if (!isKycVerified) return router.push('/kyc');
    return router.push('/deposit');
  };

  /** Allocate money from the Pouch to a pocket. Needs a pocket to receive it. */
  const startFunding = (pocketId?: string) => {
    if (!isKycVerified) return router.push('/kyc');
    if (state.pouches.length === 0) return router.push('/pouches/create');
    return router.push(pocketId ? { pathname: '/fund-pocket', params: { pocketId } } : '/fund-pocket');
  };

  /** Schedule a pocket's money to be released to the bank. */
  const startSchedule = (pocketId?: string) => {
    if (!isKycVerified) return router.push('/kyc');
    if (!state.bankAccounts.some((b) => b.verificationStatus === 'verified')) return router.push('/bank/add');
    if (state.pouches.length === 0) return router.push('/pouches/create');
    const fundable = state.pouches.filter((p) => pouchBalances(state, p.id).unscheduledKobo > ACTIVATION_FEE_KOBO);
    const target = pocketId ?? (fundable.length === 1 ? fundable[0].id : undefined);
    if (target) return router.push({ pathname: '/pouches/[id]/allocate', params: { id: target } });
    return router.push('/pick-pouch');
  };

  return { startDeposit, startFunding, startSchedule };
}
