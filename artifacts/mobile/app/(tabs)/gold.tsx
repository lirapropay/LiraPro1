import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import React from "react";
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

interface GoldPrices {
  pricePerGramUSD: number;
  pricePerGramSYP: number;
  karats: Array<{ karat: number; pricePerGramSYP: number; pricePerGramUSD: number }>;
}

export default function GoldScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const { data, isLoading, isFetching, refetch, error } =
    useQuery<GoldPrices>({
      queryKey: ["gold-prices"],
      queryFn: async () => {
        const r = await fetch(`${API_BASE}/gold/prices`);
        if (!r.ok) throw new Error("فشل في جلب أسعار الذهب");
        return r.json();
      },
      refetchInterval: 60_000,
    });

  const goldColor = "#D4AF37";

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
          أسعار الذهب
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          بالليرة السورية والدولار
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={() => refetch()}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Feather name="wifi-off" size={40} color={colors.mutedForeground} />
            <Text
              style={[styles.errorText, { color: colors.mutedForeground }]}
            >
              تعذّر تحميل أسعار الذهب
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
          <>
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: goldColor,
                },
              ]}
            >
              <Feather name="award" size={32} color="rgba(255,255,255,0.9)" />
              <View style={styles.heroTextBlock}>
                <Text style={styles.heroLabel}>سعر الأونصة</Text>
                <Text style={styles.heroValue}>
                  ${((data?.pricePerGramUSD ?? 0) * 31.1035).toFixed(0)}
                </Text>
                <Text style={styles.heroSub}>XAU / USD</Text>
              </View>
            </View>

            <View
              style={[
                styles.globalCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.globalRow}>
                <Text
                  style={[styles.globalValue, { color: colors.foreground }]}
                >
                  {(data?.pricePerGramSYP ?? 0).toLocaleString("ar-SY", {
                    maximumFractionDigits: 0,
                  })}
                </Text>
                <Text
                  style={[
                    styles.globalLabel,
                    { color: colors.mutedForeground },
                  ]}
                >
                  سعر الغرام (ل.س)
                </Text>
              </View>
              <View
                style={[styles.divider, { backgroundColor: colors.border }]}
              />
              <View style={styles.globalRow}>
                <Text
                  style={[styles.globalValue, { color: colors.foreground }]}
                >
                  ${(data?.pricePerGramUSD ?? 0).toFixed(2)}
                </Text>
                <Text
                  style={[
                    styles.globalLabel,
                    { color: colors.mutedForeground },
                  ]}
                >
                  سعر الغرام (USD)
                </Text>
              </View>
            </View>

            <Text
              style={[
                styles.sectionTitle,
                { color: colors.mutedForeground, marginTop: 24 },
              ]}
            >
              جدول العيارات
            </Text>

            <View
              style={[
                styles.table,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.tableHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.tableHeaderCell,
                    { color: colors.mutedForeground, flex: 1 },
                  ]}
                >
                  USD/غ
                </Text>
                <Text
                  style={[
                    styles.tableHeaderCell,
                    { color: colors.mutedForeground, flex: 2, textAlign: "center" },
                  ]}
                >
                  SYP/غ
                </Text>
                <Text
                  style={[
                    styles.tableHeaderCell,
                    { color: colors.mutedForeground, flex: 1, textAlign: "right" },
                  ]}
                >
                  العيار
                </Text>
              </View>

              {(data?.karats ?? [])
                .sort((a, b) => b.karat - a.karat)
                .map((item, index, arr) => (
                  <View key={item.karat}>
                    <View style={styles.tableRow}>
                      <Text
                        style={[
                          styles.tableCell,
                          {
                            color: colors.mutedForeground,
                            flex: 1,
                          },
                        ]}
                      >
                        ${(item.pricePerGramUSD ?? (item.pricePerGramSYP / (data?.pricePerGramSYP ?? 1)) * (data?.pricePerGramUSD ?? 0)).toFixed(1)}
                      </Text>
                      <Text
                        style={[
                          styles.tableCell,
                          {
                            color: colors.foreground,
                            flex: 2,
                            textAlign: "center",
                            fontFamily: "Inter_600SemiBold",
                          },
                        ]}
                      >
                        {item.pricePerGramSYP.toLocaleString("ar-SY", {
                          maximumFractionDigits: 0,
                        })}
                      </Text>
                      <View
                        style={[
                          styles.karatBadge,
                          { backgroundColor: `${goldColor}22`, flex: 1, alignItems: "flex-end" },
                        ]}
                      >
                        <Text
                          style={[styles.karatText, { color: goldColor }]}
                        >
                          {item.karat}K
                        </Text>
                      </View>
                    </View>
                    {index < arr.length - 1 && (
                      <View
                        style={[
                          styles.rowDivider,
                          { backgroundColor: colors.border },
                        ]}
                      />
                    )}
                  </View>
                ))}
            </View>
          </>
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
  scrollContent: { paddingHorizontal: 16, paddingTop: 20 },
  loader: {
    paddingVertical: 80,
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingVertical: 80,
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
  heroCard: {
    borderRadius: 20,
    padding: 24,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 20,
  },
  heroTextBlock: {
    alignItems: "flex-end",
    gap: 4,
  },
  heroLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.85)",
  },
  heroValue: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
  },
  heroSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  globalCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    overflow: "hidden",
  },
  globalRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  globalValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  globalLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 1,
    textAlign: "right",
    marginBottom: 12,
  },
  table: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row-reverse",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  tableHeaderCell: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  tableCell: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  rowDivider: {
    height: 1,
    marginHorizontal: 20,
  },
  karatBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-end",
  },
  karatText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
});
