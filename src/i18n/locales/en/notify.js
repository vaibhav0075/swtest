export default {
  title: "Notifications",
  empty: "No notifications yet",
  markAllRead: "Mark all as read",
  loadFailed: "Failed to load notifications. Pull down to retry.",
  admin: {
    sendTitle: "Send Notification",
    audience: "Audience",
    allUsers: "All members",
    specificUsers: "Specific members",
    chooseMembers: "Choose Members",
    searchMembers: "Search members...",
    noMembers: "No members found",
    template: "Template",
    custom: "Custom notification",
    titleLabel: "Title",
    titlePlaceholder: "Notification title",
    messageLabel: "Message",
    messagePlaceholder: "Write your message...",
    send: "Send Notification",
    sending: "Sending...",
    sentSuccess: "Notification sent successfully",
    sendFailed: "Failed to send notification",
    enterTitleMessage: "Please enter a title and message",
    selectAtLeastOne: "Please select at least one member",
    recipients: "{count} selected",
  },
  categories: {
    loan: "Loan & repayment",
    installment: "Installments & interest",
    general: "Account & general",
    summary: "Account summary",
    custom: "Custom",
  },
  templates: {
    loanApproved: {
      title: "Loan Approved",
      body: "Your loan request has been approved and the amount has been disbursed to your account.",
    },
    repaymentReceived: {
      title: "Repayment Received",
      body: "Your loan repayment has been received. Thank you!",
    },
    outstandingReminder: {
      title: "Outstanding Balance",
      body: "You have an outstanding loan balance. Kindly repay at your earliest convenience.",
    },
    installmentDue: {
      title: "Installment Due",
      body: "Your installment is due this month. Please pay on time to keep your account in good standing.",
    },
    installmentReceived: {
      title: "Installment Received",
      body: "Your installment payment has been recorded. Thank you!",
    },
    interestDistributed: {
      title: "Interest Distributed",
      body: "This month's interest has been distributed to your account.",
    },
    accountCreated: {
      title: "Welcome to Swanidhi",
      body: "Your account has been created successfully. Welcome aboard!",
    },
    maintenance: {
      title: "Under Maintenance",
      body: "The app will be under maintenance for a short while. We'll be back soon.",
    },
    fundUpdate: {
      title: "Fund Update",
      body: "There has been an update to the fund. Open the app for details.",
    },
    accountSummary: {
      title: "Account Summary",
      body: "Your account summary is ready. Open the app to view your earnings and balance.",
    },
  },
};
