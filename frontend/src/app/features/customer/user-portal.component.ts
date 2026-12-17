import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { QueueService } from '../../core/services/queue.service';
import { AuthService } from '../../core/services/auth.service';
import { OrganisationService } from '../../core/services/organisation.service';
import { ApiService } from '../../core/services/api.service';
import { Service } from '../../core/models/service.model';

@Component({
  selector: 'app-user-portal',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8">
      <div class="max-w-5xl mx-auto space-y-6">
        <!-- Portal Header -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 text-[11px] font-bold uppercase tracking-wider mb-2">
              Remote Online Queue Portal
            </span>
            <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Join Queue Online — Save Your Time
            </h1>
            <p class="text-xs sm:text-sm text-slate-500 mt-1">
              Book your digital token from home without visiting the store physically, track live wait times, and arrive only when it is your turn.
            </p>
          </div>
          <a routerLink="/services" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap text-center">
            Browse Full Directory &rarr;
          </a>
        </div>

        <!-- Active Ticket Banner (if user already holds an active token) -->
        <div *ngIf="queueService.activeTicket() as active" class="bg-gradient-to-r from-brand-600 to-indigo-600 rounded-3xl p-6 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider text-brand-100">Your Active Online Token</span>
            <div class="flex items-center gap-3 mt-1">
              <span class="text-3xl font-mono font-black">{{ active.ticketNumber }}</span>
              <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-bold uppercase">{{ active.status }}</span>
            </div>
            <p class="text-xs text-brand-100 mt-1">
              Track live turn updates, "Should I Go Now?" travel advisor, and background push alerts.
            </p>
          </div>
          <a [routerLink]="['/ticket', active._id || active.id]" class="px-5 py-3 rounded-xl bg-white text-brand-700 font-bold text-xs shadow-md hover:bg-slate-50 transition-colors whitespace-nowrap">
            Open Live Ticket Tracker &rarr;
          </a>
        </div>

        <!-- Main Grid: Remote Join Form + Recent History -->
        <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <!-- Left (3 cols): Quick Remote Queue Join -->
          <div class="lg:col-span-3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <h2 class="text-lg font-black text-slate-900 dark:text-white mb-1">
              Remote Queue Check-In
            </h2>
            <p class="text-xs text-slate-500 mb-5">
              Select a service desk below to receive an instant virtual token from anywhere.
            </p>

            <form (ngSubmit)="joinRemotely()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Service Desk *</label>
                <select
                  [(ngModel)]="selectedServiceId"
                  name="serviceId"
                  required
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white">
                  <option value="" disabled>Choose an active service...</option>
                  <option *ngFor="let svc of activeServices()" [value]="svc._id || svc.id">
                    {{ svc.name }} ({{ svc.code }}) — {{ svc.waitingCount || 0 }} waiting (~{{ svc.estimatedWaitTime || svc.avgServiceDuration || 5 }}m)
                  </option>
                </select>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Your Name *</label>
                  <input
                    type="text"
                    [(ngModel)]="customerName"
                    name="customerName"
                    required
                    minlength="2"
                    placeholder="Enter your full name"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone / Reference (Optional)</label>
                  <input
                    type="text"
                    [(ngModel)]="customerPhone"
                    name="customerPhone"
                    placeholder="Mobile number or ID"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority Tier</label>
                  <select
                    [(ngModel)]="priority"
                    name="priority"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs">
                    <option value="REGULAR">Regular (Standard FIFO)</option>
                    <option value="SENIOR">Senior Citizen / Priority</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reason for Visit (Optional)</label>
                  <input
                    type="text"
                    [(ngModel)]="notes"
                    name="notes"
                    placeholder="Brief note"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
                </div>
              </div>

              <div *ngIf="errorMessage()" class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-600">
                {{ errorMessage() }}
              </div>

              <button
                type="submit"
                [disabled]="isSubmitting() || !selectedServiceId || !customerName.trim()"
                class="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                <span *ngIf="isSubmitting()" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Join Queue Online &rarr;</span>
              </button>
            </form>
          </div>

          <!-- Right (2 cols): Recent Queue History -->
          <div class="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h2 class="text-base font-black text-slate-900 dark:text-white mb-1">My Recent Tokens</h2>
            <p class="text-xs text-slate-500 mb-4">
              <ng-container *ngIf="authService.isAuthenticated(); else guestHint">
                Your recent queue visits across services
              </ng-container>
              <ng-template #guestHint>
                <a routerLink="/login" class="text-brand-600 font-bold hover:underline">Sign in</a> to save and view your past visit history across devices.
              </ng-template>
            </p>

            <div *ngIf="history().length > 0; else emptyHistory" class="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              <a
                *ngFor="let item of history()"
                [routerLink]="['/ticket', item._id]"
                class="block p-3 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                <div class="flex items-center justify-between">
                  <span class="font-mono font-black text-sm text-slate-900 dark:text-white">{{ item.ticketNumber }}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {{ item.status }}
                  </span>
                </div>
                <div class="text-xs text-slate-500 mt-1">
                  {{ item.serviceId?.name || 'Service Desk' }} &bull; {{ item.joinedAt | date:'short' }}
                </div>
              </a>
            </div>

            <ng-template #emptyHistory>
              <div class="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                No recent tokens found yet.
              </div>
            </ng-template>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class UserPortalComponent implements OnInit {
  queueService = inject(QueueService);
  authService = inject(AuthService);
  orgService = inject(OrganisationService);
  private api = inject(ApiService);
  private router = inject(Router);

  activeServices = signal<Service[]>([]);
  history = signal<any[]>([]);
  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);

  selectedServiceId = '';
  customerName = '';
  customerPhone = '';
  priority = 'REGULAR';
  notes = '';

  ngOnInit() {
    const user = this.authService.currentUser();
    if (user?.name) {
      this.customerName = user.name;
    }

    this.queueService.getServices().subscribe({
      next: (list) => {
        const openList = (list || []).filter(
          (s) => (s.status || '').toLowerCase() === 'active'
        );
        this.activeServices.set(openList);
        if (openList.length > 0 && !this.selectedServiceId) {
          this.selectedServiceId = openList[0]._id || (openList[0] as any).id;
        }
      },
    });

    if (this.authService.isAuthenticated()) {
      this.api.get<any>('/queues/my-history').subscribe({
        next: (res) => {
          this.history.set(res?.data || []);
        },
      });
    }
  }

  joinRemotely() {
    if (!this.selectedServiceId || !this.customerName.trim()) return;
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.queueService
      .joinQueue(
        this.selectedServiceId,
        this.priority,
        this.notes.trim(),
        this.customerName.trim(),
        this.customerPhone.trim()
      )
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          const ticketId = res?.ticket?._id || res?.ticket?.id;
          if (ticketId) {
            this.router.navigate(['/ticket', ticketId]);
          }
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(
            err.error?.message || 'Unable to join queue online right now.'
          );
        },
      });
  }
}
