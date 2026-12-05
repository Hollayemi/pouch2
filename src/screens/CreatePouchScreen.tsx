import { useRouter } from 'expo-router';
import { Check, WalletCards } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { BlackButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { InfoNote } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { POUCH_CATEGORIES } from '../lib/labels';

/** FR-003: a Pouch needs a name and a purpose. No deposit, no schedule, no deadline. */
export function CreatePouchScreen() {
  const router = useRouter();
  const { createPouch } = usePouchStore();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState<string>();

  const submit = () => {
    const result = createPouch({ name, category: category || 'Others' });
    if (!result.ok) return setError(result.error);
    router.replace({ pathname: '/pouches/[id]', params: { id: result.value } });
  };

  return (
    <ScreenShell
      title="Create a Pouch"
      subtitle="A place for money you plan to release. You can deposit and schedule later."
      onBack={() => router.back()}
      footer={<BlackButton label="Create Pouch" disabled={name.trim().length < 2 || !category} onPress={submit} />}
    >
      <GlassField tone="light" label="Pouch name" icon={WalletCards} value={name} onChangeText={(text) => { setName(text); setError(undefined); }} placeholder="e.g. Work Transport" autoCapitalize="words" returnKeyType="done" error={error} />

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

      <InfoNote>You do not need to deposit anything yet. A Pouch can stay empty for as long as you like.</InfoNote>
    </ScreenShell>
  );
}
