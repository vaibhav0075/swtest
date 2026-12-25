import React, { useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n';
import { authAPI } from '../../services/api';

export default function ChangePasswordScreen({ navigation }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert(t('common.error'), t('manage.changePassword.fillAllFields'));
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        t('common.error'),
        t('manage.changePassword.passwordsDoNotMatch')
      );
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(
        t('common.error'),
        t('manage.changePassword.passwordMinLength')
      );
      return;
    }

    try {
      setLoading(true);
      await authAPI.changePassword({
        memberId: user.memberId,
        currentPassword,
        newPassword,
      });

      Alert.alert(
        t('common.success'),
        t('manage.changePassword.changedSuccess'),
        [
          {
            text: t('common.ok'),
            onPress: () => {
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Change password error:', error);
      Alert.alert(
        t('common.error'),
        error.response?.data?.message || t('manage.changePassword.changeFailed')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.label}>
          {t('manage.changePassword.currentPassword')}
        </Text>
        <TextInput
          style={[styles.input, { color: 'black' }]}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder={t('manage.changePassword.enterCurrentPassword')}
          placeholderTextColor="black"
          secureTextEntry
          editable={!loading}
        />

        <Text style={styles.label}>{t('manage.changePassword.newPassword')}</Text>
        <TextInput
          style={[styles.input, { color: 'black' }]}
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder={t('manage.changePassword.enterNewPassword')}
          placeholderTextColor="black"
          secureTextEntry
          editable={!loading}
        />

        <Text style={styles.label}>
          {t('manage.changePassword.confirmPassword')}
        </Text>
        <TextInput
          style={[styles.input, { color: 'black' }]}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder={t('manage.changePassword.confirmNewPassword')}
          placeholderTextColor="black"
          secureTextEntry
          editable={!loading}
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleChangePassword}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading
              ? t('manage.changePassword.changingPassword')
              : t('manage.changePassword.changePassword')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  form: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  input: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
