import * as Clipboard from 'expo-clipboard';
import { Building2, Check, Copy, ShieldAlert, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { walletAccount } from '../data/wallet';
import { BlackButton } from './glass/Buttons';

export function AddFundsModal({ visible, kycVerified, onClose, onKycRequired }: { visible: boolean; kycVerified: boolean; onClose: () => void; onKycRequired: () => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (visible) setCopied(false);
  }, [visible]);

  const copyAccountNumber = async () => {
    if (!kycVerified) return;
    await Clipboard.setStringAsync(walletAccount.accountNumber);
    setCopied(true);
  };

  const goToKyc = () => {
    onClose();
    onKycRequired();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <Pressable accessibilityLabel="Close add funds information" onPress={onClose} className="absolute inset-0" />
        <View className="rounded-t-[32px] bg-white px-[22px] pb-10 pt-3">
          <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-[#DDE3EC]" />
          <View className="mb-6 flex-row items-start justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-[26px] font-bold tracking-tight text-night-950">{kycVerified ? 'Add money' : 'Verification required'}</Text>
              <Text className="mt-1 text-[14px] leading-5 text-[#5B6577]">{kycVerified ? 'Fund your Pouch wallet by bank transfer.' : 'Verify your identity before funding your wallet.'}</Text>
            </View>
            <Pressable accessibilityLabel="Close" onPress={onClose} className="h-10 w-10 items-center justify-center rounded-full bg-[#F0F3F8] active:opacity-60">
              <X size={20} color="#080D1C" />
            </Pressable>
          </View>

          {!kycVerified ? (
            <View className="items-center rounded-[28px] border border-[#E9EEF6] bg-[#F6F8FC] px-6 py-8">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-[#FFE9EA]">
                <ShieldAlert size={30} color="#E5484D" />
              </View>
              <Text className="mt-5 text-center text-[20px] font-bold text-night-950">Complete identity verification</Text>
              <Text className="mb-6 mt-2 text-center text-[14px] leading-6 text-[#5B6577]">Your personal Pouch wallet account becomes available after your identity has been approved.</Text>
              <View className="w-full">
                <BlackButton label="Go to profile" onPress={goToKyc} />
              </View>
            </View>
          ) : (
            <>
              <View className="mb-4 flex-row gap-3 rounded-2xl border border-[#D3E6FF] bg-[#EAF3FF] p-4">
                <Building2 size={21} color="#0866CE" />
                <Text className="flex-1 text-[14px] leading-5 text-[#2C3A52]">Make a transfer from any Nigerian bank to the account below. Your Pouch wallet is credited automatically.</Text>
              </View>

              <View className="rounded-[28px] border border-[#E9EEF6] bg-[#F6F8FC] p-5">
                <Text className="text-[12px] font-medium text-[#8793A8]">Bank name</Text>
                <Text className="mt-1 text-[16px] font-semibold text-night-950">{walletAccount.bankName}</Text>
                <View className="my-4 h-px bg-[#E3E8F1]" />
                <Text className="text-[12px] font-medium text-[#8793A8]">Wallet account number</Text>
                <View className="mt-1 flex-row items-center justify-between gap-4">
                  <Text className="text-[28px] font-bold tracking-wider text-night-950" style={{ fontVariant: ['tabular-nums'] }}>{walletAccount.accountNumber}</Text>
                  <Pressable accessibilityLabel="Copy wallet account number" onPress={copyAccountNumber} className="h-11 flex-row items-center gap-2 rounded-full bg-night-950 px-4 active:opacity-80">
                    {copied ? <Check size={17} color="#FFFFFF" strokeWidth={3} /> : <Copy size={17} color="#FFFFFF" />}
                    <Text className="text-[13px] font-semibold text-white">{copied ? 'Copied' : 'Copy'}</Text>
                  </Pressable>
                </View>
                <View className="my-4 h-px bg-[#E3E8F1]" />
                <Text className="text-[12px] font-medium text-[#8793A8]">Account name</Text>
                <Text className="mt-1 text-[16px] font-semibold text-night-950">{walletAccount.accountName}</Text>
              </View>

              <Text className="mt-4 text-center text-[12px] leading-5 text-[#8793A8]">Transfers to this account are credited to your Pouch wallet automatically.</Text>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
