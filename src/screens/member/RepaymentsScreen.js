import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "../../i18n";

const formatMoney = (value) => `₹${Number(value || 0).toFixed(2)}`;

export default function RepaymentsScreen({ navigation, route }) {
  const { t } = useTranslation();
  const repayments = [...(route.params?.repayments || [])].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="chevron-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("member.repayments.title")}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {repayments.length === 0 ? (
          <Text style={styles.noData}>{t("member.repayments.noData")}</Text>
        ) : (
          repayments.map((repayment, index) => (
            <View
              key={`${repayment.date}-${repayment.amount}-${index}`}
              style={styles.row}
            >
              <Text style={styles.date}>
                {repayment.date
                  ? new Date(repayment.date).toLocaleDateString()
                  : t("member.repayments.dateUnavailable")}
              </Text>
              <Text style={styles.amount}>{formatMoney(repayment.amount)}</Text>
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
  },
  content: {
    padding: 15,
  },
  row: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  date: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  amount: {
    fontSize: 16,
    fontWeight: "700",
    color: "#007AFF",
  },
  noData: {
    textAlign: "center",
    color: "#888",
    fontStyle: "italic",
    padding: 20,
  },
});
