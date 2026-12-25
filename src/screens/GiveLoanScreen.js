import DateTimePicker from "@react-native-community/datetimepicker";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useApi } from "../hooks/useApi";
import { useTranslation } from "../i18n";
import { loansAPI } from "../services/api";

const GiveLoanScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { member } = route.params;
  const { t } = useTranslation();

  const [amount, setAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { loading, error, execute: createLoan } = useApi(loansAPI.create);

  const handleSubmit = async () => {
    if (!amount || !interestRate) {
      Alert.alert(t("common.error"), t("shared.giveLoan.fillAllFields"));
      return;
    }

    try {
      await createLoan({
        memberId: member._id,
        amount: parseFloat(amount),
        interestRate: parseFloat(interestRate),
        date: date.toISOString(),
      });

      Alert.alert(
        t("common.success"),
        t("shared.giveLoan.loanCreatedSuccess"),
        [{ text: t("common.ok"), onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      Alert.alert(
        t("common.error"),
        error.response?.data?.message || t("shared.giveLoan.loanCreateFailed"),
      );
    }
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Reset input fields on refresh
    setAmount("");
    setInterestRate("");
    setDate(new Date());
    setRefreshing(false);
  }, []);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>{t("shared.giveLoan.title")}</Text>
        <Text style={styles.subtitle}>{member.name}</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>{t("shared.giveLoan.amountLabel")}</Text>
          <TextInput
            style={[styles.input, { color: "black" }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder={t("shared.giveLoan.amountPlaceholder")}
            placeholderTextColor="black"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            {t("shared.giveLoan.interestRateLabel")}
          </Text>
          <TextInput
            style={[styles.input, { color: "black" }]}
            value={interestRate}
            onChangeText={setInterestRate}
            keyboardType="numeric"
            placeholder={t("shared.giveLoan.interestRatePlaceholder")}
            placeholderTextColor="black"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>{t("common.date")}</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateButtonText}>
              {date.toLocaleDateString()}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={onDateChange}
            />
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading
              ? t("shared.giveLoan.creating")
              : t("shared.giveLoan.submit")}
          </Text>
        </TouchableOpacity>

        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    paddingTop: 20,
  },
  header: {
    backgroundColor: "white",
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  form: {
    backgroundColor: "white",
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
  },
  dateButtonText: {
    fontSize: 16,
    color: "#333",
  },
  submitButton: {
    backgroundColor: "#007AFF",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 16,
  },
  submitButtonDisabled: {
    backgroundColor: "#ccc",
  },
  submitButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  errorText: {
    color: "#ff4444",
    textAlign: "center",
    marginTop: 16,
  },
});

export default GiveLoanScreen;
