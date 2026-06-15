import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN ?? "localhost"}/api`;

interface ExchangeRates {
  base: string;
  rates: Record<string, number>;
}

interface GoldPrices {
  pricePerGramUSD: number;
  pricePerGramSYP: number;
  karats: Array<{ karat: number; pricePerGramSYP: number }>;
}

function useExchangeRates() {
  return useQuery<ExchangeRates>({
    queryKey: ["exchange-rates"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/exchange/rates`);
      if (!r.ok) throw new Error("فشل في جلب أسعار الصرف");
      return r.json();
    },
    refetchInterval: 60_000,
  });
}

function useGoldPrices() {
  return useQuery<GoldPrices>({
    queryKey: ["gold-prices"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/gold/prices`);
      if (!r.ok) throw new Error("فشل في جلب أسعار الذهب");
      return r.json();
    },
    refetchInterval: 60_000,
  });
}

function RateCard({
  label,
  value,
  subValue,
  icon,
  accent,
}: {
  label: string;
  value: string;
  subValue?: string;
  icon: string;
  accent?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.rateCard,
        {
          backgroundColor: accent ? colors.primary : colors.card,
          borderColor: accent ? "transparent" : colors.border,
        },
      ]}
    >
      <View style={styles.rateCardHeader}>
        <Feather
          name={icon as any}
          size={18}
          color={accent ? colors.primaryForeground : colors.primary}
        />
        <Text
          style={[
            styles.rateLabel,
            { color: accent ? `${colors.primaryForeground}cc` : colors.mutedForeground },
          ]}
        >
          {label}
        </Text>
      </View>
      <Text
        style={[
          styles.rateValue,
          { color: accent ? colors.primaryForeground : colors.foreground },
        ]}
      >
        {value}
      </Text>
      {subValue ? (
        <Text
          style={[
            styles.rateSubValue,
            {
              color: accent
                ? `${colors.primaryForeground}88`
                : colors.mutedForeground,
            },
          ]}
        >
          {subValue}
        </Text>
      ) : null}
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const rates = useExchangeRates();
  const gold = useGoldPrices();

  const isLoading = rates.isLoading || gold.isLoading;
  const isRefreshing = (rates.isFetching || gold.isFetching) && !isLoading;

  const onRefresh = useCallback(() => {
    rates.refetch();
    gold.refetch();
  }, [rates, gold]);

  const usdRate = rates.data?.rates?.SYP ?? 0;
  const eurRate =
    rates.data?.rates
      ? (rates.data.rates.SYP ?? 0) / (rates.data.rates.EUR ?? 1)
      : 0;

  const goldGram21 =
    gold.data?.karats?.find((k) => k.karat === 21)?.pricePerGramSYP ?? 0;
  const goldGram18 =
    gold.data?.karats?.find((k) => k.karat === 18)?.pricePerGramSYP ?? 0;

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
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            ليرا برو
          </Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            أسعار الصرف اللحظية
          </Text>
        </View>
        <View
          style={[
            styles.liveBadge,
            { backgroundColor: `${colors.success}22` },
          ]}
        >
          <View
            style={[styles.liveDot, { backgroundColor: colors.success }]}
          />
          <Text style={[styles.liveText, { color: colors.success }]}>
            مباشر
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text
              style={[styles.loadingText, { color: colors.mutedForeground }]}
            >
              جارٍ تحميل الأسعار...
            </Text>
          </View>
        ) : (
          <>
            <Text
              style={[styles.sectionTitle, { color: colors.mutedForeground }]}
            >
              أسعار الصرف
            </Text>
            <View style={styles.grid}>
              <RateCard
                label="دولار أمريكي"
                value={`${usdRate.toLocaleString("ar-SY")} ل.س`}
                subValue="USD / SYP"
                icon="dollar-sign"
                accent
              />
              <RateCard
                label="يورو"
                value={`${eurRate.toLocaleString("ar-SY", {
                  maximumFractionDigits: 0,
                })} ل.س`}
                subValue="EUR / SYP"
                icon="globe"
              />
            </View>

            <Text
              style={[
                styles.sectionTitle,
                { color: colors.mutedForeground, marginTop: 24 },
              ]}
            >
              أسعار الذهب
            </Text>
            <View style={styles.grid}>
              <RateCard
                label="ذهب 21 قيراط"
                value={`${goldGram21.toLocaleString("ar-SY")} ل.س`}
                subValue="سعر الغرام"
                icon="award"
              />
              <RateCard
                label="ذهب 18 قيراط"
                value={`${goldGram18.toLocaleString("ar-SY")} ل.س`}
                subValue="سعر الغرام"
                icon="award"
              />
            </View>

            {(rates.error || gold.error) && (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: `${colors.destructive}15`,
                    borderColor: `${colors.destructive}30`,
                  },
                ]}
              >
                <Feather
                  name="alert-circle"
                  size={16}
                  color={colors.destructive}
                />
                <Text
                  style={[styles.errorText, { color: colors.destructive }]}
                >
                  تعذّر تحديث الأسعار
                </Text>
                <TouchableOpacity onPress={onRefresh}>
                  <Text style={[styles.retryText, { color: colors.primary }]}>
                    إعادة المحاولة
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text
              style={[styles.updateTime, { color: colors.mutedForeground }]}
            >
              آخر تحديث: {new Date().toLocaleTimeString("ar-SY")}
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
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
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  liveText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 1,
    textAlign: "right",
    marginBottom: 12,
  },
  grid: { flexDirection: "row", gap: 12 },
  rateCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 6,
  },
  rateCardHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  rateLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
    flex: 1,
  },
  rateValue: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    textAlign: "right",
  },
  rateSubValue: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
  },
  loader: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  errorBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
  },
  retryText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  updateTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 24,
  },
});
