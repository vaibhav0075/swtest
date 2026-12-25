import { useState } from "react";
import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../i18n";
import { authAPI } from "../../services/api";

export default function ChangePasswordScreen({ navigation }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert(t("common.error"), t("member.changePassword.fillAllFields"));
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        t("common.error"),
        t("member.changePassword.passwordsMismatch"),
      );
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(t("common.error"), t("member.changePassword.minLength"));
      return;
    }

    try {
      setLoading(true);
      await authAPI.changePassword({
        memberId: user.memberId,
        currentPassword,
        newPassword,
      });
      Alert.alert(t("common.success"), t("member.changePassword.success"), [
        {
          text: t("common.ok"),
          onPress: () => {
            navigation.goBack();
          },
        },
      ]);
    } catch (error) {
      Alert.alert(
        t("common.error"),
        error.response?.data?.message || t("member.changePassword.failed"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.title}>{t("member.changePassword.title")}</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            {t("member.changePassword.currentPassword")}
          </Text>
          <TextInput
            style={[styles.input, { color: "black" }]}
            placeholder={t("member.changePassword.enterCurrent")}
            placeholderTextColor="black"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            {t("member.changePassword.newPassword")}
          </Text>
          <TextInput
            style={[styles.input, { color: "black" }]}
            placeholder={t("member.changePassword.enterNew")}
            placeholderTextColor="black"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            {t("member.changePassword.confirmNewPassword")}
          </Text>
          <TextInput
            style={[styles.input, { color: "black" }]}
            placeholder={t("member.changePassword.confirmNew")}
            placeholderTextColor="black"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleChangePassword}
          disabled={loading}
        >
          {loading ? (
            <Text style={styles.buttonText}>
              {t("member.changePassword.updating")}
            </Text>
          ) : (
            <Text style={styles.buttonText}>
              {t("member.changePassword.updatePassword")}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000000",
  },
  form: {
    padding: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    color: "#333",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    fontSize: 16,
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
