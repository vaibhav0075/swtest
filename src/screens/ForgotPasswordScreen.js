import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useTranslation } from "../i18n";
import { authAPI } from "../services/api";

export default function ForgotPasswordScreen({ navigation }) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!phone.trim()) {
      Alert.alert(t("common.error"), t("auth.enterMobile"));
      return;
    }
    try {
      setSubmitting(true);
      await authAPI.forgotPassword({
        name: name.trim(),
        phone: phone.trim(),
      });
      Alert.alert(t("auth.requestSent"), t("auth.requestSentMsg"), [
        { text: t("common.ok"), onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert(
        t("common.error"),
        error.response?.data?.message || t("auth.requestFailed"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("auth.forgotPassword")}</Text>
        <View style={styles.backButton} />
      </View>

      <Text style={styles.hint}>{t("auth.forgotHint")}</Text>

      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, { color: "black" }]}
          placeholder={t("auth.nameOptional")}
          placeholderTextColor="black"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          editable={!submitting}
        />
        <TextInput
          style={[styles.input, { color: "black" }]}
          placeholder={t("auth.mobileNumber")}
          placeholderTextColor="black"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={10}
          editable={!submitting}
        />
        <TouchableOpacity
          style={[styles.button, submitting && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>{t("auth.sendRequest")}</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  hint: {
    fontSize: 15,
    color: "#666",
    marginBottom: 25,
    lineHeight: 22,
  },
  inputContainer: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
  },
  input: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonDisabled: {
    backgroundColor: "#999",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});
