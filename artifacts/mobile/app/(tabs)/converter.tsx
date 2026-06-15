import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN ?? "localhost"}/api`;

const CURRENCIES = [
  { code: "SYP", name: "ليرة سورية" },
  { code: "USD", name: "دولار أمريكي" },
  { code: "EUR", name: "يورو" },
  { code: "GBP", name: "جنيه إسترليني" },
  { code: "TRY", name: "ليرة تركية" },
  { code: "SAR", name: "ريال سعودي" },
  { code: "AED", name: "درهم إماراتي" },
];

export default function ConverterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [amount, setAmount] = useState("1");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("SYP");
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const { data, isLoading } = useQuery<{
    base: string;
    rates: Record<string, number>;
  }>({
    queryKey: ["exchange-rates"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/exchange/rates`);
      if (!r.ok) throw new Error("فشل");
      return r.json();
    },
    refetchInterval: 60_000,
  });

  function convertAmount(): string {
    if (!data?.rates || !amount) return "—";
    const num = parseFloat(amount.replace(/,/g, ""));
    if (isNaN(num)) return "—";

    const rates = { ...data.rates, SYP: 1 };
    const fromRate = rates[fromCurrency] ?? 1;
    const toRate = rates[toCurrency] ?? 1;

    const inSyp = num * fromRate;
    const result = inSyp / toRate;

    return result.toLocaleString("ar-SY", {
      maximumFractionDigits: toCurrency === "SYP" ? 0 : 4,
    });
  }

  function swapCurrencies() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  }

  function CurrencyPicker({
    visible,
    selected,
    onSelect,
    onClose,
  }: {
    visible: boolean;
    selected: string;
    onSelect: (code: string) => void;
    onClose: () => void;
  }) {
    if (!visible) return null;
    return (
      <View
        style={[
          styles.pickerOverlay,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {CURRENCIES.map((c) => (
          <TouchableOpacity
            key={c.code}
            style={[
              styles.pickerItem,
              selected === c.code && {
                backgroundColor: colors.secondary,
              },
            ]}
            onPress={() => {
              onSelect(c.code);
              onClose();
            }}
          >
            <Text
              style={[
                styles.pickerCode,
                {
                  color:
                    selected === c.code
                      ? colors.primary
                      : colors.foreground,
                },
              ]}
            >
              {c.code}
            </Text>
            <Text
              style={[styles.pickerName, { color: colors.mutedForeground }]}
            >
              {c.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  const fromName =
    CURRENCIES.find((c) => c.code === fromCurrency)?.name ?? fromCurrency;
  const toName =
    CURRENCIES.find((c) => c.code === toCurrency)?.name ?? toCurrency;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
            paddingTop: insets.top + 16,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          تحويل العملات
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          أسعار الصرف الفورية
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.fromSection}>
              <Text
                style={[styles.fieldLabel, { color: colors.mutedForeground }]}
              >
                من
              </Text>
              <TouchableOpacity
                style={[
                  styles.currencySelector,
                  {
                    backgroundColor: colors.secondary,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => {
                  setShowFromPicker(!showFromPicker);
                  setShowToPicker(false);
                }}
              >
                <Feather
                  name="chevron-down"
                  size={16}
                  color={colors.mutedForeground}
                />
                <View style={{ alignItems: "flex-end" }}>
                  <Text
                    style={[
                      styles.currencyCode,
                      { color: colors.primary },
                    ]}
                  >
                    {fromCurrency}
                  </Text>
                  <Text
                    style={[
                      styles.currencyName,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {fromName}
                  </Text>
                </View>
              </TouchableOpacity>
              <CurrencyPicker
                visible={showFromPicker}
                selected={fromCurrency}
                onSelect={setFromCurrency}
                onClose={() => setShowFromPicker(false)}
              />

              <TextInput
                style={[
                  styles.amountInput,
                  {
                    backgroundColor: colors.muted,
                    borderColor: colors.border,
                    color: colors.foreground,
                  },
                ]}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="أدخل المبلغ"
                placeholderTextColor={colors.mutedForeground}
                textAlign="right"
              />
            </View>

            <TouchableOpacity
              style={[styles.swapBtn, { backgroundColor: colors.primary }]}
              onPress={swapCurrencies}
            >
              <Feather
                name="arrow-up-down"
                size={20}
                color={colors.primaryForeground}
              />
            </TouchableOpacity>

            <View style={styles.toSection}>
              <Text
                style={[styles.fieldLabel, { color: colors.mutedForeground }]}
              >
                إلى
              </Text>
              <TouchableOpacity
                style={[
                  styles.currencySelector,
                  {
                    backgroundColor: colors.secondary,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => {
                  setShowToPicker(!showToPicker);
                  setShowFromPicker(false);
                }}
              >
                <Feather
                  name="chevron-down"
                  size={16}
                  color={colors.mutedForeground}
                />
                <View style={{ alignItems: "flex-end" }}>
                  <Text
                    style={[
                      styles.currencyCode,
                      { color: colors.primary },
                    ]}
                  >
                    {toCurrency}
                  </Text>
                  <Text
                    style={[
                      styles.currencyName,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {toName}
                  </Text>
                </View>
              </TouchableOpacity>
              <CurrencyPicker
                visible={showToPicker}
                selected={toCurrency}
                onSelect={setToCurrency}
                onClose={() => setShowToPicker(false)}
              />

              <View
                style={[
                  styles.resultBox,
                  {
                    backgroundColor: `${colors.primary}15`,
                    borderColor: `${colors.primary}30`,
                  },
                ]}
              >
                <Text
                  style={[styles.resultValue, { color: colors.primary }]}
                >
                  {convertAmount()}
                </Text>
                <Text
                  style={[
                    styles.resultCurrency,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {toCurrency}
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    textAlign: "right",
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
    marginTop: 2,
  },
  scrollContent: { padding: 16 },
  loader: {
    paddingVertical: 80,
    alignItems: "center",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  fromSection: { gap: 10 },
  toSection: { gap: 10 },
  fieldLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  currencySelector: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  currencyCode: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  currencyName: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  pickerOverlay: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  pickerItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pickerCode: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  pickerName: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  amountInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 22,
    fontFamily: "Inter_600SemiBold",
    textAlign: "right",
  },
  swapBtn: {
    alignSelf: "center",
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  resultBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row-reverse",
    alignItems: "baseline",
    gap: 8,
  },
  resultValue: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    textAlign: "right",
  },
  resultCurrency: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
});
