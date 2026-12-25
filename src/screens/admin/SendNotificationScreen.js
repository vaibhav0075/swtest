import { useEffect, useMemo, useState } from "react";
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
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "../../i18n";
import { membersAPI, notificationsAPI } from "../../services/api";

const TEMPLATES = [
  { key: "loanApproved", category: "loan" },
  { key: "repaymentReceived", category: "loan" },
  { key: "outstandingReminder", category: "loan" },
  { key: "installmentDue", category: "installment" },
  { key: "installmentReceived", category: "installment" },
  { key: "interestDistributed", category: "installment" },
  { key: "accountCreated", category: "general" },
  { key: "maintenance", category: "general" },
  { key: "fundUpdate", category: "general" },
  { key: "accountSummary", category: "summary" },
];

const CATEGORIES = ["loan", "installment", "general", "summary"];

export default function SendNotificationScreen({ navigation }) {
  const { t } = useTranslation();
  const [selectedTemplate, setSelectedTemplate] = useState("custom");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [members, setMembers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const loadMembers = async () => {
      try {
        const res = await membersAPI.getAll();
        setMembers(res.data || []);
      } catch (e) {
        // ignore
      }
    };
    loadMembers();
  }, []);

  const applyTemplate = (key) => {
    setSelectedTemplate(key);
    if (key === "custom") {
      setTitle("");
      setBody("");
      return;
    }
    setTitle(t(`notify.templates.${key}.title`));
    setBody(t(`notify.templates.${key}.body`));
  };

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return members;
    return members.filter(
      (m) =>
        (m.name || "").toLowerCase().includes(term) ||
        String(m.memberId || "").toLowerCase().includes(term),
    );
  }, [members, search]);

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert(t("notify.admin.sendTitle"), t("notify.admin.enterTitleMessage"));
      return;
    }
    if (audience === "specific" && selectedIds.length === 0) {
      Alert.alert(t("notify.admin.sendTitle"), t("notify.admin.selectAtLeastOne"));
      return;
    }
    try {
      setSending(true);
      await notificationsAPI.send({
        title: title.trim(),
        body: body.trim(),
        type: selectedTemplate,
        targetType: audience,
        recipientIds: audience === "specific" ? selectedIds : [],
      });
      Alert.alert(t("notify.admin.sendTitle"), t("notify.admin.sentSuccess"), [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert(t("notify.admin.sendTitle"), t("notify.admin.sendFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.title}>{t("notify.admin.sendTitle")}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Template picker */}
        <Text style={styles.sectionLabel}>{t("notify.admin.template")}</Text>
        <TouchableOpacity
          style={[
            styles.customChip,
            selectedTemplate === "custom" && styles.chipActive,
          ]}
          onPress={() => applyTemplate("custom")}
        >
          <Icon
            name="pencil-outline"
            size={16}
            color={selectedTemplate === "custom" ? "#FFFFFF" : "#007AFF"}
          />
          <Text
            style={[
              styles.customChipText,
              selectedTemplate === "custom" && styles.chipTextActive,
            ]}
          >
            {t("notify.categories.custom")}
          </Text>
        </TouchableOpacity>

        {CATEGORIES.map((category) => (
          <View key={category} style={styles.categoryBlock}>
            <Text style={styles.categoryLabel}>
              {t(`notify.categories.${category}`)}
            </Text>
            <View style={styles.chipRow}>
              {TEMPLATES.filter((tpl) => tpl.category === category).map(
                (tpl) => {
                  const active = selectedTemplate === tpl.key;
                  return (
                    <TouchableOpacity
                      key={tpl.key}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => applyTemplate(tpl.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {t(`notify.templates.${tpl.key}.title`)}
                      </Text>
                    </TouchableOpacity>
                  );
                },
              )}
            </View>
          </View>
        ))}

        {/* Title & message */}
        <Text style={styles.sectionLabel}>{t("notify.admin.titleLabel")}</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder={t("notify.admin.titlePlaceholder")}
          placeholderTextColor="#8E8E93"
        />

        <Text style={styles.sectionLabel}>{t("notify.admin.messageLabel")}</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={body}
          onChangeText={setBody}
          placeholder={t("notify.admin.messagePlaceholder")}
          placeholderTextColor="#8E8E93"
          multiline
        />

        {/* Audience */}
        <Text style={styles.sectionLabel}>{t("notify.admin.audience")}</Text>
        <View style={styles.segment}>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              audience === "all" && styles.segmentActive,
            ]}
            onPress={() => setAudience("all")}
          >
            <Text
              style={[
                styles.segmentText,
                audience === "all" && styles.segmentTextActive,
              ]}
            >
              {t("notify.admin.allUsers")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentButton,
              audience === "specific" && styles.segmentActive,
            ]}
            onPress={() => setAudience("specific")}
          >
            <Text
              style={[
                styles.segmentText,
                audience === "specific" && styles.segmentTextActive,
              ]}
            >
              {t("notify.admin.specificUsers")}
            </Text>
          </TouchableOpacity>
        </View>

        {audience === "specific" && (
          <View style={styles.membersBlock}>
            <TextInput
              style={styles.input}
              value={search}
              onChangeText={setSearch}
              placeholder={t("notify.admin.searchMembers")}
              placeholderTextColor="#8E8E93"
            />
            {selectedIds.length > 0 && (
              <Text style={styles.selectedCount}>
                {t("notify.admin.recipients", { count: selectedIds.length })}
              </Text>
            )}
            {filteredMembers.length === 0 ? (
              <Text style={styles.noMembers}>
                {t("notify.admin.noMembers")}
              </Text>
            ) : (
              filteredMembers.map((member) => {
                const checked = selectedIds.includes(member._id);
                return (
                  <TouchableOpacity
                    key={member._id}
                    style={styles.memberRow}
                    onPress={() => toggleMember(member._id)}
                  >
                    <Icon
                      name={checked ? "checkbox-marked" : "checkbox-blank-outline"}
                      size={22}
                      color={checked ? "#007AFF" : "#8E8E93"}
                    />
                    <View style={styles.memberInfo}>
                      <Text style={styles.memberName}>{member.name}</Text>
                      <Text style={styles.memberId}>{member.memberId}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.sendButton, sending && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.sendButtonText}>{t("notify.admin.send")}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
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
    paddingTop: 40,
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
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#8E8E93",
    textTransform: "uppercase",
    marginTop: 20,
    marginBottom: 8,
  },
  customChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#007AFF",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  customChipText: {
    marginLeft: 6,
    color: "#007AFF",
    fontWeight: "600",
  },
  categoryBlock: {
    marginTop: 14,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3A3A3C",
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  chip: {
    borderWidth: 1,
    borderColor: "#007AFF",
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
  },
  chipActive: {
    backgroundColor: "#007AFF",
  },
  chipText: {
    color: "#007AFF",
    fontSize: 13,
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#000000",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  segment: {
    flexDirection: "row",
    backgroundColor: "#E5E5EA",
    borderRadius: 8,
    padding: 3,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  segmentActive: {
    backgroundColor: "#FFFFFF",
  },
  segmentText: {
    fontSize: 14,
    color: "#3A3A3C",
    fontWeight: "600",
  },
  segmentTextActive: {
    color: "#007AFF",
  },
  membersBlock: {
    marginTop: 14,
  },
  selectedCount: {
    marginTop: 8,
    fontSize: 13,
    color: "#007AFF",
    fontWeight: "600",
  },
  noMembers: {
    marginTop: 12,
    fontSize: 14,
    color: "#8E8E93",
    textAlign: "center",
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EFEFF4",
  },
  memberInfo: {
    marginLeft: 12,
  },
  memberName: {
    fontSize: 15,
    color: "#000000",
    fontWeight: "500",
  },
  memberId: {
    fontSize: 12,
    color: "#8E8E93",
  },
  sendButton: {
    backgroundColor: "#007AFF",
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 30,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
