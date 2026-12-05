import { useRouter } from 'expo-router';
import { CircleCheck, CreditCard, Landmark, ShieldAlert } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { namesMatch } from '../domain/engine';
import { mockProvider, type Bank } from '../domain/providers';
import { BlackButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { BankField } from '../components/kit/pickers';
import { Card, EmptyState, InfoNote, ListRow, Spinner, StatusPill } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';

/** FR-014: payout destinations. Only verified accounts in the user's own name can receive releases. */
export function BankListScreen() {
  const router = useRouter();
  const { state, isKycVerified } = usePouchStore();

  return (
    <ScreenShell
      title="Payout accounts"
      subtitle="Where your releases are sent."
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}
      footer={<BlackButton label="Add payout account" chevron={false} onPress={() => router.push(isKycVerified ? '/bank/add' : '/kyc')} />}
    >
      {!isKycVerified ? <InfoNote tone="warn">Verify your identity first. Payout accounts must match your verified name.</InfoNote> : null}
      {state.bankAccounts.length === 0 ? (
        <EmptyState icon={Landmark} title="No payout account yet" body="Add the bank account in your name where scheduled releases should be sent." />
      ) : (
        <Card padded={false}>
          {state.bankAccounts.map((account, index) => (
            <ListRow key={account.id} icon={Landmark} title={`${account.bankName} •••• ${account.accountNumber.slice(-4)}`} subtitle={account.accountName} right={<StatusPill label="VERIFIED" tone="success" />} last={index === state.bankAccounts.length - 1} />
          ))}
        </Card>
      )}
      <InfoNote>Releases only go to verified accounts in your own name. Adding or changing an account is checked and recorded for your security.</InfoNote>
    </ScreenShell>
  );
}

export function BankAddScreen() {
  const router = useRouter();
  const { state, addBankAccount } = usePouchStore();
  const [bank, setBank] = useState<Bank | null>(null);
  const [number, setNumber] = useState('');
  const [resolving, setResolving] = useState(false);
  const [resolved, setResolved] = useState<{ name: string; match: boolean } | null>(null);
  const [error, setError] = useState<string>();
  const request = useRef(0);
  const fullName = state.user?.fullName ?? '';

  // Look the account up as soon as there is a bank and 10 digits. Ignore answers that arrive late.
  useEffect(() => {
    setResolved(null);
    setError(undefined);
    if (!bank || number.length !== 10) return;
    const id = ++request.current;
    setResolving(true);
    mockProvider.resolveAccount({ accountNumber: number, fullName }).then(({ accountName }) => {
      if (id !== request.current) return;
      setResolved({ name: accountName, match: namesMatch(accountName, fullName) });
      setResolving(false);
    });
  }, [bank, number, fullName]);

  const submit = () => {
    if (!bank || !resolved) return;
    const result = addBankAccount({ bankName: bank.name, bankCode: bank.code, accountNumber: number, accountName: resolved.name });
    if (!result.ok) return setError(result.error);
    router.back();
  };

  return (
    <ScreenShell
      title="Add payout account"
      subtitle="Releases can only go to an account in your own name."
      onBack={() => router.back()}
      footer={<BlackButton label="Add account" disabled={!resolved?.match} onPress={submit} />}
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
