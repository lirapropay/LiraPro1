import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN ?? "localhost"}/api`;

const CURRENCY_NAMES: Record<string, string> = {
  USD: "دولار أمريكي",
  EUR: "يورو",
  GBP: "جنيه إسترليني",
  TRY: "ليرة تركية",
  SAR: "ريال سعودي",
  AED: "درهم إماراتي",
  KWD: "دينار كويتي",
  BHD: "دينار بحريني",
  QAR: "ريال قطري",
  OMR: "ريال عماني",
  JOD: "دينار أردني",
  EGP: "جنيه مصري",
  IQD: "دينار عراقي",
  LBP: "ليرة لبنانية",
};

interface RateItem {
  code: string;
  name: string;
  rate: number;
}

export default function CurrenciesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");

  const { data, isLoading, isFetching, refetch, error } = useQuery<{
    base: string;
    rates: Record<string, number>;
  }>({
    queryKey: ["exchange-rates"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/exchange/rates`);
      if (!r.ok) throw new Error("فشل في جلب الأسعار");
      return r.json();
    },
    refetchInterval: 60_000,
  });

  const items: RateItem[] = Object.entries(data?.rates ?? {})
    .filter(([code]) => code !== "SYP")
    .map(([code, rate]) => ({
      code,
      name: CURRENCY_NAMES[code] ?? code,
      rate: typeof data?.rates?.SYP === "number" ? data.rates.SYP / rate : rate,
    }))
    .filter(
      (item) =>
        item.name.includes(search) ||
        item.code.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const priority = ["USD", "EUR", "GBP", "TRY", "SAR", "AED"];
      return priority.indexOf(a.code) - priority.indexOf(b.code);
    });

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
          العملات
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          مقابل الليرة السورية
        </Text>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.muted,
              borderColor: colors.border,
              marginTop: 12,
            },
          ]}
        >
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="ابحث عن عملة..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
            textAlign="right"
          />
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Feather name="wifi-off" size={40} color={colors.mutedForeground} />
          <Text style={[styles.errorText, { color: colors.mutedForeground }]}>
            تعذّر تحميل الأسعار
          </Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}
            onPress={() => refetch()}
          >
            <Text
              style={[
                styles.retryBtnText,
                { color: colors.primaryForeground },
              ]}
            >
              إعادة المحاولة
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.code}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 100 },
          ]}
          refreshing={isFetching && !isLoading}
          onRefresh={() => refetch()}
          ItemSeparatorComponent={() => (
            <View
              style={[styles.separator, { backgroundColor: colors.border }]}
            />
          )}
          renderItem={({ item }) => (
            <View
              style={[styles.rateRow, { backgroundColor: colors.card }]}
            >
              <View style={styles.rateLeft}>
                <Text
                  style={[styles.rateValue, { color: colors.foreground }]}
                >
                  {item.rate.toLocaleString("ar-SY", {
                    maximumFractionDigits: 0,
                  })}
                </Text>
                <Text
                  style={[
                    styles.rateCurrency,
                    { color: colors.mutedForeground },
                  ]}
                >
                  ل.س
                </Text>
              </View>
              <View style={styles.rateRight}>
                <Text style={[styles.rateName, { color: colors.foreground }]}>
                  {item.name}
                </Text>
                <View
                  style={[
                    styles.codeBadge,
                    { backgroundColor: colors.secondary },
                  ]}
                >
                  <Text
                    style={[
                      styles.codeText,
                      { color: colors.secondaryForeground },
                    ]}
                  >
                    {item.code}
                  </Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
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
  searchBox: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  errorText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  listContent: { paddingTop: 4 },
  separator: { height: 1, marginHorizontal: 20 },
  rateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  rateLeft: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  rateValue: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  rateCurrency: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  rateRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  rateName: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
  },
  codeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  codeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
});
