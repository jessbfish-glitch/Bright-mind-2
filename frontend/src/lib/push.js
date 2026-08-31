/**
 * push.js — Web Push subscription helpers for the Reminders & Schedule
 * studio. Uses the browser's native Push API + a self-hosted VAPID
 * keypair (free, no third-party notification service).
 */
import { ScheduleAPI } from '@/lib/api';

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function bufToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) binary += String.fromCharCode(bytes[i]);
  return window.btoa(binary);
}

export async function getExistingSubscription() {
  if (!pushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch (e) {
    return null;
  }
}

/** Requests permission (if needed) and subscribes this browser to push. Returns { ok, reason }. */
export async function enablePush() {
  if (!pushSupported()) return { ok: false, reason: 'unsupported' };
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    let permission = Notification.permission;
    if (permission === 'default') permission = await Notification.requestPermission();
    if (permission !== 'granted') return { ok: false, reason: 'denied' };

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { data } = await ScheduleAPI.vapidPublicKey();
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.public_key),
      });
    }
    await ScheduleAPI.pushSubscribe({
      endpoint: sub.endpoint,
      keys: {
        p256dh: bufToBase64(sub.getKey('p256dh')),
        auth: bufToBase64(sub.getKey('auth')),
      },
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: 'error', error: e };
  }
}

export async function disablePush() {
  const sub = await getExistingSubscription();
  if (!sub) return { ok: true };
  try {
    await ScheduleAPI.pushUnsubscribe({ endpoint: sub.endpoint });
    await sub.unsubscribe();
  } catch (e) {
    console.warn('Push unsubscribe cleanup failed (non-fatal):', e);
  }
  return { ok: true };
}
