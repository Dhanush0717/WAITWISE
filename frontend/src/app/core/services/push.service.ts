import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

export type PushState = 'idle' | 'subscribing' | 'enabled' | 'denied' | 'unsupported';

@Injectable({
  providedIn: 'root',
})
export class PushService {
  private api = inject(ApiService);

  state = signal<PushState>('idle');
  errorMessage = signal<string | null>(null);

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  async enableForTicket(ticketId: string): Promise<boolean> {
    this.errorMessage.set(null);

    if (!this.isSupported()) {
      this.state.set('unsupported');
      this.errorMessage.set('Browser push requires HTTPS or localhost.');
      return false;
    }

    try {
      this.state.set('subscribing');

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        this.state.set('denied');
        this.errorMessage.set('Notifications blocked in browser settings.');
        return false;
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      const keyRes = await firstValueFrom(
        this.api.get<{ success: boolean; publicKey: string }>('/notifications/vapid-public-key')
      );

      if (!keyRes?.publicKey) {
        throw new Error('Missing VAPID public key from server');
      }

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(keyRes.publicKey),
        });
      }

      await firstValueFrom(
        this.api.post('/notifications/subscribe', {
          ticketId,
          subscription: subscription.toJSON(),
        })
      );

      this.state.set('enabled');
      return true;
    } catch (err: any) {
      this.state.set('idle');
      this.errorMessage.set(err?.message || 'Could not enable background alerts.');
      return false;
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}
