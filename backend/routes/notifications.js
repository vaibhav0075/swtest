const express = require('express');
const router = express.Router();
const { Expo } = require('expo-server-sdk');
const Notification = require('../models/Notification');
const User = require('../models/User');
const authenticate = require('../middleware/authenticate');

const expo = new Expo();

// Admin check middleware
const isAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user?.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Register an Expo push token for the current user
router.post('/register-token', authenticate, async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ message: 'Token is required' });
    }
    if (!Expo.isExpoPushToken(token)) {
      return res.status(400).json({ message: 'Invalid Expo push token' });
    }
    await User.findByIdAndUpdate(req.user.userId, {
      $addToSet: { expoPushTokens: token },
    });
    res.json({ message: 'Token registered' });
  } catch (error) {
    console.error('Register push token error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Send a notification (admin only)
router.post('/', authenticate, isAdmin, async (req, res) => {
  try {
    const { title, body, type, targetType, recipientIds } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: 'Title and body are required' });
    }

    const target = targetType === 'specific' ? 'specific' : 'all';
    let recipients = [];
    let recipientFilter = { role: 'member' };

    if (target === 'specific') {
      recipients = (recipientIds || []).filter(Boolean);
      if (recipients.length === 0) {
        return res.status(400).json({ message: 'No recipients selected' });
      }
      recipientFilter = { _id: { $in: recipients } };
    }

    const notification = await Notification.create({
      title,
      body,
      type: type || 'custom',
      targetType: target,
      recipients: target === 'specific' ? recipients : [],
      createdBy: req.user.userId,
    });

    // Gather push tokens for the targeted members
    const users = await User.find(recipientFilter).select('expoPushTokens');
    const tokens = users
      .flatMap((u) => u.expoPushTokens || [])
      .filter((t) => Expo.isExpoPushToken(t));

    const messages = tokens.map((to) => ({
      to,
      sound: 'default',
      title,
      body,
    }));

    const chunks = expo.chunkPushNotifications(messages);
    for (const chunk of chunks) {
      try {
        await expo.sendPushNotificationsAsync(chunk);
      } catch (pushError) {
        console.error('Push send error:', pushError);
      }
    }

    res.status(201).json({
      message: 'Notification sent',
      notification,
      sentCount: tokens.length,
    });
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unread count for the current member
router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      $or: [{ targetType: 'all' }, { recipients: req.user.userId }],
      readBy: { $ne: req.user.userId },
    });
    res.json({ count });
  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// List notifications (members: inbox; admins: sent)
router.get('/', authenticate, async (req, res) => {
  try {
    const me = await User.findById(req.user.userId).select('role');

    if (me?.role === 'admin') {
      const sent = await Notification.find({ createdBy: req.user.userId })
        .sort({ createdAt: -1 })
        .limit(100);
      return res.json(sent);
    }

    const list = await Notification.find({
      $or: [{ targetType: 'all' }, { recipients: req.user.userId }],
    })
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(
      list.map((n) => ({
        _id: n._id,
        title: n.title,
        body: n.body,
        type: n.type,
        createdAt: n.createdAt,
        read: (n.readBy || []).some(
          (id) => String(id) === String(req.user.userId),
        ),
      })),
    );
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark all notifications as read for the current member
router.post('/read-all', authenticate, async (req, res) => {
  try {
    await Notification.updateMany(
      {
        $or: [{ targetType: 'all' }, { recipients: req.user.userId }],
        readBy: { $ne: req.user.userId },
      },
      { $addToSet: { readBy: req.user.userId } },
    );
    res.json({ message: 'All marked as read' });
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark a single notification as read
router.post('/:id/read', authenticate, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, {
      $addToSet: { readBy: req.user.userId },
    });
    res.json({ message: 'Marked as read' });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
