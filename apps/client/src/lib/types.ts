export type Role = 'USER' | 'SELLER' | 'DELIVERY_PARTNER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  role: Role;
  isKYCVerified?: boolean;
}

export interface AuthPayload {
  access_token: string;
  user: User;
}

export interface Wallet {
  id: string;
  balance: number;
  loyaltyBalance: number;
  buyerStakeBalance: number;
  voucherBalance: number;
  currency: string;
  isActive: boolean;
}

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  status: string;
  createdAt: string;
}