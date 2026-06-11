export interface Product {
  id: string;
  title: string;
  price: number;
  description: string;
  category: '12V' | '24V' | 'Universal';
  power: string;
  chips: string;
  compatibility: string;
  is_active: boolean;
  imageUrl?: string;
}

export interface User {
  telegramId: string;
  firstName: string;
  username?: string;
  firstActiveAt: string;
  lastActiveAt: string;
}

export interface AdminManager {
  telegramId: string;
  firstName?: string;
  username?: string;
  role: 'manager' | 'superadmin';
  createdAt: string;
}

export interface TrackingLink {
  id: string;
  category: '12V' | '24V' | 'Universal' | 'all';
  label: string;
  clicks: number;
  createdAt: string;
}

export interface ConsultationRequest {
  id: string;
  telegramId: string;
  username?: string;
  firstName: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  categoryContext: '12V' | '24V';
  requestedAt: string;
  status: 'pending' | 'completed';
}

export interface BotSettings {
  botToken: string;
  managerChatId: string;
  botUsername: string;
}

export interface DBState {
  products: Product[];
  users: User[];
  admins: AdminManager[];
  trackingLinks: TrackingLink[];
  consultationRequests: ConsultationRequest[];
  botSettings: BotSettings;
}
