import { useRouter } from 'expo-router';
import { Check, WalletCards } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getErrorMessage } from '../redux/config/errors';
import { useCreatePocketMutation } from '../redux/slices/pocketsApi';
import { BlackButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { InfoNote } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { POUCH_CATEGORIES } from '../lib/labels';

/** FR-003: a pocket needs a name and a purpose. It starts empty and is funded from the Pouch later. */
export function CreatePouchScreen() {
  const router = useRouter();
  const [createPocket, { isLoading }] = useCreatePocketMutation();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (isLoading) return;
    try {
      const { data } = await createPocket({ name: name.trim(), category: category || 'Others' }).unwrap();
      router.replace({ pathname: '/pouches/[id]', params: { id: data.id } });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <ScreenShell
      title="Create a pocket"
      subtitle="A purpose for your money, like Feeding or Wifi."
      onBack={() => router.back()}
      footer={<BlackButton label="Create pocket" disabled={name.trim().length < 2 || !category || isLoading} onPress={submit} />}
    >
      <GlassField tone="light" label="Pocket name" icon={WalletCards} value={name} onChangeText={(text) => { setName(text); setError(undefined); }} placeholder="e.g. Home Wifi" autoCapitalize="words" returnKeyType="done" error={error} />

      <View className="gap-2.5">
        <Text className="ml-1 text-[13px] font-semibold text-[#4B5567]">What is it for?</Text>
        <View className="flex-row flex-wrap justify-between gap-y-2.5">
          {POUCH_CATEGORIES.map(([label, Icon]) => {
            const selected = category === label;
            return (
              <Pressable
                key={label}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setCategory(label)}
                className={`min-h-[88px] w-[23.5%] items-center justify-center gap-2 rounded-[20px] border ${selected ? 'border-night-950 bg-white' : 'border-[#E3E8F1] bg-[#F6F8FC]'}`}
              >
                <View className={`h-10 w-10 items-center justify-center rounded-full ${selected ? 'bg-night-950' : 'bg-white'}`}>
                  <Icon size={19} color={selected ? '#FFFFFF' : '#0866CE'} />
                </View>
                <Text numberOfLines={1} className="px-1 text-[11.5px] font-semibold text-night-950">{label}</Text>
                {selected ? (
                  <View className="absolute right-1.5 top-1.5 h-[18px] w-[18px] items-center justify-center rounded-full bg-night-950">
                    <Check size={11} color="#FFFFFF" strokeWidth={3.4} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <InfoNote>A pocket starts empty. You fund it by allocating money from your Pouch. You cannot deposit into a pocket directly.</InfoNote>
    </ScreenShell>
  );
}
