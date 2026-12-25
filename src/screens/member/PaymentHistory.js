import React, { useCallback, useEffect, useState } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n';
import { authAPI, installmentsAPI, loansAPI } from '../../services/api';

const FILTERS = [
  { id: 'all', labelKey: 'member.paymentHistory.filterAll' },
  { id: 'Installment', labelKey: 'member.paymentHistory.filterInstallment' },
  { id: 'Interest', labelKey: 'member.paymentHistory.filterInterest' },
  { id: 'Repayment', labelKey: 'member.paymentHistory.filterRepayment' },
];

const formatMoney = (value) => `₹${Number(value || 0).toFixed(2)}`;

const accountLabelFor = (member, fallback, t) => {
  if (member?.memberId) {
    return t('member.paymentHistory.accountWithCode', {
      name: member.name || t('member.paymentHistory.accountLabel'),
      code: member.memberId,
    });
  }
  if (fallback?.memberId) {
    return t('member.paymentHistory.accountWithCode', {
      name: fallback.name || t('member.paymentHistory.accountLabel'),
      code: fallback.memberId,
    });
  }
  return '';
};

const isThisMonth = (date) => {
  if (!date || Number.isNaN(date.getTime())) {
    return false;
  }
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
};

export default function PaymentHistory() {
  const { t } = useTranslation();
  const { user, accounts, phone } = useAuth();
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const accountList = accounts?.length > 0 ? accounts : (user ? [user] : []);

  const typeLabel = (type) =>
    ({
      Installment: t('member.paymentHistory.filterInstallment'),
      Repayment: t('member.paymentHistory.filterRepayment'),
      Interest: t('member.paymentHistory.filterInterest'),
    })[type] || type;

  const fetchPayments = useCallback(async () => {
    try {
      const userId = user?.id || user?._id;
      if (!userId) {
        setPayments([]);
        return;
      }
      const accountsToLoad = accounts?.length > 0 ? accounts : (user ? [user] : []);

      let installments = [];
      let loans = [];

      try {
        const [installmentsRes, loansRes] = await Promise.all([
          installmentsAPI.getMyAccountInstallments(),
          loansAPI.getMyAccountLoans(),
        ]);
        installments = installmentsRes.data || [];
        loans = loansRes.data?.loans || [];
      } catch (combinedError) {
        const missingRoute = !combinedError.response?.status || combinedError.response.status === 404;
        if (!missingRoute) {
          throw combinedError;
        }

        if (phone && accountsToLoad.length > 0) {
          const perAccount = await Promise.all(accountsToLoad.map(async (account) => {
            try {
              const loginRes = await authAPI.loginByPhone({
                phone,
                memberId: account.memberId,
              });
              const token = loginRes.data?.token;
              if (!token) {
                return { installments: [], loans: [] };
              }
              const [installmentsRes, loansRes] = await Promise.all([
                installmentsAPI.getMyInstallmentsWithToken(token),
                loansAPI.getMyLoansWithToken(token),
              ]);
              return {
                installments: (installmentsRes.data || []).map((item) => ({
                  ...item,
                  accountFallback: account,
                })),
                loans: (loansRes.data || []).map((loan) => ({
                  ...loan,
                  accountFallback: account,
                })),
              };
            } catch (accountError) {
              console.error('Error loading account payments:', account.memberId, accountError);
              return { installments: [], loans: [] };
            }
          }));
          installments = perAccount.flatMap((entry) => entry.installments);
          loans = perAccount.flatMap((entry) => entry.loans);
        } else {
          const [installmentsRes, loansRes] = await Promise.all([
            installmentsAPI.getMyInstallments(),
            loansAPI.getMyLoans(),
          ]);
          installments = installmentsRes.data || [];
          loans = loansRes.data || [];
        }
      }

      const rows = [
        ...installments.map((payment) => ({
          id: `installment-${payment._id}`,
          amount: payment.amount,
          type: 'Installment',
          date: new Date(payment.date),
          accountLabel: accountLabelFor(payment.memberId, payment.accountFallback, t),
        })),
        ...loans.flatMap((loan) => {
          const accountLabel = accountLabelFor(loan.memberId, loan.accountFallback, t);
          return [
            ...(loan.repayments || []).map((repayment) => ({
              id: `repayment-${repayment._id}`,
              amount: repayment.amount,
              type: 'Repayment',
              date: new Date(repayment.date),
              accountLabel,
            })),
            ...(loan.interestPayments || []).map((payment) => ({
              id: `interest-${payment._id}`,
              amount: payment.amount,
              type: 'Interest',
              date: new Date(payment.date),
              accountLabel,
            })),
          ];
        }),
      ].sort((a, b) => b.date - a.date);

      const seen = new Set();
      setPayments(rows.filter((row) => {
        if (seen.has(row.id)) {
          return false;
        }
        seen.add(row.id);
        return true;
      }));
    } catch (error) {
      console.error('Error fetching payments:', error);
      Alert.alert(
        t('common.error'),
        t('member.paymentHistory.loadFailed')
      );
    } finally {
      setLoading(false);
    }
  }, [user, accounts, phone, t]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPayments();
    setRefreshing(false);
  }, [fetchPayments]);

  const visiblePayments = filter === 'all'
    ? payments
    : payments.filter((payment) => payment.type === filter);

  const paidThisMonth = visiblePayments
    .filter((payment) => isThisMonth(payment.date))
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const filterLabel = t(FILTERS.find((item) => item.id === filter)?.labelKey || 'member.paymentHistory.filterAll');

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>{t('member.paymentHistory.loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#007AFF']} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('member.paymentHistory.title')}</Text>
        <Text style={styles.headerSubtitle}>
          {accountList.length > 1
            ? t('member.paymentHistory.allAccounts', { count: accountList.length })
            : t('member.paymentHistory.thisAccount')}
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {filter === 'all'
            ? t('member.paymentHistory.totalPaidThisMonth')
            : t('member.paymentHistory.filterPaidThisMonth', { label: filterLabel })}
        </Text>
        <Text style={styles.summaryValue}>{formatMoney(paidThisMonth)}</Text>
        <Text style={styles.summaryNote}>{t('member.paymentHistory.includesEveryAccount')}</Text>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((item) => {
          const selected = filter === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.filterChip, selected && styles.filterChipSelected]}
              onPress={() => setFilter(item.id)}
            >
              <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                {t(item.labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {visiblePayments.length === 0 ? (
        <Text style={styles.noData}>
          {filter === 'all'
            ? t('member.paymentHistory.noPaymentsAll')
            : t('member.paymentHistory.noPaymentsType', { type: filterLabel.toLowerCase() })}
        </Text>
      ) : (
        visiblePayments.map((item) => (
          <View key={item.id} style={styles.paymentItem}>
            <View style={styles.paymentText}>
              <Text style={styles.paymentDate}>
                {Number.isNaN(item.date?.getTime()) ? t('member.paymentHistory.dateUnavailable') : item.date.toLocaleDateString()}
              </Text>
              <Text style={styles.paymentType}>
                {item.accountLabel
                  ? t('member.paymentHistory.typeWithAccount', { type: typeLabel(item.type), account: item.accountLabel })
                  : typeLabel(item.type)}
              </Text>
            </View>
            <Text style={styles.paymentAmount}>{formatMoney(item.amount)}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    paddingTop: 40,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  summaryCard: {
    backgroundColor: 'white',
    margin: 15,
    marginBottom: 8,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
    marginVertical: 8,
  },
  summaryNote: {
    fontSize: 12,
    color: '#888',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    marginBottom: 8,
  },
  filterChip: {
    backgroundColor: 'white',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  filterChipSelected: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    color: '#333',
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: 'white',
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 15,
    marginBottom: 10,
  },
  paymentText: {
    flex: 1,
    paddingRight: 12,
  },
  paymentDate: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  paymentType: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  noData: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    padding: 20,
  },
});
