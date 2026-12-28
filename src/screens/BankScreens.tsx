import { useRouter } from 'expo-router';
import { CircleCheck, CreditCard, Landmark, ShieldAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { Bank } from '../domain/providers';
import { getErrorMessage } from '../redux/config/errors';
import { useAddBankAccountMutation, useListBankAccountsQuery, useResolveAccountMutation } from '../redux/slices/bankApi';
import { useGetMeQuery } from '../redux/slices/usersApi';
import { BlackButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { BankField } from '../components/kit/pickers';
import { Card, EmptyState, InfoNote, ListRow, QueryGate, Spinner, StatusPill } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';

/** FR-014: payout destinations. Only verified accounts in the user's own name can receive releases. */
export function BankListScreen() {
  const router = useRouter();
  const isKycVerified = useGetMeQuery().data?.data.user.kycStatus === 'verified';
  const { data, isLoading, error, refetch } = useListBankAccountsQuery();
  const accounts = data?.data.accounts;

  return (
    <ScreenShell
      title="Payout accounts"
      subtitle="Where your releases are sent."
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}
      footer={<BlackButton label="Add payout account" chevron={false} onPress={() => router.push(isKycVerified ? '/bank/add' : '/kyc')} />}
    >
      {!isKycVerified ? <InfoNote tone="warn">Verify your identity first. Payout accounts must match your verified name.</InfoNote> : null}
      {!accounts ? (
        <QueryGate loading={isLoading} error={error} onRetry={refetch} />
      ) : accounts.length === 0 ? (
        <EmptyState icon={Landmark} title="No payout account yet" body="Add the bank account in your name where scheduled releases should be sent." />
      ) : (
        <Card padded={false}>
          {accounts.map((account, index) => (
            <ListRow key={account.id} icon={Landmark} title={`${account.bankName} •••• ${account.accountNumber.slice(-4)}`} subtitle={account.accountName} right={<StatusPill label="VERIFIED" tone="success" />} last={index === accounts.length - 1} />
          ))}
        </Card>
      )}
      <InfoNote>Releases only go to verified accounts in your own name. Adding or changing an account is checked and recorded for your security.</InfoNote>
    </ScreenShell>
  );
}

export function BankAddScreen() {
  const router = useRouter();
  const fullName = useGetMeQuery().data?.data.user.fullName ?? '';
  const [resolveAccount, { isLoading: resolving }] = useResolveAccountMutation();
  const [addAccount, { isLoading: adding }] = useAddBankAccountMutation();
  const [bank, setBank] = useState<Bank | null>(null);
  const [number, setNumber] = useState('');
  const [resolved, setResolved] = useState<{ name: string; match: boolean } | null>(null);
  const [error, setError] = useState<string>();

  // Look the account up as soon as there is a bank and 10 digits. Ignore answers that arrive late.
  useEffect(() => {
    setResolved(null);
    setError(undefined);
    if (!bank || number.length !== 10) return;
    let current = true;
    resolveAccount({ bankCode: bank.code, accountNumber: number })
      .unwrap()
      .then(({ data }) => {
        if (current) setResolved({ name: data.accountName, match: data.matchesProfile });
      })
      .catch((e) => {
        if (current) setError(getErrorMessage(e));
      });
    return () => {
      current = false;
    };
  }, [bank, number, resolveAccount]);

  const submit = async () => {
    if (!bank || !resolved || adding) return;
    try {
      await addAccount({ bankName: bank.name, bankCode: bank.code, accountNumber: number, accountName: resolved.name }).unwrap();
      router.back();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <ScreenShell
      title="Add payout account"
      subtitle="Releases can only go to an account in your own name."
      onBack={() => router.back()}
      footer={<BlackButton label="Add account" disabled={!resolved?.match || adding} onPress={submit} />}
    >
      <BankField label="Bank" value={bank} onChange={setBank} />
      <GlassField tone="light" label="Account number" icon={CreditCard} value={number} onChangeText={(text) => setNumber(text.replace(/\D/g, '').slice(0, 10))} placeholder="10 digits" keyboardType="number-pad" />
      {resolving ? (
        <Card>
          <Spinner label="Checking the account name…" />
        </Card>
      ) : null}
      {resolved ? (
        resolved.match ? (
          <View className="flex-row items-center gap-3 rounded-2xl bg-[#E3F6F1] p-4">
            <CircleCheck size={22} color="#0B8574" />
            <View className="flex-1">
              <Text className="text-[15px] font-bold text-night-950">{resolved.name}</Text>
              <Text className="mt-0.5 text-[13px] text-[#2C3A52]">Matches your verified identity.</Text>
            </View>
          </View>
        ) : (
          <InfoNote tone="danger" icon={ShieldAlert}>
            This account belongs to {resolved.name}, which does not match {fullName.toUpperCase()}. Payouts can only go to accounts in your own name.
          </InfoNote>
        )
      ) : null}
      {error ? <InfoNote tone="danger">{error}</InfoNote> : null}
      <InfoNote>Prototype note: an account number ending in an odd digit resolves to someone else's name, so you can try the mismatch path.</InfoNote>
    </ScreenShell>
  );
}
