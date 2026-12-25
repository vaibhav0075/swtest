import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from '../../i18n';

export default function AboutScreen({ navigation }) {
  const { t } = useTranslation();
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updating, setUpdating] = useState(false);

  const currentVersion = Constants.expoConfig?.version || '1.0.0';

  const checkForUpdates = async () => {
    try {
      setCheckingUpdate(true);
      const update = await Updates.checkForUpdateAsync();
      
      if (update.isAvailable) {
        Alert.alert(
          t('manage.about.updateAvailable'),
          t('manage.about.updateAvailableMessage'),
          [
            {
              text: t('manage.about.later'),
              style: 'cancel',
            },
            {
              text: t('manage.about.updateNow'),
              onPress: async () => {
                try {
                  setUpdating(true);
                  await Updates.fetchUpdateAsync();
                  await Updates.reloadAsync();
                } catch (error) {
                  console.error('Error updating app:', error);
                  Alert.alert(t('common.error'), t('manage.about.updateFailed'));
                } finally {
                  setUpdating(false);
                }
              },
            },
          ]
        );
      } else {
        Alert.alert(t('manage.about.noUpdates'), t('manage.about.latestVersion'));
      }
    } catch (error) {
      console.error('Error checking for updates:', error);
      Alert.alert(t('common.error'), t('manage.about.checkFailed'));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const openPrivacyPolicy = () => {
    Linking.openURL('https://swanidhi.com/privacy-policy');
  };

  const openTermsOfService = () => {
    Linking.openURL('https://swanidhi.com/terms-of-service');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={28} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('manage.about.title')}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.appInfo}>
          <Icon name="bank" size={64} color="#007AFF" />
          <Text style={styles.appName}>Swanidhi</Text>
          <Text style={styles.appDescription}>{t('manage.about.appDescription')}</Text>
          <Text style={styles.version}>{t('manage.about.versionLabel', { version: currentVersion })}</Text>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.updateButton}
            onPress={checkForUpdates}
            disabled={checkingUpdate || updating}
          >
            {checkingUpdate || updating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Icon name="update" size={24} color="#FFFFFF" />
                <Text style={styles.updateButtonText}>
                  {checkingUpdate ? t('manage.about.checking') : updating ? t('manage.about.updatingLabel') : t('manage.about.checkForUpdates')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.linkItem} onPress={openPrivacyPolicy}>
            <Text style={styles.linkText}>{t('manage.about.privacyPolicy')}</Text>
            <Icon name="chevron-right" size={24} color="#8E8E93" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkItem} onPress={openTermsOfService}>
            <Text style={styles.linkText}>{t('manage.about.termsOfService')}</Text>
            <Icon name="chevron-right" size={24} color="#8E8E93" />
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {t('manage.about.copyright', { year: new Date().getFullYear() })}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    marginTop: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    marginLeft: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  appInfo: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: 16,
  },
  appDescription: {
    fontSize: 16,
    color: '#666666',
    marginTop: 4,
  },
  version: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 8,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    margin: 16,
  },
  updateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  linkText: {
    fontSize: 16,
    color: '#007AFF',
  },
  footer: {
    alignItems: 'center',
    marginTop: 'auto',
    padding: 16,
  },
  footerText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
}); 
