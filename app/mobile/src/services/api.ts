import * as SecureStore from 'expo-secure-store';

// Production server. Set EXPO_PUBLIC_API_URL in .env to point somewhere else.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://mern.teedlej.com';

const REQUEST_TIMEOUT_MS = 15000;

// Allowed transaction categories matching backend schema
export const TRANSACTION_CATEGORIES = [
  'Groceries',
  'Gas',
  'Dining',
  'Travel',
  'Shopping',
  'Entertainment',
  'Utilities',
  'Other',
] as const;

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

export type CardProduct = {
  name: string;
  network: string;
  annualFee: number;
  baseRate: number;
  categoryRates: Partial<Record<TransactionCategory, number>>;
  defaultApr: number;
  defaultLimit: number;
};

// Canonical Card Products from database seed
export const DEFAULT_CARD_PRODUCTS: CardProduct[] = [
  {
    name: 'Everyday Cash',
    network: 'Visa',
    annualFee: 0,
    baseRate: 0.01,
    categoryRates: { Groceries: 0.03, Gas: 0.03 },
    defaultApr: 19.99,
    defaultLimit: 5000,
  },
  {
    name: 'Travel Rewards',
    network: 'Mastercard',
    annualFee: 95,
    baseRate: 0.015,
    categoryRates: { Travel: 0.04, Dining: 0.03 },
    defaultApr: 22.49,
    defaultLimit: 10000,
  },
  {
    name: 'Student Starter',
    network: 'Visa',
    annualFee: 0,
    baseRate: 0.01,
    categoryRates: { Dining: 0.02, Shopping: 0.02 },
    defaultApr: 24.99,
    defaultLimit: 1500,
  },
  {
    name: 'Platinum',
    network: 'Amex',
    annualFee: 695,
    baseRate: 0.01,
    categoryRates: { Travel: 0.05, Dining: 0.02 },
    defaultApr: 17.99,
    defaultLimit: 15000,
  },
  {
    name: 'Dining Plus',
    network: 'Visa',
    annualFee: 0,
    baseRate: 0.01,
    categoryRates: { Dining: 0.05, Entertainment: 0.03 },
    defaultApr: 20.99,
    defaultLimit: 6000,
  },
  {
    name: 'Flat 2% Cash',
    network: 'Mastercard',
    annualFee: 0,
    baseRate: 0.02,
    categoryRates: {},
    defaultApr: 18.99,
    defaultLimit: 8000,
  },
];

// Must match the key AuthContext writes to.
const STORAGE_TOKEN_KEY = 'spendsignal_token';

export type User = {
  _id: string;
  [key: string]: unknown;
};

export type ApiResponse<T = any> = {
  status: number;
  data: T;
  durationMs: number;
  url: string;
};

export class ApiError extends Error {
  status: number;
  payload: unknown;
  durationMs: number;
  url: string;

