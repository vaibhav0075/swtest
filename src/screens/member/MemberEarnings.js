import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../i18n';
import { fundAPI } from '../../services/api';

export default function MemberEarnings() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [totalInterest, setTotalInterest] = useState(0);
  const [monthlyInterest, setMonthlyInterest] = useState(0);
  const [distributions, setDistributions] = useState([]);
  const [accountRows, setAccountRows] = useState([]);
  const { user, accounts } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchEarningsData();
  }, []);

  const fetchEarningsData = async () => {
    try {
      setLoading(true);
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      let rows = [];
      try {
        const portfolioRes = await fundAPI.getPortfolio();
        rows = portfolioRes.data?.accounts || [];
      } catch (portfolioError) {
        const list = (accounts && accounts.length > 0) ? accounts : [user];
        rows = list.filter(Boolean).map((account) => ({
          id: account.id || account._id,
          memberId: account.memberId,
          name: account.name,
          interestEarned: account.interestEarned || 0,
          monthlyInterest: 0,
        }));
      }

      const detailedRows = await Promise.all(rows.map(async (account) => {
        const interestRes = await fundAPI.getInterest(account.id);
        const history = interestRes.data?.distributions || [];
        const monthly = history.reduce((sum, dist) => {
          const distDate = new Date(dist.date);
          if (distDate < firstDay || distDate > lastDay) {
            return sum;
          }
          if (dist.type === 'interest' || dist.type === 'deduction' || !dist.type) {
            return sum + (dist.perMemberAmount || 0);
          }
          return sum;
        }, 0);
        return {
          ...account,
          monthlyInterest: account.monthlyInterest || monthly,
          distributions: history.map((dist) => ({
            ...dist,
            accountName: account.name,
            accountCode: account.memberId,
          })),
        };
      }));

      const combinedHistory = detailedRows
        .flatMap((account) => account.distributions)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      setAccountRows(detailedRows);
      setTotalInterest(detailedRows.reduce((sum, account) => sum + (account.interestEarned || 0), 0));
      setMonthlyInterest(detailedRows.reduce((sum, account) => sum + (account.monthlyInterest || 0), 0));
      setDistributions(combinedHistory);
    } catch (error) {
      console.error('Error fetching earnings data:', error);
      setTotalInterest(0);
      setMonthlyInterest(0);
      setDistributions([]);
      setAccountRows([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchEarningsData();
    setRefreshing(false);
  }, [fetchEarningsData]);

  const monthlyGroups = Object.values(
    distributions.reduce((groups, dist) => {
      const date = new Date(dist.date);
      if (Number.isNaN(date.getTime())) {
        return groups;
      }
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      if (!groups[key]) {
        groups[key] = {
          key,
          label: date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
          sortDate: new Date(date.getFullYear(), date.getMonth(), 1),
          amount: 0,
        };
      }
      groups[key].amount += dist.perMemberAmount || 0;
      return groups;
    }, {})
  ).sort((a, b) => b.sortDate - a.sortDate);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {accountRows.length > 1 ? t('member.earnings.titleAllAccounts') : t('member.earnings.title')}
        </Text>
      </View>

      {/* Summary Section */}
      <View style={styles.section}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>{t('member.earnings.totalInterest')}</Text>
            <Text style={styles.summaryValue}>₹{totalInterest.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>{t('member.earnings.thisMonth')}</Text>
            <Text style={styles.summaryValue}>₹{monthlyInterest.toFixed(2)}</Text>
          </View>
        </View>
        {accountRows.length > 1 && (
          <View style={styles.breakupList}>
            {accountRows.map((account) => (
              <View key={account.memberId || account.id} style={styles.breakupRow}>
                <Text style={styles.breakupName}>{account.name} ({account.memberId})</Text>
                <Text style={styles.breakupValue}>₹{(account.interestEarned || 0).toFixed(2)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('member.earnings.monthlyEarnings')}</Text>
        {monthlyGroups.length === 0 ? (
          <Text style={styles.noData}>{t('member.earnings.noEarnings')}</Text>
        ) : (
          monthlyGroups.map((month) => (
            <View key={month.key} style={styles.distributionItem}>
              <View style={styles.distributionHeader}>
                <Text style={styles.distributionDate}>{month.label}</Text>
                <Text style={styles.distributionAmount}>₹{month.amount.toFixed(2)}</Text>
              </View>
              {accountRows.length > 1 && (
                <Text style={styles.distributionDetail}>
                  {t('member.earnings.combinedAcross', { count: accountRows.length })}
                </Text>
              )}
            </View>
          ))
        )}
      </View>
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
  header: {
    padding: 20,
    backgroundColor: '#007AFF',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    padding: 15,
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
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  breakupList: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  breakupRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  breakupName: {
    flex: 1,
    fontSize: 14,
    color: '#555',
    paddingRight: 8,
  },
  breakupValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  distributionItem: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  distributionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  distributionDate: {
    fontSize: 16,
    color: '#333',
  },
  distributionAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#34C759',
  },
  distributionDetail: {
    fontSize: 14,
    color: '#666',
  },
  noData: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
});
