import { useRouter } from 'expo-router';
import { ACTIVATION_FEE_KOBO } from '../domain/config';
import { useGetOverviewQuery } from '../redux/slices/overviewApi';
import { useListPocketsQuery } from '../redux/slices/pocketsApi';

/**
 * Entry points into the money flows, with the gates applied in one place. Money moves in one direction:
 * a deposit funds the Pouch, the Pouch is allocated to a pocket, and a pocket releases to the bank on a schedule.
 */
export function useFlows() {
  const router = useRouter();
  // Both are cached by the screens that show them, so reading them here costs no extra request.
  const overview = useGetOverviewQuery().data?.data;
  const pockets = useListPocketsQuery().data?.data.pockets ?? [];
  const isKycVerified = overview?.user.kycStatus === 'verified';
  const hasVerifiedBank = overview?.hasVerifiedBank ?? false;

  /** Add money to the Pouch. Deposits never name a pocket. */
  const startDeposit = () => {
    if (!isKycVerified) return router.push('/kyc');
    return router.push('/deposit');
  };

  /** Allocate money from the Pouch to a pocket. Needs a pocket to receive it. */
  const startFunding = (pocketId?: string) => {
    if (!isKycVerified) return router.push('/kyc');
    if (pockets.length === 0) return router.push('/pouches/create');
    return router.push(pocketId ? { pathname: '/fund-pocket', params: { pocketId } } : '/fund-pocket');
  };

  /** Schedule a pocket's money to be released to the bank. */
  const startSchedule = (pocketId?: string) => {
    if (!isKycVerified) return router.push('/kyc');
    if (!hasVerifiedBank) return router.push('/bank/add');
    if (pockets.length === 0) return router.push('/pouches/create');
    const fundable = pockets.filter((p) => p.balances.unscheduledKobo > ACTIVATION_FEE_KOBO).map((p) => p.pocket);
    const target = pocketId ?? (fundable.length === 1 ? fundable[0].id : undefined);
    if (target) return router.push({ pathname: '/pouches/[id]/allocate', params: { id: target } });
    return router.push('/pick-pouch');
  };

  return { startDeposit, startFunding, startSchedule };
}
