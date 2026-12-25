import Constants from "expo-constants";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../i18n";
import { maintenanceAPI } from "../../services/api";

const getSettingsItems = (t) => [
  {
    id: "1",
    title: t("settings.changePassword"),
    icon: "lock",
    color: "#007AFF",
    action: "changePassword",
  },
  {
    id: "2",
    title: t("settings.notificationSettings"),
    icon: "bell",
    color: "#FF9500",
    action: "notifications",
  },
  {
    id: "3",
    title: t("settings.appSettings"),
    icon: "cog",
    color: "#8E8E93",
    action: "appSettings",
  },
  {
    id: "4",
    title: t("settings.about"),
    icon: "information",
    color: "#34C759",
    action: "about",
  },
];

export default function SettingsScreen({ navigation }) {
  const { logout, user } = useAuth();
  const { t } = useTranslation();
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const settingsItems = getSettingsItems(t);

  useEffect(() => {
    const loadStatus = async () => {
      try {
        const res = await maintenanceAPI.getStatus();
        setMaintenanceEnabled(Boolean(res?.data?.enabled));
      } catch (e) {}
    };
    loadStatus();
  }, []);

  const toggleMaintenance = async () => {
    if (user?.role !== "admin") return;
    try {
      setSaving(true);
      const next = !maintenanceEnabled;
      const res = await maintenanceAPI.setStatus(next);
      setMaintenanceEnabled(Boolean(res?.data?.enabled));
      Alert.alert(
        t("common.success"),
        next
          ? t("settings.maintenanceEnabled")
          : t("settings.maintenanceDisabled"),
      );
    } catch (e) {
      Alert.alert(t("common.error"), t("settings.maintenanceFailed"));
    } finally {
      setSaving(false);
    }
  };

  const handleAction = (action) => {
    switch (action) {
      case "changePassword":
        navigation.navigate("ChangePassword");
        break;
      case "notifications":
        navigation.navigate("SendNotification");
        break;
      case "appSettings":
        navigation.navigate("AppSettings");
        break;
      case "about":
        navigation.navigate("About");
        break;
      default:
        break;
    }
  };

  const handleLogout = () => {
    Alert.alert(
      t("settings.logout"),
      t("settings.logoutConfirm"),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("settings.logout"),
          style: "destructive",
          onPress: async () => {
            try {
              await logout();
              navigation.reset({
                index: 0,
                routes: [{ name: "Login" }],
              });
            } catch (error) {
              console.error("Logout error:", error);
              Alert.alert(t("common.error"), t("settings.logoutFailed"));
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const renderSettingItem = (item) => (
    <TouchableOpacity
      key={item.id}
      style={styles.settingItem}
      onPress={() => handleAction(item.action)}
    >
      <View style={[styles.iconContainer, { backgroundColor: item.color }]}>
        <Icon name={item.icon} size={24} color="#FFFFFF" />
      </View>
      <Text style={styles.settingTitle}>{item.title}</Text>
      <Icon name="chevron-right" size={24} color="#8E8E93" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("settings.title")}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          {settingsItems.map(renderSettingItem)}

          {user?.role === "admin" && (
            <TouchableOpacity
              style={styles.settingItem}
              onPress={toggleMaintenance}
              disabled={saving}
            >
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: maintenanceEnabled ? "#FF3B30" : "#34C759",
                  },
                ]}
              >
                <Icon name="tools" size={24} color="#FFFFFF" />
              </View>
              <Text style={styles.settingTitle}>
                {maintenanceEnabled
                  ? t("settings.disableMaintenance")
                  : t("settings.enableMaintenance")}
              </Text>
              <Icon name="chevron-right" size={24} color="#8E8E93" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigation.navigate("ManageMembers")}
          >
            <View
              style={[styles.iconContainer, { backgroundColor: "#007AFF" }]}
            >
              <Icon name="account-group" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.settingTitle}>
              {t("settings.manageMembers")}
            </Text>
            <Icon name="chevron-right" size={24} color="#8E8E93" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigation.navigate("SendNotification")}
          >
            <View
              style={[styles.iconContainer, { backgroundColor: "#FF9500" }]}
            >
              <Icon name="bell-plus" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.settingTitle}>
              {t("notify.admin.sendTitle")}
            </Text>
            <Icon name="chevron-right" size={24} color="#8E8E93" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigation.navigate("PasswordResetRequests")}
          >
            <View
              style={[styles.iconContainer, { backgroundColor: "#AF52DE" }]}
            >
              <Icon name="lock-reset" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.settingTitle}>
              {t("settings.resetRequests")}
            </Text>
            <Icon name="chevron-right" size={24} color="#8E8E93" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Icon name="logout" size={24} color="#FF3B30" />
        <Text style={styles.logoutText}>{t("settings.logout")}</Text>
      </TouchableOpacity>

      <View style={styles.versionContainer}>
        <Text style={styles.versionText}>
          {t("settings.version")} {Constants.expoConfig?.version || "1.0.1"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F7",
    marginTop: 30,
  },
  header: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000000",
  },
  section: {
    backgroundColor: "#FFFFFF",
    marginTop: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 8,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  settingTitle: {
    flex: 1,
    fontSize: 16,
    color: "#000000",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    marginTop: 8,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
  },
  logoutText: {
    fontSize: 16,
    color: "#FF3B30",
    marginLeft: 8,
  },
  versionContainer: {
    paddingVertical: 12,
    paddingBottom: 24,
    alignItems: "center",
  },
  versionText: {
    fontSize: 14,
    color: "#8E8E93",
  },
});
