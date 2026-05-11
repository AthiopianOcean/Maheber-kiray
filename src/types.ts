/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'farmer' | 'owner' | 'admin';
export type BookingStatus = 'requested' | 'awaiting_payment' | 'payment_submitted' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type MachineryType = 'tractor' | 'drone' | 'harvester' | 'other';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: Role;
  createdAt: string;
  bankName?: string;
  bankAccount?: string;
  bankAccountHolder?: string;
  isBlocked?: 'no' | 'temporary' | 'permanent';
}

export interface Machinery {
  id: string;
  ownerId: string;
  ownerName?: string;
  ownerPhone?: string;
  type: MachineryType;
  price: number;
  location: string;
  availableDates: string[]; // ISO date strings
  rating: number;
  ratingCount: number;
  description?: string;
}

export interface Booking {
  id: string;
  machineryId: string;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  ownerId: string;
  ownerName?: string;
  ownerPhone: string;
  ownerBankName?: string;
  ownerBankAccount?: string;
  ownerBankAccountHolder?: string;
  date: string; // ISO date string
  status: BookingStatus;
  receiptUrl?: string;
  farmerBankName?: string;
  farmerBankAccount?: string;
  farmerBankAccountHolder?: string;
  farmerConfirmed: boolean;
  ownerConfirmed: boolean;
  rating?: number;
  ownerPaid?: boolean;
  price?: number;
  systemNote?: string;
  hasReport?: boolean;
  createdAt: string;
}

export interface Report {
  id: string;
  bookingId: string;
  reporterId: string;
  reporterName: string;
  reporterRole: Role;
  targetUserId: string;
  message: string;
  createdAt: string;
  status: 'pending' | 'resolved';
}

export interface JobApplication {
  id: string;
  name: string;
  phone: string;
  location: string;
  experience: string;
  createdAt: string;
}

export interface HiringJob {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  location: string;
  machineryType: MachineryType;
  description: string;
  createdAt: string;
}
