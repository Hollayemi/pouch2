import { useRouter } from 'expo-router';
import { CircleCheck, IdCard, Landmark, ScanFace, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getErrorMessage } from '../redux/config/errors';
import { useGetMeQuery } from '../redux/slices/usersApi';
import { useListBankAccountsQuery } from '../redux/slices/bankApi';
import { useSubmitKycMutation } from '../redux/slices/kycApi';
import { BlackButton, OutlineButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { Card, GlassHero, InfoNote, Segmented, Spinner, StatusPill } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { Check } from 'lucide-react-native';

const STEPS = [
  { icon: IdCard, title: 'Enter your BVN or NIN', body: 'We only need the number to confirm who you are.' },
  { icon: ScanFace, title: 'We confirm it with our partner', body: 'This usually takes a few seconds.' },
  { icon: Landmark, title: 'Add a payout account', body: 'Releases are sent to an account in your own name.' },
];

/** FR-002: identity verification is required before any deposit. */
export function KycIntroScreen() {
  const router = useRouter();
  const user = useGetMeQuery().data?.data.user;
  const accountCount = useListBankAccountsQuery().data?.data.accounts.length ?? 0;
  const status = user?.kycStatus ?? 'not_started';
  const verified = status === 'verified';

  return (
    <ScreenShell
      title={verified ? 'Identity verified' : 'Verify your identity'}
      subtitle={verified ? 'You can add money to your Pouch.' : 'Required before you can add money. It takes about a minute.'}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/25">
              <ShieldCheck size={24} color="#FFFFFF" />
            </View>
            <StatusPill label={verified ? 'VERIFIED' : status === 'pending' ? 'IN PROGRESS' : status === 'rejected' ? 'NEEDS ATTENTION' : 'NOT STARTED'} tone={verified ? 'success' : status === 'rejected' ? 'danger' : 'neutral'} />
          </View>
          <Text className="mt-4 text-[20px] font-bold tracking-tight text-white">{user?.fullName}</Text>
          <Text className="mt-0.5 text-[13px] text-white/80">{user?.phone}</Text>
        </GlassHero>
      }
      footer={
        verified ? (
          <BlackButton label={accountCount ? 'Done' : 'Add a payout account'} onPress={() => (accountCount ? router.back() : router.replace('/bank/add'))} />
        ) : (
          <BlackButton label={status === 'rejected' ? 'Try again' : 'Start verification'} onPress={() => router.push('/kyc/identity')} />
        )
      }
    >
      {status === 'rejected' && user?.kycFailureReason ? <InfoNote tone="danger">{user.kycFailureReason}</InfoNote> : null}
      {verified ? (
        <InfoNote tone="success">Your {user?.kycIdType ?? 'ID'} was confirmed. Verification only happens once.</InfoNote>
      ) : (
        <Card padded={false}>
          {STEPS.map((step, index) => (
            <View key={step.title} className={`flex-row items-center gap-3.5 px-4 py-4 ${index < STEPS.length - 1 ? 'border-b border-[#E9EEF6]' : ''}`}>
              <View className="h-11 w-11 items-center justify-center rounded-full bg-white">
                <step.icon size={20} color="#0866CE" />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-night-950">{step.title}</Text>
                <Text className="mt-0.5 text-[13px] leading-[18px] text-[#667085]">{step.body}</Text>
              </View>
            </View>
          ))}
        </Card>
      )}
      <InfoNote>Your ID details are used only to verify you. They are encrypted and never shown to anyone else.</InfoNote>
    </ScreenShell>
  );
}

export function KycIdentityScreen() {
  const router = useRouter();
  const user = useGetMeQuery().data?.data.user;
  const [submitKyc] = useSubmitKycMutation();
  const [idType, setIdType] = useState<'BVN' | 'NIN'>('BVN');
  const [idNumber, setIdNumber] = useState('');
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<'form' | 'verifying' | 'verified' | 'rejected'>('form');
  const [reason, setReason] = useState<string>();

  const valid = /^\d{11}$/.test(idNumber) && consent;

  const submit = async () => {
    setPhase('verifying');
    try {
      const { data } = await submitKyc({ idType, idNumber }).unwrap();
      if (data.verified) setPhase('verified');
      else {
        setReason(data.reason);
        setPhase('rejected');
      }
    } catch (e) {
      setReason(getErrorMessage(e));
      setPhase('rejected');
    }
  };

  const footer =
    phase === 'form' ? (
      <BlackButton label="Verify my identity" disabled={!valid} onPress={submit} />
    ) : phase === 'verified' ? (
      <>
        <BlackButton
          label="Add a payout account"
          onPress={() => {
            // Return to the dashboard first, so finishing the next step lands somewhere sensible.
            router.dismissTo('/(tabs)');
            router.push('/bank/add');
          }}
        />
        <OutlineButton label="Go to dashboard" onPress={() => router.dismissTo('/(tabs)')} />
      </>
    ) : phase === 'rejected' ? (
      <BlackButton label="Try again" onPress={() => setPhase('form')} />
    ) : undefined;

  return (
    <ScreenShell
      title={phase === 'verified' ? 'You are verified' : 'Your ID'}
      subtitle={phase === 'verified' ? `Welcome, ${user?.fullName.split(' ')[0]}.` : 'Use the BVN or NIN that matches your name.'}
      onBack={phase === 'verifying' ? undefined : () => router.back()}
      footer={footer}
    >
      {phase === 'verifying' ? (
        <Card>
          <Spinner label="Verifying with our partner…" />
        </Card>
      ) : phase === 'verified' ? (
        <Card className="items-center">
          <View className="my-3 h-16 w-16 items-center justify-center rounded-full bg-[#E3F6F1]">
            <CircleCheck size={34} color="#0B8574" />
          </View>
          <Text className="text-[18px] font-bold text-night-950">Identity confirmed</Text>
          <Text className="mb-3 mt-1 text-center text-[14px] leading-5 text-[#667085]">You can now deposit money. Next, add the account where your releases should go.</Text>
        </Card>
      ) : (
        <>
          {phase === 'rejected' ? <InfoNote tone="danger">{reason}</InfoNote> : null}
          <Segmented options={[{ value: 'BVN', label: 'BVN' }, { value: 'NIN', label: 'NIN' }]} value={idType} onChange={setIdType} />
          <GlassField tone="light" label={`${idType} (11 digits)`} icon={IdCard} value={idNumber} onChangeText={(text) => setIdNumber(text.replace(/\D/g, '').slice(0, 11))} placeholder="12345678901" keyboardType="number-pad" />
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent((c) => !c)} className="flex-row items-start gap-3.5">
            <View className={`mt-0.5 h-6 w-6 items-center justify-center rounded-lg border ${consent ? 'border-night-950 bg-night-950' : 'border-[#C5CCD9] bg-white'}`}>{consent ? <Check size={15} color="#FFFFFF" strokeWidth={3.4} /> : null}</View>
            <Text className="flex-1 text-[14px] leading-5 text-[#4B5567]">I agree that Pouch and its verification partner may check my {idType} to confirm my identity.</Text>
          </Pressable>
          <InfoNote>Prototype note: an ID number starting with 0 is rejected so you can try the failure path.</InfoNote>
        </>
      )}
    </ScreenShell>
  );
}
