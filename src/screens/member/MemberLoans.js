import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../i18n";
import { loansAPI } from "../../services/api";

const INSTALLMENT_PER_ACCOUNT = 1000;

const formatMoney = (value) => `₹${Number(value || 0).toFixed(2)}`;

export default function MemberLoans() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [loans, setLoans] = useState([]);
  const [accountCount, setAccountCount] = useState(1);
  const navigation = useNavigation();
  const { user, accounts } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const knownAccountCount = accounts?.length > 0 ? accounts.length : 1;

  const fetchLoans = useCallback(async () => {
    try {
      setLoading(true);
      let nextLoans = [];
      let nextAccountCount = knownAccountCount;

      try {
        const res = await loansAPI.getMyAccountLoans();
        nextLoans = res.data?.loans || [];
        nextAccountCount = Math.max(
          res.data?.accountCount || 1,
          knownAccountCount,
        );
      } catch (accountError) {
        if (
          accountError.response?.status &&
          accountError.response.status !== 404
        ) {
          throw accountError;
        }
        const res = await loansAPI.getMyLoans();
        nextLoans = res.data || [];
      }

      setLoans(nextLoans);
      setAccountCount(nextAccountCount);
    } catch (error) {
      console.error("Error fetching loans:", error);
      setLoans([]);
      setAccountCount(knownAccountCount);
    } finally {
      setLoading(false);
    }
  }, [knownAccountCount]);

  useEffect(() => {
    if (user?.id || user?._id) {
      fetchLoans();
    } else {
      setLoading(false);
    }
  }, [user?.id, user?._id, fetchLoans]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchLoans();
    setRefreshing(false);
  }, [fetchLoans]);

  const totalLoanAmount = loans.reduce(
    (sum, loan) => sum + (loan.amount || 0),
    0,
  );
  const pendingAmount = loans
    .filter((loan) => loan.status !== "closed")
    .reduce((sum, loan) => sum + (loan.outstanding || 0), 0);
  const installmentDue = INSTALLMENT_PER_ACCOUNT * accountCount;
  const loanInterestDue = pendingAmount * 0.01;
  const minimumDue = installmentDue + loanInterestDue;

  const sortedLoans = [...loans].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );
  const repayments = loans
    .flatMap((loan) => loan.repayments || [])
    .map((repayment) => ({
      date: repayment.date,
      amount: repayment.amount,
    }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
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
        <Text style={styles.headerTitle}>{t("member.loans.title")}</Text>
        <Text style={styles.headerSubtitle}>
          {accountCount > 1
            ? t("member.loans.combinedAccounts", { count: accountCount })
            : t("member.loans.thisAccount")}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("member.loans.totalLoans")}</Text>
        <Text style={styles.mainValue}>{formatMoney(totalLoanAmount)}</Text>
        <Text style={styles.sectionNote}>
          {loans.length === 1
            ? t("member.loans.singleLoanNote")
            : t("member.loans.multipleLoansNote", { count: loans.length })}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {t("member.loans.pendingAmount")}
        </Text>
        <Text style={styles.mainValue}>{formatMoney(pendingAmount)}</Text>
        <Text style={styles.sectionNote}>
          {t("member.loans.outstandingNote")}
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {t("member.loans.loanBreakup")}
          </Text>
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => navigation.navigate("Repayments", { repayments })}
          >
            <Text style={styles.viewButtonText}>
              {t("member.loans.viewRepayments")}
            </Text>
            <Icon name="chevron-right" size={20} color="#007AFF" />
          </TouchableOpacity>
        </View>
        {sortedLoans.length === 0 ? (
          <Text style={styles.noData}>{t("member.loans.noLoans")}</Text>
        ) : (
          sortedLoans.map((loan) => {
            const member = loan.memberId;
            const accountLabel = member?.memberId
              ? t("member.loans.accountWithCode", {
                  name: member.name || t("member.loans.accountLabel"),
                  code: member.memberId,
                })
              : user?.memberId
                ? t("member.loans.accountWithCode", {
                    name: user.name || t("member.loans.accountLabel"),
                    code: user.memberId,
                  })
                : null;

            return (
              <View key={loan._id} style={styles.loanRow}>
                <View style={styles.loanRowText}>
                  <Text style={styles.loanDate}>
                    {loan.date
                      ? new Date(loan.date).toLocaleDateString()
                      : t("member.loans.dateUnavailable")}
                  </Text>
                  {accountLabel ? (
                    <Text style={styles.accountLabel}>{accountLabel}</Text>
                  ) : null}
                  <Text style={styles.pendingLabel}>
                    {t("member.loans.pendingLabel", {
                      amount: formatMoney(
                        loan.status === "closed" ? 0 : loan.outstanding,
                      ),
                    })}
                    {loan.status === "closed"
                      ? t("member.loans.closedSuffix")
                      : ""}
                  </Text>
                </View>
                <Text style={styles.loanAmount}>
                  {formatMoney(loan.amount)}
                </Text>
              </View>
            );
          })
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("member.loans.minimumDue")}</Text>
        <Text style={[styles.mainValue, styles.dueValue]}>
          {formatMoney(minimumDue)}
        </Text>
        <Text style={styles.formulaText}>
          {t("member.loans.minimumDueFormula", {
            installment: formatMoney(INSTALLMENT_PER_ACCOUNT),
            count: accountCount,
            accountWord:
              accountCount === 1
                ? t("member.loans.accountSingular")
                : t("member.loans.accountPlural"),
            pending: formatMoney(pendingAmount),
          })}
        </Text>
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>
            {t("member.loans.installment")}
          </Text>
          <Text style={styles.breakdownValue}>
            {formatMoney(installmentDue)}
          </Text>
        </View>
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>
            {t("member.loans.loanInterest1")}
          </Text>
          <Text style={styles.breakdownValue}>
            {formatMoney(loanInterestDue)}
          </Text>
        </View>
      </View>
    </ScrollView>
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
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    marginTop: 6,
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
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
    marginRight: 8,
  },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    backgroundColor: "#e6f2ff",
  },
  viewButtonText: {
    color: "#007AFF",
    marginRight: 2,
    fontWeight: "600",
    fontSize: 13,
  },
  sectionNote: {
    fontSize: 13,
    color: "#888",
    textAlign: "center",
  },
  mainValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#007AFF",
    textAlign: "center",
    marginVertical: 16,
  },
  dueValue: {
    color: "#dc3545",
  },
  formulaText: {
    fontSize: 13,
    color: "#555",
    textAlign: "center",
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  breakdownLabel: {
    fontSize: 15,
    color: "#555",
  },
  breakdownValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  loanRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  loanRowText: {
    flex: 1,
    paddingRight: 12,
  },
  loanDate: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  accountLabel: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  pendingLabel: {
    fontSize: 12,
    color: "#888",
    marginTop: 2,
  },
  loanAmount: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#007AFF",
  },
  noData: {
    fontStyle: "italic",
    color: "#888",
    textAlign: "center",
    paddingVertical: 16,
  },
});
