import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTranslation } from "../../i18n";
import { authAPI } from "../../services/api";

const genPassword = () => Math.random().toString(36).slice(-8);

export default function PasswordResetRequestsScreen({ navigation }) {
  const { t } = useTranslation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await authAPI.getResetRequests();
      setRequests(res?.data || []);
    } catch (error) {
      console.error("Load reset requests error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openReset = (request) => {
    setSelected(request);
    setPassword(genPassword());
  };

  // Copy the new password and open WhatsApp to send it to the member.
  const deliverViaWhatsApp = async (phone, pwd) => {
    const message = `${t("settings.whatsappMsg")}\n\n${pwd}\n\n${t("settings.whatsappNote")}`;
    const digits = String(phone).replace(/\D/g, "");
    const withCc = digits.length === 10 ? `91${digits}` : digits;
    const text = encodeURIComponent(message);
    try {
      await Clipboard.setStringAsync(pwd);
    } catch (e) {
      console.error("Clipboard error:", e);
    }
    try {
      await Linking.openURL(`whatsapp://send?phone=${withCc}&text=${text}`);
    } catch (e) {
      try {
        await Linking.openURL(`https://wa.me/${withCc}?text=${text}`);
      } catch (err) {
        Alert.alert(t("common.error"), t("settings.whatsappFailed"));
      }
    }
  };

  const handleResolve = async () => {
    if (!selected) return;
    const memberPhone = selected.phone;
    try {
      setSubmitting(true);
      const res = await authAPI.resolveResetRequest(selected._id, {
        newPassword: password.trim(),
      });
      const np = res?.data?.newPassword || password.trim();
      setRequests((prev) => prev.filter((r) => r._id !== selected._id));
      setSelected(null);
      await deliverViaWhatsApp(memberPhone, np);
    } catch (error) {
      Alert.alert(
        t("common.error"),
        error.response?.data?.message || t("settings.resetFailed"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "";
    return new Date(value).toLocaleString();
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{item.name}</Text>
        <Text style={styles.cardPhone}>{item.phone}</Text>
        <Text style={styles.cardDate}>
          {t("settings.requestedAt")}: {formatDate(item.createdAt)}
        </Text>
      </View>
      <TouchableOpacity style={styles.resetBtn} onPress={() => openReset(item)}>
        <Text style={styles.resetBtnText}>{t("settings.resetAndSend")}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("settings.resetRequests")}</Text>
        <View style={styles.backButton} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#007AFF" />
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={
            requests.length === 0 ? styles.emptyContainer : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {t("settings.resetRequestsEmpty")}
            </Text>
          }
        />
      )}

      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t("settings.resetAndSend")}</Text>
            {selected && (
              <Text style={styles.modalSubtitle}>
                {selected.name} • {selected.phone}
              </Text>
            )}
            <Text style={styles.modalLabel}>
              {t("settings.newPasswordLabel")}
            </Text>
            <TextInput
              style={[styles.modalInput, { color: "black" }]}
              value={password}
              onChangeText={setPassword}
              placeholder={t("settings.newPasswordHint")}
              placeholderTextColor="#999"
              autoCapitalize="none"
              editable={!submitting}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancel]}
                onPress={() => setSelected(null)}
                disabled={submitting}
              >
                <Text style={styles.modalCancelText}>{t("common.cancel")}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalConfirm]}
                onPress={handleResolve}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.modalConfirmText}>
                    {t("common.confirm")}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 12,
    paddingTop: 40,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    padding: 12,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 15,
    color: "#8E8E93",
    textAlign: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardInfo: {
    flex: 1,
    marginRight: 12,
  },
  cardName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
  },
  cardPhone: {
    fontSize: 14,
    color: "#3C3C43",
    marginTop: 2,
  },
  cardDate: {
    fontSize: 12,
    color: "#8E8E93",
    marginTop: 4,
  },
  resetBtn: {
    backgroundColor: "#007AFF",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  resetBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#8E8E93",
    marginTop: 4,
  },
  modalLabel: {
    fontSize: 14,
    color: "#3C3C43",
    marginTop: 16,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: "#F2F2F7",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    minWidth: 90,
    alignItems: "center",
  },
  modalCancel: {
    backgroundColor: "#F2F2F7",
    marginRight: 10,
  },
  modalCancelText: {
    color: "#3C3C43",
    fontSize: 15,
    fontWeight: "600",
  },
  modalConfirm: {
    backgroundColor: "#007AFF",
  },
  modalConfirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});
