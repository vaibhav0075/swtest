import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "../../i18n";

export default function ShareBreakupScreen({ navigation, route }) {
  const { t } = useTranslation();
  const accounts = route.params?.accounts || [];
  const total = accounts.reduce(
    (sum, account) => sum + (account.shareValue || 0),
    0,
  );
  const roundedShares = accounts.map((account) =>
    Number((account.shareValue || 0).toFixed(2)),
  );
  const sharesAreEqual =
    accounts.length > 1 &&
    roundedShares.every((value) => value === roundedShares[0]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="chevron-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("member.shareBreakup.title")}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>
            {t("member.shareBreakup.combinedShareValue")}
          </Text>
          <Text style={styles.totalValue}>₹{total.toFixed(2)}</Text>
          {sharesAreEqual && roundedShares[0] !== 0 && (
            <Text style={styles.formulaText}>
              {t("member.shareBreakup.accountsFormula", {
                amount: roundedShares[0].toFixed(2),
                count: accounts.length,
              })}
            </Text>
          )}
        </View>

        {accounts.length === 0 ? (
          <Text style={styles.noData}>{t("member.shareBreakup.noData")}</Text>
        ) : (
          accounts.map((account) => (
            <View key={account.memberId || account.id} style={styles.card}>
              <View style={styles.row}>
                <View style={styles.nameBlock}>
                  <Text style={styles.name}>{account.name}</Text>
                  <Text style={styles.code}>{account.memberId}</Text>
                </View>
                <Text style={styles.amount}>
                  ₹{(account.shareValue || 0).toFixed(2)}
                </Text>
              </View>
              <Text style={styles.math}>
                {t("member.shareBreakup.math", {
                  investment: (account.investmentBalance || 0).toFixed(2),
                  interest: (account.interestEarned || 0).toFixed(2),
                  expenses: (account.expensesShare || 0).toFixed(2),
                })}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "#007AFF",
    paddingTop: 48,
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    flex: 1,
  },
  content: {
    padding: 15,
  },
  totalCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    color: "#666",
  },
  totalValue: {
    marginTop: 6,
    fontSize: 28,
    fontWeight: "bold",
    color: "#007AFF",
  },
  formulaText: {
    marginTop: 6,
    fontSize: 15,
    color: "#555",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nameBlock: {
    flex: 1,
    paddingRight: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  code: {
    marginTop: 2,
    fontSize: 12,
    color: "#888",
  },
  amount: {
    fontSize: 16,
    fontWeight: "700",
    color: "#007AFF",
  },
  math: {
    marginTop: 8,
    fontSize: 13,
    color: "#777",
  },
  noData: {
    textAlign: "center",
    color: "#888",
    fontStyle: "italic",
    padding: 20,
  },
});
