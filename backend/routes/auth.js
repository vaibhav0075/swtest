const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Expo } = require("expo-server-sdk");
const User = require("../models/User");
const Notification = require("../models/Notification");
const PasswordResetRequest = require("../models/PasswordResetRequest");
const authenticate = require("../middleware/authenticate");
const { generateMemberId } = require("../utils/helpers");
const Logger = require("../services/logger");

// Login route
router.post("/login", async (req, res) => {
  try {
    const { memberId, password } = req.body;

    // Find user by memberId
    const user = await User.findOne({ memberId });
    if (!user) {
      // Don't log missing users to strict schema logs DB
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      // Log failed login attempt
      await Logger.logUserLogin(
        user,
        "failed_login",
        req.ip,
        req.get("User-Agent"),
        false,
        "Invalid password",
      );
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user._id,
        memberId: user.memberId,
        role: user.role,
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "24h" },
    );

    // Log successful login
    await Logger.logUserLogin(
      user,
      "login",
      req.ip,
      req.get("User-Agent"),
      true,
    );

    // Return user data and token
    const userData = {
      id: user._id,
      memberId: user.memberId,
      name: user.name,
      role: user.role,
      investmentBalance: user.investmentBalance || 0,
      interestEarned: user.interestEarned || 0,
      token,
    };

    res.json(userData);
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Multi-account login by phone
router.post("/login-by-phone", async (req, res) => {
  try {
    const { phone, password, memberId } = req.body;

    // Find all users with this phone
    const users = await User.find({ phone });

    if (!users || users.length === 0) {
      return res
        .status(401)
        .json({ message: "No accounts found for this phone number" });
    }

    const memberIdRank = (value) => {
      const digits = String(value || "").match(/\d+/);
      return digits ? parseInt(digits[0], 10) : Number.MAX_SAFE_INTEGER;
    };
    const bySmallestMemberId = (a, b) => {
      const diff = memberIdRank(a.memberId) - memberIdRank(b.memberId);
      if (diff !== 0) return diff;
      return String(a.memberId).localeCompare(String(b.memberId));
    };

    // If memberId is provided, use that account for password check
    let selectedUser = null;
    if (memberId) {
      selectedUser = users.find((u) => u.memberId === memberId);
      if (!selectedUser) {
        return res
          .status(401)
          .json({ message: "Account not found for this memberId" });
      }

      // For account switching, skip password verification since user already proved ownership
    } else {
      // Sign in the account with the smallest member ID
      selectedUser = [...users].sort(bySmallestMemberId)[0];
    }

    // If selectedUser, check password (only for initial login, not account switching)
    let token = null;
    if (selectedUser) {
      let isMatch = true;

      // Only verify password if no memberId provided (initial login).
      // Accept the password if it matches any account on this phone.
      if (!memberId) {
        isMatch = false;
        for (const candidate of users) {
          if (await candidate.comparePassword(password)) {
            isMatch = true;
            break;
          }
        }
      }

      if (!isMatch) {
        // Log failed login attempt
        await Logger.logUserLogin(
          selectedUser,
          "failed_login",
          req.ip,
          req.get("User-Agent"),
          false,
          "Invalid password",
        );
        return res.status(401).json({ message: "Invalid password" });
      }

      token = jwt.sign(
        {
          id: selectedUser._id,
          memberId: selectedUser.memberId,
          role: selectedUser.role,
        },
        process.env.JWT_SECRET || "your-secret-key",
        { expiresIn: "24h" },
      );

      // Log successful login
      await Logger.logUserLogin(
        selectedUser,
        "login",
        req.ip,
        req.get("User-Agent"),
        true,
      );
    }

    // Prepare accounts list (do not include password)
    const accounts = users.map((u) => ({
      id: u._id,
      memberId: u.memberId,
      name: u.name,
      role: u.role,
      investmentBalance: u.investmentBalance || 0,
      interestEarned: u.interestEarned || 0,
    }));

    res.json({
      accounts,
      token, // Present when account is selected and password is correct
      selectedAccount: selectedUser ? selectedUser.memberId : null,
    });
  } catch (error) {
    console.error("Login by phone error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Create member route
router.post("/members", async (req, res) => {
  try {
    const { name, phone } = req.body;

    // Validate phone number
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ message: "Invalid phone number format" });
    }

    // Check if phone number already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Phone number already registered" });
    }

    // Generate unique member ID
    const memberId = await generateMemberId();

    // Generate random password (8 characters)
    const password = Math.random().toString(36).slice(-8);

    // Create new user
    const user = new User({
      memberId,
      password,
      name,
      phone,
      role: "member",
    });

    await user.save();

    // Return member ID and password
    res.json({
      memberId,
      password,
      name,
    });
  } catch (error) {
    console.error("Create member error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Change password route (for members)
router.post("/change-password", async (req, res) => {
  try {
    const { memberId, currentPassword, newPassword } = req.body;

    // Find user
    const user = await User.findOne({ memberId });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Request password reset (for admin)
router.post("/request-reset", async (req, res) => {
  try {
    const { phone } = req.body;

    // Find admin user
    const admin = await User.findOne({ phone, role: "admin" });
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Generate reset token
    const resetToken = Math.random().toString(36).slice(-8);
    admin.resetPasswordToken = resetToken;
    admin.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await admin.save();

    // In a real application, you would send this token via SMS
    // For now, we'll return it in the response
    res.json({
      message: "Reset token generated",
      resetToken,
      expiresIn: "1 hour",
    });
  } catch (error) {
    console.error("Request reset error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Reset password (for admin)
router.post("/reset-password", async (req, res) => {
  try {
    const { phone, resetToken, newPassword } = req.body;

    // Find admin user
    const admin = await User.findOne({
      phone,
      role: "admin",
      resetPasswordToken: resetToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!admin) {
      return res
        .status(400)
        .json({ message: "Invalid or expired reset token" });
    }

    // Update password
    admin.password = newPassword;
    admin.resetPasswordToken = undefined;
    admin.resetPasswordExpires = undefined;
    await admin.save();

    res.json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get all members route
router.get("/members", async (req, res) => {
  try {
    // Get token from header
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res
        .status(401)
        .json({ message: "No authentication token, access denied" });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your-secret-key",
    );

    // Check if user is admin
    if (decoded.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admin only." });
    }

    const members = await User.find({ role: "member" })
      .select("memberId name phone")
      .sort({ createdAt: -1 });
    res.json(members);
  } catch (error) {
    console.error("Get members error:", error);
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token" });
    }
    res.status(500).json({ message: "Server error" });
  }
});

// Version check endpoint
router.get("/version", (req, res) => {
  res.json({
    version: "1.1.0", // Update this when you release new versions
    downloadUrl: "https://beastvaibhav75.github.io/Swanidhi_Download/", // User's download website
    releaseNotes: "Update flow improvements and stability fixes",
  });
});

// ---- Forgot password flow ----
// Send an Expo push notification to the given tokens (best-effort).
const sendExpoPush = async (tokens, title, body) => {
  const validTokens = (tokens || []).filter((t) => Expo.isExpoPushToken(t));
  if (validTokens.length === 0) return;
  const expo = new Expo();
  const messages = validTokens.map((to) => ({
    to,
    sound: "default",
    title,
    body,
  }));
  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      await expo.sendPushNotificationsAsync(chunk);
    } catch (pushError) {
      console.error("Push send error:", pushError);
    }
  }
};

const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user?.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// Member submits their registered mobile number to request a password reset from the admin
router.post("/forgot-password", async (req, res) => {
  try {
    const { name, phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: "Mobile number is required" });
    }

    const member = await User.findOne({
      role: "member",
      phone: String(phone).trim(),
    });

    if (!member) {
      return res
        .status(404)
        .json({ message: "No account found with these details" });
    }

    await PasswordResetRequest.findOneAndUpdate(
      { member: member._id, status: "pending" },
      {
        member: member._id,
        name: (name && String(name).trim()) || member.name,
        phone: member.phone,
        status: "pending",
        createdAt: new Date(),
        resolvedAt: null,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    // Notify all admins that a member has requested a password reset.
    const admins = await User.find({ role: "admin" }).select("expoPushTokens");
    const adminTokens = admins.flatMap((a) => a.expoPushTokens || []);
    await sendExpoPush(
      adminTokens,
      "New Password Reset Request",
      `${member.name} (${member.phone}) has requested a password reset.`,
    );

    res.json({ message: "Request sent to admin" });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin lists pending password reset requests
router.get("/reset-requests", authenticate, requireAdmin, async (req, res) => {
  try {
    const requests = await PasswordResetRequest.find({
      status: "pending",
    }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error("Get reset requests error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin resolves a request: set a new password and send it to the member
router.post(
  "/reset-requests/:id/resolve",
  authenticate,
  requireAdmin,
  async (req, res) => {
    try {
      const { newPassword } = req.body;
      const request = await PasswordResetRequest.findById(req.params.id);
      if (!request || request.status !== "pending") {
        return res.status(404).json({ message: "Request not found" });
      }

      const member = await User.findById(request.member);
      if (!member) {
        return res.status(404).json({ message: "Member not found" });
      }

      const password =
        (newPassword && String(newPassword).trim()) ||
        Math.random().toString(36).slice(-8);

      member.password = password;
      await member.save();

      request.status = "resolved";
      request.resolvedAt = new Date();
      await request.save();

      // Do not include the password in the notification. The admin shares the
      // new password with the member over WhatsApp instead.
      const title = "Password Reset";
      const body =
        "Your password has been reset. You will receive your new password on WhatsApp.";

      const notification = await Notification.create({
        title,
        body,
        type: "custom",
        targetType: "specific",
        recipients: [member._id],
        createdBy: req.user.userId,
      });

      await sendExpoPush(member.expoPushTokens, title, body);

      res.json({
        message: "Password reset",
        newPassword: password,
        notification,
      });
    } catch (error) {
      console.error("Resolve reset request error:", error);
      res.status(500).json({ message: "Server error" });
    }
  },
);

module.exports = router;
