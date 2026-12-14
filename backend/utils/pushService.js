const webpush = require('web-push');

const PUBLIC_KEY =
  process.env.VAPID_PUBLIC_KEY ||
  'BKUAZUorZGTlktqCEOTBrrO85AG_FFMPbjAzBqTBhTvIdYEUIdEJtgIQlRsOxta9yEQm3a9cb6p19Waj8H-mkro';
const PRIVATE_KEY =
  process.env.VAPID_PRIVATE_KEY ||
  '-TYj0rayE3GZHYdNv6S-2DQQ7RofmzciLf-eWpYJ2es';
const SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@waitwise.io';

let configured = false;
try {
  if (PUBLIC_KEY && PRIVATE_KEY) {
    webpush.setVapidDetails(SUBJECT, PUBLIC_KEY, PRIVATE_KEY);
    configured = true;
  }
} catch (err) {
  console.warn('[WebPush] Failed to configure VAPID details:', err.message);
}

const getVapidPublicKey = () => PUBLIC_KEY;

/**
 * Send a Web Push notification to a stored browser PushSubscription.
 * Never throws so queue operations remain unaffected if a subscription expired.
 */
const sendPushNotification = async (subscription, payload) => {
  if (!configured || !subscription || !subscription.endpoint) {
    return { sent: false, reason: 'missing_subscription_or_config' };
  }

  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return { sent: true };
  } catch (err) {
    console.warn('[WebPush] Push delivery failed:', err.statusCode || err.message);
    return { sent: false, statusCode: err.statusCode, error: err.message };
  }
};

module.exports = {
  getVapidPublicKey,
  sendPushNotification,
};
