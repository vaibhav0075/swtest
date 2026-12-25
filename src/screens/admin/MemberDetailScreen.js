import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTranslation } from '../../i18n';

const API_URL = 'https://swanidhi-backend.onrender.com/api';

export default function MemberDetailScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { member: initialMember } = route.params;
  console.log('Initial Member object:', initialMember);
  const [member, setMember] = useState(initialMember);
  const [loading, setLoading] = useState(false);
  const [installments, setInstallments] = useState([]);
  const [installmentsLoading, setInstallmentsLoading] = useState(true);
  const [activeLoans, setActiveLoans] = useState([]);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [loanLoading, setLoanLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMemberData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await axios.get(`${API_URL}/auth/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Find the specific member from the response
      const memberData = response.data.find(m => m.memberId === initialMember.memberId);
      if (memberData) {
        setMember(memberData);
      } else {
        Alert.alert(t('common.error'), t('manage.memberDetail.memberNotFound'));
      }
    } catch (error) {
      console.error('Error fetching member data:', error);
      Alert.alert(t('common.error'), t('manage.memberDetail.fetchMemberFailed'));
    }
  };

  const fetchActiveLoans = async () => {
    try {
      setLoanLoading(true);
      const token = await AsyncStorage.getItem('token');
      console.log('Fetching loans for member ID:', initialMember._id);
      const response = await axios.get(`${API_URL}/loans/member/${initialMember._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Find all active loans
      const actives = response.data.filter(loan => loan.status === 'active');
      setActiveLoans(actives);
      if (actives.length > 0) {
        setSelectedLoan(actives[0]);
      } else {
        setSelectedLoan(null);
      }
    } catch (error) {
      console.error('Error fetching active loans:', error.response || error.message || error);
      Alert.alert(t('common.error'), t('manage.memberDetail.fetchLoansFailed'));
    } finally {
      setLoanLoading(false);
    }
  };

  const fetchInstallments = async () => {
    try {
      setInstallmentsLoading(true);
      const token = await AsyncStorage.getItem('token');
      console.log('Fetching installments for member ID:', initialMember._id);
      const response = await axios.get(`${API_URL}/installments/member/${initialMember._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInstallments(response.data);
    } catch (error) {
      console.error('Error fetching installments:', error.response || error.message || error);
      Alert.alert(t('common.error'), t('manage.memberDetail.fetchInstallmentsFailed'));
    } finally {
      setInstallmentsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchMemberData(),
      fetchActiveLoans(),
      fetchInstallments()
    ]);
    setRefreshing(false);
  }, [fetchMemberData, fetchActiveLoans, fetchInstallments]);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchMemberData();
      fetchActiveLoans();
      fetchInstallments();
    }, [])
  );

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FF3B30" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('manage.memberDetail.memberInformation')}</Text>
        <View style={styles.infoItem}>
          <Text style={styles.label}>{t('common.name')}</Text>
          <Text style={styles.value}>{member.name}</Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={styles.label}>{t('common.phone')}</Text>
          <Text style={styles.value}>{member.phone}</Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={styles.label}>{t('manage.memberDetail.memberId')}</Text>
          <Text style={styles.value}>{member.memberId}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('manage.memberDetail.activeLoan')}</Text>
        {loanLoading ? (
          <ActivityIndicator size="small" color="#007AFF" />
        ) : activeLoans.length > 0 ? (
          <>
            <Text style={styles.label}>{t('manage.memberDetail.selectLoan')}</Text>
            <View style={styles.selectBox}>
              <Picker
                selectedValue={selectedLoan ? selectedLoan._id : ''}
                onValueChange={(itemValue) => {
                  const loan = activeLoans.find(l => l._id === itemValue);
                  setSelectedLoan(loan);
                }}>
                {activeLoans.map(loan => (
                  <Picker.Item
                    key={loan._id}
                    label={`₹${loan.amount} | ${loan.date ? new Date(loan.date).toLocaleDateString() : ''}`}
                    value={loan._id}
                  />
                ))}
              </Picker>
            </View>
            {selectedLoan && (
              <>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>{t('manage.memberDetail.originalAmount')}</Text>
                  <Text style={styles.value}>₹{selectedLoan.amount}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>{t('manage.memberDetail.deduction')}</Text>
                  <Text style={styles.value}>₹{selectedLoan.deduction}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>{t('manage.memberDetail.netAmount')}</Text>
                  <Text style={styles.value}>₹{selectedLoan.netAmount}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>{t('manage.memberDetail.interestRate')}</Text>
                  <Text style={styles.value}>{selectedLoan.interestRate}%</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>{t('manage.memberDetail.outstandingAmount')}</Text>
                  <Text style={styles.value}>₹{selectedLoan.outstanding}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.label}>{t('common.date')}</Text>
                  <Text style={styles.value}>{new Date(selectedLoan.date).toLocaleDateString()}</Text>
                </View>
              </>
            )}
          </>
        ) : (
          <Text style={styles.noData}>{t('manage.memberDetail.noActiveLoan')}</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('manage.memberDetail.recentInstallments')}</Text>
        {installmentsLoading ? (
          <ActivityIndicator size="small" color="#007AFF" />
        ) : installments.length > 0 ? (
          <>
            {installments.slice(0, 5).map((installment) => (
              <View key={installment._id} style={styles.installmentItem}>
                <Text style={styles.installmentAmount}>₹{installment.amount}</Text>
                <Text style={styles.installmentDate}>
                  {new Date(installment.date).toLocaleDateString()}
                </Text>
              </View>
            ))}
            <View style={styles.infoItem}>
              <Text style={styles.label}>{t('manage.memberDetail.totalInstallments')}</Text>
              <Text style={styles.value}>{installments.length}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.label}>{t('manage.memberDetail.totalAmount')}</Text>
              <Text style={styles.value}>
                ₹{installments.reduce((sum, inst) => sum + inst.amount, 0)}
              </Text>
            </View>
          </>
        ) : (
          <Text style={styles.noData}>{t('manage.memberDetail.noInstallments')}</Text>
        )}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.historyButton]}
          onPress={() => navigation.navigate('History', { 
            memberId: member._id,
            type: 'loan',
            memberName: member.name
          })}
        >
          <Text style={styles.actionButtonText}>{t('manage.memberDetail.viewLoanHistory')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.historyButton]}
          onPress={() => navigation.navigate('History', { 
            memberId: member._id,
            type: 'installment',
            memberName: member.name
          })}
        >
          <Text style={styles.actionButtonText}>{t('manage.memberDetail.viewInstallmentHistory')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  section: {
    backgroundColor: 'white',
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
    marginHorizontal: 10,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: {
    fontSize: 16,
    color: '#666',
  },
  value: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  selectBox: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    marginBottom: 15,
  },
  noData: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    padding: 10,
  },
  installmentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  installmentAmount: {
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
  },
  installmentDate: {
    fontSize: 14,
    color: '#666',
  },
  actions: {
    padding: 15,
    marginBottom: 20,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  historyButton: {
    backgroundColor: '#34C759',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
}); 
