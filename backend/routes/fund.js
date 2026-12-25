const express = require('express');
const router = express.Router();
const Fund = require('../models/Fund');
const User = require('../models/User');
const EarningsDistribution = require('../models/EarningsDistribution');
const Installment = require('../models/Installment');
const authenticate = require('../middleware/authenticate');
const mongoose = require('mongoose');

// Get fund information
router.get('/', authenticate, async (req, res) => {
  try {
    const fund = await Fund.findOne();
    res.json({ totalFund: fund ? fund.totalFund : 0 });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get total interest distributed (for admin dashboard)
router.get('/total-interest', authenticate, async (req, res) => {
  try {
    const allDistributions = await EarningsDistribution.find({
      type: 'interest'
    });
    const totalInterest = allDistributions.reduce((sum, dist) => sum + dist.totalAmount, 0);
    res.json({ totalInterest });
  } catch (error) {
    console.error('Total interest error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get interest earned by a member
router.get('/interest/:memberId', authenticate, async (req, res) => {
  try {
    const memberId = req.params.memberId;
    const distributions = await EarningsDistribution.find({
      memberIds: new mongoose.Types.ObjectId(memberId),
      type: 'interest'
    });
    const totalInterest = distributions.reduce((sum, dist) => sum + dist.perMemberAmount, 0);
    res.json({ interest: totalInterest, distributions });
  } catch (error) {
    console.error('Member interest error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get share value
router.get('/share-value', authenticate, async (req, res) => {
  try {
    const fund = await Fund.findOne();
    const totalMembers = await User.countDocuments({ role: 'member' });
    
    // Get total interest distributed
    const allDistributions = await EarningsDistribution.find({
      type: 'interest'
    });
    const totalInterest = allDistributions.reduce((sum, dist) => sum + dist.totalAmount, 0);

    // Get total expenses
    const allExpenses = await EarningsDistribution.find({
      type: 'expense'
    });
    const totalExpenses = allExpenses.reduce((sum, exp) => sum + exp.totalAmount, 0);
    
    let shareValue = 0;
    if (fund && totalMembers > 0) {
      // Base share value from total fund (installments)
      const baseShareValue = fund.totalFund / totalMembers;
      
      // Add interest per member
      const interestPerMember = totalInterest / totalMembers;
      
      // Subtract expenses per member
      const expensesPerMember = totalExpenses / totalMembers;
      
      // Total share value = (Installments + Interest - Expenses) / Number of Members
      shareValue = baseShareValue + interestPerMember - expensesPerMember;
    }

   

    res.json({ 
      shareValue, 
      fund: fund ? fund.totalFund : null, 
      totalMembers,
      totalInterest,
      totalExpenses,
      baseShareValue: fund ? fund.totalFund / totalMembers : 0,
      interestPerMember: totalInterest / totalMembers,
      expensesPerMember: totalExpenses / totalMembers
    });
  } catch (error) {
    console.error('Share value error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get total interest distributed this month (for admin dashboard)
router.get('/total-interest-this-month', authenticate, async (req, res) => {
  try {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    
    const allDistributions = await EarningsDistribution.find({
      type: 'interest',
      date: { $gte: firstDay, $lte: lastDay }
    });
    
    const totalInterestThisMonth = allDistributions.reduce((sum, dist) => sum + dist.totalAmount, 0);
    res.json({ totalInterestThisMonth });
  } catch (error) {
    console.error('Monthly interest error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get total interest distributed by date range
router.get('/total-interest-by-range', authenticate, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = { 
      $or: [
        { type: 'interest' },
        { type: 'deduction' }
      ]
    };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        // Set start date to beginning of the day
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.date.$gte = start;
      }
      if (endDate) {
        // Set end date to end of the day
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }
    
    
    
    const allDistributions = await EarningsDistribution.find(query);
    
    
    const totalInterest = allDistributions.reduce((sum, dist) => sum + dist.totalAmount, 0);
    res.json({ totalInterest, distributions: allDistributions }); // Include distributions in response
  } catch (error) {
    console.error('Total interest by range error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Combined balances for every account on the logged-in member's phone
router.get('/portfolio', authenticate, async (req, res) => {
  try {
    const me = await User.findById(req.user.userId).select('-password');
    if (!me) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const siblings = await User.find({ phone: me.phone, role: 'member' }).select('-password');
    const members = siblings.length > 0 ? siblings : [me];

    const totalMembers = await User.countDocuments({ role: 'member' });
    const allExpenses = await EarningsDistribution.find({ type: 'expense' });
    const totalExpenses = allExpenses.reduce((sum, exp) => sum + (exp.totalAmount || 0), 0);
    const expensesPerMember = totalMembers > 0 ? totalExpenses / totalMembers : 0;

    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const accounts = await Promise.all(members.map(async (member) => {
      const monthlyDistributions = await EarningsDistribution.find({
        memberIds: member._id,
        type: { $in: ['interest', 'deduction'] },
        date: { $gte: firstDay, $lte: lastDay },
      });
      const monthlyInterest = monthlyDistributions.reduce(
        (sum, dist) => sum + (dist.perMemberAmount || 0),
        0
      );
      const investmentBalance = member.investmentBalance || 0;
      const interestEarned = member.interestEarned || 0;
      const shareValue = investmentBalance + interestEarned - expensesPerMember;

      return {
        id: member._id,
        memberId: member.memberId,
        name: member.name,
        investmentBalance,
        interestEarned,
        expensesShare: expensesPerMember,
        shareValue,
        monthlyInterest,
      };
    }));

    const totals = accounts.reduce((sum, account) => ({
      investmentBalance: sum.investmentBalance + account.investmentBalance,
      interestEarned: sum.interestEarned + account.interestEarned,
      shareValue: sum.shareValue + account.shareValue,
      monthlyInterest: sum.monthlyInterest + account.monthlyInterest,
      expensesShare: sum.expensesShare + account.expensesShare,
    }), {
      investmentBalance: 0,
      interestEarned: 0,
      shareValue: 0,
      monthlyInterest: 0,
      expensesShare: 0,
    });

    const installments = await Installment.find({
      memberId: { $in: members.map((member) => member._id) },
    })
      .populate('memberId', 'name memberId')
      .sort({ date: -1 })
      .limit(8);

    res.json({
      accountCount: accounts.length,
      expensesPerMember,
      totals,
      accounts,
      recentInstallments: installments.map((installment) => ({
        _id: installment._id,
        date: installment.date,
        amount: installment.amount,
        memberName: installment.memberId?.name || '',
        memberCode: installment.memberId?.memberId || '',
      })),
    });
  } catch (error) {
    console.error('Portfolio error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get member's investment balance
router.get('/investment/:memberId', authenticate, async (req, res) => {
  try {
    const memberId = req.params.memberId;
    const member = await User.findById(memberId);
    
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    res.json({ 
      investmentBalance: member.investmentBalance || 0,
      memberId: member.memberId,
      name: member.name
    });
  } catch (error) {
    console.error('Investment balance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router; 