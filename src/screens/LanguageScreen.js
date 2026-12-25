import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "../i18n";

const LANGUAGES = [
  { code: "en", native: "English", key: "settings.languageEnglish" },
  { code: "hi", native: "हिंदी", key: "settings.languageHindi" },
];

export default function LanguageScreen({ navigation }) {
  const { t, language, setLanguage } = useTranslation();

  const handleSelect = (code) => {
    setLanguage(code);
    navigation.goBack();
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
        <Text style={styles.title}>{t("settings.selectLanguage")}</Text>
      </View>

      <View style={styles.section}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.code}
            style={styles.settingItem}
            onPress={() => handleSelect(lang.code)}
          >
            <View style={styles.textContainer}>
              <Text style={styles.settingTitle}>{lang.native}</Text>
              <Text style={styles.settingSubtitle}>{t(lang.key)}</Text>
            </View>
            {language === lang.code && (
              <Icon name="check" size={22} color="#007AFF" />
            )}
          </TouchableOpacity>
        ))}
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
    paddingTop: 40,
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000000",
  },
  section: {
    backgroundColor: "#FFFFFF",
    marginTop: 20,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  textContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    color: "#000000",
  },
  settingSubtitle: {
    fontSize: 12,
    color: "#8E8E93",
  },
});