  constructor(
    message: string,
    init: { status: number; payload?: unknown; durationMs: number; url: string }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = init.status;
    this.payload = init.payload ?? null;
    this.durationMs = init.durationMs;
    this.url = init.url;
  }
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export type PasswordCheck = {
  valid: boolean;
  minLengthOk: boolean;
  hasSpecialChar: boolean;
  error: string | null;
};

// Client-side password check matching backend isPasswordValid()
export function validatePasswordRules(password: unknown): PasswordCheck {
  const str = typeof password === 'string' ? password : '';
  const minLengthOk = str.length >= 8;
  const hasSpecialChar = /[^A-Za-z0-9\s]/.test(str);
  if (!minLengthOk) {
    return {
      valid: false,
      minLengthOk,
      hasSpecialChar,
      error: 'Password must be at least 8 characters long',
    };
  }
  if (!hasSpecialChar) {
    return {
      valid: false,
      minLengthOk,
      hasSpecialChar,
      error: 'Password must contain at least one special character',
    };
  }
  return { valid: true, minLengthOk, hasSpecialChar, error: null };
}

async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(STORAGE_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${path}`;
  const token = await getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const startTime = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers, signal: controller.signal });
  } catch (e) {
    // No response at all: offline, DNS failure, server down or timeout.
    const timedOut = (e as { name?: string })?.name === 'AbortError';
    throw new ApiError(
      timedOut
        ? 'The server took too long to respond. Try again.'
        : 'Could not reach the server. Check your connection and try again.',
      { status: 0, durationMs: Date.now() - startTime, url }
    );
  } finally {
    clearTimeout(timer);
  }
  const durationMs = Date.now() - startTime;

  let data: any = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : {};
  }

  if (!response.ok) {
    throw new ApiError(data?.error || data?.message || `Request failed (${response.status})`, {
      status: response.status,
      payload: data,
      durationMs,
      url,
    });
  }

  return { status: response.status, data, durationMs, url };
}

// Health check
export async function pingBackend() {
  return request('/api/ping', { method: 'GET' });
}

// --- Users ---

export async function loginUser({ username, password }: { username: string; password: string }) {
  return request<{ token: string; user: User }>('/api/users/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export type RegisterPayload = {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  email: string;
};

export async function registerUser({
  firstName,
  lastName,
  username,
  password,
  email,
}: RegisterPayload) {
  return request('/api/users/create', {
    method: 'POST',
    body: JSON.stringify({ firstName, lastName, username, password, email }),
  });
}

export async function fetchUserById(userId: string) {
  return request<User>(`/api/users/${userId}`, { method: 'GET' });
}

// --- Cards ---

export async function fetchCardProducts() {
  return request('/api/cards/products', { method: 'GET' });
}

export async function fetchUserCards({ page = 1, limit = 25 } = {}) {
  return request(`/api/cards?page=${page}&limit=${limit}`, { method: 'GET' });
}

export async function fetchCardById(cardId: string) {
  return request(`/api/cards/${cardId}`, { method: 'GET' });
}

export async function createUserCard(cardPayload: Record<string, unknown>) {
  return request('/api/cards', {
    method: 'POST',
    body: JSON.stringify(cardPayload),
  });
}

export async function deleteUserCard(cardId: string) {
  return request(`/api/cards/${cardId}`, { method: 'DELETE' });
}

// --- Transactions ---

export async function fetchUserTransactions({ page = 1, limit = 25 } = {}) {
  return request(`/api/transactions?page=${page}&limit=${limit}`, { method: 'GET' });
}

export async function fetchTransactionById(transId: string) {
  return request(`/api/transactions/${transId}`, { method: 'GET' });
}

export async function createUserTransaction({
  merchant,
  category,
  amount,
  cardId,
}: {
  merchant: string;
  category: TransactionCategory;
  amount: number;
  cardId: string;
}) {
  return request('/api/transactions', {
    method: 'POST',
    body: JSON.stringify({ merchant, category, amount, cardId }),
  });
}

export async function deleteUserTransaction(transId: string) {
  return request(`/api/transactions/${transId}`, { method: 'DELETE' });
}

// --- Admin ---

export async function fetchAdminUsers() {
  return request('/api/admin', { method: 'GET' });
}

export async function createAdminAccount({
  firstName,
  lastName,
  username,
  password,
  email,
}: RegisterPayload) {
  return request('/api/admin/createAdmin', {
    method: 'POST',
    body: JSON.stringify({ firstName, lastName, username, password, email }),
  });
}

export async function createCompanyAccount({
  firstName,
  lastName,
  username,
  password,
  email,
  companyName,
}: RegisterPayload & { companyName: string }) {
  return request('/api/admin/createCompany', {
    method: 'POST',
    body: JSON.stringify({ firstName, lastName, username, password, email, companyName }),
  });
}

export async function adminChangeUserPassword(userId: string, password: string) {
  return request(`/api/admin/users/${userId}/password`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}