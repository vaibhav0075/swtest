import { useFocusEffect } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from "../../context/AuthContext";
import { useUpdateCheck } from "../../hooks/useUpdateCheck";
import { useTranslation } from "../../i18n";
import { fundAPI, installmentsAPI, loansAPI } from "../../services/api";

// Mock data for testing
const mockMemberData = {
  name: "John Doe",
  memberId: "M001",
  activeLoan: {
    amount: 5000,
    interest: 50,
    remainingAmount: 4500,
    nextPayment: "2024-04-01",
  },
  lastInstallment: {
    date: "2024-03-01",
    amount: 1000,
  },
  availableFund: 35000,
  nextDue: "2024-04-01",
};

export default function MemberDashboard({ navigation }) {
  const { t } = useTranslation();
  const { user, logout, accounts } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [interestEarned, setInterestEarned] = useState(0);
  const [shareValue, setShareValue] = useState(0);
  const [investmentBalance, setInvestmentBalance] = useState(0);
  const [error, setError] = useState(null);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [recentInstallments, setRecentInstallments] = useState([]);
  const [loans, setLoans] = useState(0);
  const [totalFund, setTotalFund] = useState(0);
  const [monthlyInterestEarned, setMonthlyInterestEarned] = useState(0);
  const [accountSummaries, setAccountSummaries] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { updating, checkForUpdates } = useUpdateCheck();

  const accountList =
    accounts && accounts.length > 0 ? accounts : user ? [user] : [];

  const applyAccountSummaries = (summaries, installments) => {
    const investment = summaries.reduce(
      (sum, row) => sum + row.investmentBalance,
      0,
    );
    const interest = summaries.reduce(
      (sum, row) => sum + row.interestEarned,
      0,
    );
    const expenses = summaries.reduce((sum, row) => sum + row.expensesShare, 0);
    const share = summaries.reduce((sum, row) => sum + row.shareValue, 0);
    const monthly = summaries.reduce(
      (sum, row) => sum + row.monthlyInterest,
      0,
    );

    setAccountSummaries(summaries);
    setInvestmentBalance(investment);
    setInterestEarned(interest);
    setTotalExpenses(expenses);
    setShareValue(share);
    setMonthlyInterestEarned(monthly);
    setRecentInstallments((installments || []).slice(0, 3));
  };

  const fetchAccountsFromExistingApis = async () => {
    const shareValueRes = await fundAPI.getShareValue();
    const expenseShare = shareValueRes.data?.expensesPerMember || 0;
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );

    const summaries = await Promise.all(
      accountList.map(async (account) => {
        const accountId = account.id || account._id;
        const [investmentRes, interestRes] = await Promise.all([
          fundAPI.getInvestment(accountId),
          fundAPI.getInterest(accountId),
        ]);
        const investment = investmentRes.data?.investmentBalance || 0;
        const interest = Number(account.interestEarned || 0);
        const monthlyInterest = (interestRes.data?.distributions || []).reduce(
          (sum, dist) => {
            const distDate = new Date(dist.date);
            if (distDate < firstDay || distDate > lastDay) {
              return sum;
            }
            if (
              dist.type === "interest" ||
              dist.type === "deduction" ||
              !dist.type
            ) {
              return sum + (dist.perMemberAmount || 0);
            }
            return sum;
          },
          0,
        );

        return {
          id: accountId,
          memberId: account.memberId,
          name: account.name,
          investmentBalance: investment,
          interestEarned: interest,
          expensesShare: expenseShare,
          shareValue: investment + interest - expenseShare,
          monthlyInterest,
        };
      }),
    );

    let installments = [];
    try {
      const installmentsRes = await installmentsAPI.getMyInstallments();
      installments = (installmentsRes.data || []).slice(0, 3).map((item) => ({
        ...item,
        memberName: user?.name,
        memberCode: user?.memberId,
      }));
    } catch (installmentError) {
      installments = [];
    }

    applyAccountSummaries(summaries, installments);
  };

  const fetchDashboardData = async () => {
    try {
      if (!user?.id) {
        return;
      }

      const [loansRes, totalFundRes] = await Promise.all([
        loansAPI.getTotalOutstanding(),
        fundAPI.getTotalFund(),
      ]);
      setLoans(loansRes.data?.totalOutstanding || 0);
      setTotalFund(totalFundRes.data?.totalFund || 0);

      try {
        const portfolioRes = await fundAPI.getPortfolio();
        const portfolio = portfolioRes.data || {};
        applyAccountSummaries(
          portfolio.accounts || [],
          portfolio.recentInstallments || [],
        );
      } catch (portfolioError) {
        if (portfolioError.response?.status === 401) {
          throw portfolioError;
        }
        await fetchAccountsFromExistingApis();
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      if (error.response?.status === 401) {
        Alert.alert(
          t("member.dashboard.sessionExpired"),
          t("member.dashboard.sessionExpiredMessage"),
          [
            {
              text: t("common.ok"),
              onPress: () => {
                logout();
                navigation.reset({
                  index: 0,
                  routes: [{ name: "Login" }],
                });
              },
            },
          ],
        );
      } else {
        Alert.alert(t("common.error"), t("member.dashboard.loadFailed"));
      }
      setInterestEarned(0);
      setShareValue(0);
      setInvestmentBalance(0);
      setTotalExpenses(0);
      setAccountSummaries([]);
      setRecentInstallments([]);
      setLoans(0);
      setTotalFund(0);
      setMonthlyInterestEarned(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchDashboardData();
    } else {
      setLoading(false);
    }
  }, [user]);

  // Auto check for updates when member dashboard mounts
  useEffect(() => {
    checkForUpdates({ auto: true });
  }, [checkForUpdates]);

  useFocusEffect(
    React.useCallback(() => {
      if (user?.id) {
        fetchDashboardData();
      }
    }, [user?.id]),
  );

  useFocusEffect(
    React.useCallback(() => {
      let active = true;
      const loadUnread = async () => {
        try {
          const res = await notificationsAPI.getUnreadCount();
          if (active) setUnreadCount(res.data?.count || 0);
        } catch (e) {
          // ignore
        }
      };
      if (user?.id) {
        loadUnread();
      }
      return () => {
        active = false;
      };
    }, [user?.id]),
  );

  const onRefresh = React.useCallback(() => {
    if (!user?.id && !user?._id) {
      setRefreshing(false);
      return;
    }
    setRefreshing(true);
    fetchDashboardData();
  }, [user]);

  const visibleAccounts = accountSummaries;
  const accountCount = visibleAccounts.length;
  const roundedShares = visibleAccounts.map((row) =>
    Number((row.shareValue || 0).toFixed(2)),
  );
  const sharesAreEqual =
    accountCount > 1 &&
    roundedShares.every((value) => value === roundedShares[0]);
  const roundedMonthly = visibleAccounts.map((row) =>
    Number((row.monthlyInterest || 0).toFixed(2)),
  );
  const monthlyAreEqual =
    accountCount > 1 &&
    roundedMonthly.every((value) => value === roundedMonthly[0]);
  const memberLabel = t("member.dashboard.member");
  const welcomeName =
    (user?.name || memberLabel).replace(/\s*-\s*\d+\s*$/, "").trim() ||
    memberLabel;

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>
          {t("member.dashboard.loadingData")}
        </Text>
      </View>
    );
  }

  if (!user?.id) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>
          {t("member.dashboard.pleaseLogin")}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {updating && (
        <View style={styles.updateOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.updateText}>
            {t("member.dashboard.updating")}
          </Text>
        </View>
      )}
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#007AFF"]}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.bellButton}
            onPress={() => navigation.navigate("Notifications")}
          >
            <Icon name="bell-outline" size={26} color="#FFFFFF" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("member.dashboard.title")}</Text>
          <Text style={styles.headerSubtitle}>
            {t("member.dashboard.welcome", { name: welcomeName })}
          </Text>
          {accountCount > 1 && (
            <Text style={styles.headerHint}>
              {t("member.dashboard.combinedAccounts", { count: accountCount })}
            </Text>
          )}
        </View>

        {/* Cash in Hand Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {t("member.dashboard.cashInHand")}
          </Text>
          <View style={styles.cashInHandValueContainer}>
            <Text style={styles.cashInHandValue}>
              ₹{(totalFund - loans).toFixed(2)}
            </Text>
          </View>

          <View style={styles.breakdownContainer}>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {t("member.dashboard.totalFund")}
              </Text>
              <Text style={styles.breakdownValue}>₹{totalFund.toFixed(2)}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {t("member.dashboard.totalLoans")}
              </Text>
              <Text style={[styles.breakdownValue, styles.negativeValue]}>
                - ₹{loans.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Balance Breakdown Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, styles.sectionTitleInHeader]}>
              {accountCount > 1
                ? t("member.dashboard.combinedShareValue")
                : t("member.dashboard.yourShareValue")}
            </Text>
            {accountCount > 1 && (
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() =>
                  navigation.navigate("ShareBreakup", {
                    accounts: visibleAccounts,
                  })
                }
              >
                <Text style={styles.viewAllText}>
                  {t("member.dashboard.breakup")}
                </Text>
                <Icon name="chevron-right" size={20} color="#007AFF" />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.cashInHandValueContainer}>
            <Text style={styles.cashInHandValue}>₹{shareValue.toFixed(2)}</Text>
            {sharesAreEqual && roundedShares[0] !== 0 && (
              <Text style={styles.formulaText}>
                {t("member.dashboard.accountsFormula", {
                  amount: roundedShares[0].toFixed(2),
                  count: accountCount,
                })}
              </Text>
            )}
          </View>
          <View style={styles.breakdownContainer}>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {accountCount > 1
                  ? t("member.dashboard.totalInvestment")
                  : t("member.dashboard.yourInvestment")}
              </Text>
              <Text style={styles.breakdownValue}>
                ₹{investmentBalance.toFixed(2)}
              </Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {t("member.dashboard.interestEarned")}
              </Text>
              <Text style={[styles.breakdownValue, styles.positiveValue]}>
                + ₹{interestEarned.toFixed(2)}
              </Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {accountCount > 1
                  ? t("member.dashboard.expensesAllAccounts")
                  : t("member.dashboard.expenses")}
              </Text>
              <Text style={[styles.breakdownValue, styles.negativeValue]}>
                − ₹{totalExpenses.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Profit Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, styles.sectionTitleInHeader]}>
              {t("member.dashboard.profitThisMonth")}
            </Text>
            {accountCount > 1 && (
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() =>
                  navigation.navigate("ProfitBreakup", {
                    accounts: visibleAccounts,
                  })
                }
              >
                <Text style={styles.viewAllText}>
                  {t("member.dashboard.breakup")}
                </Text>
                <Icon name="chevron-right" size={20} color="#007AFF" />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.cashInHandValueContainer}>
            <Text style={[styles.cashInHandValue, styles.positiveValue]}>
              + ₹{monthlyInterestEarned.toFixed(2)}
            </Text>
            {monthlyAreEqual && roundedMonthly[0] !== 0 && (
              <Text style={styles.formulaText}>
                {t("member.dashboard.accountsFormula", {
                  amount: roundedMonthly[0].toFixed(2),
                  count: accountCount,
                })}
              </Text>
            )}
          </View>
        </View>

        {/* Recent Installments Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, styles.sectionTitleInHeader]}>
              {t("member.dashboard.recentInstallments")}
            </Text>
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => navigation.navigate("PaymentHistory")}
            >
              <Text style={styles.viewAllText}>{t("common.viewAll")}</Text>
              <Icon name="chevron-right" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
          {recentInstallments.length === 0 ? (
            <Text style={styles.noData}>
              {t("member.dashboard.noRecentInstallments")}
            </Text>
          ) : (
            recentInstallments.map((installment, index) => (
              <View key={index} style={styles.installmentItem}>
                <View>
                  <Text style={styles.installmentDate}>
                    {new Date(installment.date).toLocaleDateString()}
                  </Text>
                  <Text style={styles.installmentType}>
                    {accountCount > 1 && installment.memberCode
                      ? t("member.dashboard.accountWithCode", {
                          name:
                            installment.memberName ||
                            t("member.dashboard.accountLabel"),
                          code: installment.memberCode,
                        })
                      : t("member.dashboard.installment")}
                  </Text>
                </View>
                <Text style={styles.installmentAmount}>
                  ₹{installment.amount}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        {/*
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity 
            style={[styles.actionButton, { marginRight: 8 }]} 
            onPress={() => navigation.navigate('Earnings')}
          >
            <Text style={styles.actionButtonText}>View Earnings</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => navigation.navigate('Loans')}
          >
            <Text style={styles.actionButtonText}>View Loans</Text>
          </TouchableOpacity>
        </View>
        */}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#555",
  },
  header: {
    padding: 20,
    backgroundColor: "#007AFF",
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    alignItems: "center",
    marginBottom: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  bellButton: {
    position: "absolute",
    top: 20,
    right: 20,
    padding: 4,
    zIndex: 2,
  },
  badge: {
    position: "absolute",
    top: 0,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FF3B30",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#fff",
    marginTop: 5,
  },
  headerHint: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.85)",
    marginTop: 2,
    textAlign: "center",
  },
  formulaText: {
    marginTop: 6,
    fontSize: 15,
    color: "#555",
    fontWeight: "600",
  },
  section: {
    backgroundColor: "#fff",
    borderRadius: 10,
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 15,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  sectionTitleInHeader: {
    flex: 1,
    marginRight: 8,
  },
  sectionNote: {
    fontSize: 12,
    color: "#888",
    marginTop: 4,
  },
  breakdownContainer: {
    marginTop: 5,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  breakdownLabel: {
    fontSize: 16,
    color: "#555",
  },
  breakdownValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  positiveValue: {
    color: "#28a745",
  },
  negativeValue: {
    color: "#dc3545",
  },
  totalRow: {
    borderTopWidth: 2,
    borderTopColor: "#007AFF",
    paddingTop: 10,
    marginTop: 10,
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#333",
  },
  totalValue: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#007AFF",
  },
  noData: {
    fontStyle: "italic",
    color: "#888",
    textAlign: "center",
    paddingVertical: 10,
  },
  installmentItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  installmentDate: {
    fontSize: 15,
    fontWeight: "500",
    color: "#333",
  },
  installmentType: {
    fontSize: 13,
    color: "#888",
  },
  installmentAmount: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#007AFF",
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    backgroundColor: "#e6f2ff",
  },
  viewAllText: {
    color: "#007AFF",
    marginRight: 5,
    fontWeight: "600",
  },
  updateOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  updateText: {
    color: "#FFFFFF",
    marginTop: 10,
    fontSize: 16,
  },
  cashInHandValueContainer: {
    alignItems: "center",
    marginVertical: 20,
  },
  cashInHandValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#007AFF",
  },
});
