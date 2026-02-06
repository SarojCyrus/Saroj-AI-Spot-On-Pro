
import { User, UserHistoryItem, AssetAnalysis, MarketCacheItem } from '../types';

const USERS_KEY = 'aispoton_users_v1';
const HISTORY_KEY = 'aispoton_history_v1';
const CURRENT_USER_KEY = 'aispoton_current_user';
const MARKET_MEMORY_KEY = 'aispoton_market_memory_v1';

// Mock Auth
export const registerUser = (email: string, password: string, name: string): User => {
  const usersStr = localStorage.getItem(USERS_KEY);
  const users: any[] = usersStr ? JSON.parse(usersStr) : [];
  
  if (users.find(u => u.email === email)) {
    throw new Error("User already exists");
  }

  const newUser: any = {
    id: crypto.randomUUID(),
    email,
    password, // In a real app, never store plain text passwords
    name,
    joinedAt: Date.now(),
    subscription: {
      status: 'INACTIVE',
      billingCycleStart: 0,
      sessionStartedAt: Date.now(),
      initialMinutes: 0,
      minutesRemaining: 0,
      planType: 'BASE'
    }
  };

  users.push(newUser);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  
  // Auto login
  const { password: _, ...userSafe } = newUser;
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userSafe));
  return userSafe;
};

export const loginUser = (email: string, password: string): User => {
  const usersStr = localStorage.getItem(USERS_KEY);
  const users: any[] = usersStr ? JSON.parse(usersStr) : [];
  
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) throw new Error("Invalid credentials");

  const { password: _, ...userSafe } = user;
  
  // Initialize/Sync session on login
  userSafe.subscription.sessionStartedAt = Date.now();
  userSafe.subscription.initialMinutes = userSafe.subscription.minutesRemaining;
  
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userSafe));
  return userSafe;
};

export const logoutUser = () => {
  localStorage.removeItem(CURRENT_USER_KEY);
};

export const getCurrentUser = (): User | null => {
  const u = localStorage.getItem(CURRENT_USER_KEY);
  return u ? JSON.parse(u) : null;
};

// --- Payment & Subscription Logic ---

export const checkSubscriptionStatus = (user: User): User => {
  if (!user.subscription.billingCycleStart || user.subscription.status === 'INACTIVE') {
    return user;
  }

  // Check if billing cycle (30 days) has expired
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const isExpired = Date.now() > (user.subscription.billingCycleStart + thirtyDaysMs);

  if (isExpired && user.subscription.status !== 'EXPIRED') {
    const updatedUser = {
      ...user,
      subscription: {
        ...user.subscription,
        status: 'EXPIRED' as const,
        minutesRemaining: 0,
        initialMinutes: 0
      }
    };
    updateUserInStorage(updatedUser);
    return updatedUser;
  }

  return user;
};

export const processBasePayment = (user: User): User => {
  const now = Date.now();
  // $39 for 8 hours (480 minutes)
  const updatedUser: User = {
    ...user,
    subscription: {
      status: 'ACTIVE',
      billingCycleStart: now,
      sessionStartedAt: now,
      initialMinutes: 480,
      minutesRemaining: 480, // 8 hours * 60 minutes
      planType: 'BASE'
    }
  };

  updateUserInStorage(updatedUser);
  saveHistoryItem(updatedUser, 'SUBSCRIPTION_PAYMENT', { symbol: 'PLATFORM', assetType: 'FEE' } as any, 'Monthly Base Plan (8 Hours) - $39.00', 39.00);
  return updatedUser;
};

export const processOveragePayment = (user: User, hours: number): User => {
  // $2.99 per hour
  const cost = hours * 2.99;
  const minutesToAdd = hours * 60;
  const now = Date.now();

  const updatedUser: User = {
    ...user,
    subscription: {
      ...user.subscription,
      status: 'ACTIVE',
      sessionStartedAt: now,
      initialMinutes: user.subscription.minutesRemaining + minutesToAdd,
      minutesRemaining: user.subscription.minutesRemaining + minutesToAdd,
      planType: 'OVERAGE'
    }
  };

  updateUserInStorage(updatedUser);
  saveHistoryItem(updatedUser, 'SUBSCRIPTION_PAYMENT', { symbol: 'PLATFORM', assetType: 'FEE' } as any, `Overage Top-up (${hours} Hours) - $${cost.toFixed(2)}`, cost);
  return updatedUser;
};

/**
 * Recalculates minutesRemaining based on actual wall-clock time elapsed 
 * since sessionStartedAt to eliminate interval drift.
 */
export const syncUsageTime = (user: User): User => {
  if (user.subscription.status !== 'ACTIVE') return user;
  
  const elapsedMs = Date.now() - user.subscription.sessionStartedAt;
  const elapsedMinutes = Math.floor(elapsedMs / 60000);
  
  const updatedRemaining = Math.max(0, user.subscription.initialMinutes - elapsedMinutes);
  
  // Only update if the calculated value actually changed to prevent excessive writes
  if (updatedRemaining === user.subscription.minutesRemaining) return user;

  const updatedUser: User = {
    ...user,
    subscription: {
      ...user.subscription,
      minutesRemaining: updatedRemaining
    }
  };
  
  updateUserInStorage(updatedUser);
  return updatedUser;
};

const updateUserInStorage = (updatedUser: User) => {
  // Update Current User
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updatedUser));

  // Update in Users Array
  const usersStr = localStorage.getItem(USERS_KEY);
  if (usersStr) {
    const users: any[] = JSON.parse(usersStr);
    const index = users.findIndex(u => u.id === updatedUser.id);
    if (index !== -1) {
      users[index] = { ...users[index], ...updatedUser, password: (users[index] as any).password }; // Preserve password
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
  }
};

// --- History & Data Retention ---

export const saveHistoryItem = (
  user: User, 
  type: 'ANALYSIS_SAVE' | 'TRADE_EXECUTION' | 'SUBSCRIPTION_PAYMENT', 
  analysis: AssetAnalysis, 
  details: string,
  explicitFee?: number
) => {
  const historyStr = localStorage.getItem(HISTORY_KEY);
  let history: UserHistoryItem[] = historyStr ? JSON.parse(historyStr) : [];

  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  history = history.filter(item => item.timestamp > thirtyDaysAgo);

  let fee = 0;
  if (explicitFee !== undefined) {
    fee = explicitFee;
  } else if (type === 'TRADE_EXECUTION') {
    fee = 1.50;
  }

  const newItem: UserHistoryItem = {
    id: crypto.randomUUID(),
    userId: user.id,
    type,
    symbol: analysis.symbol,
    assetType: analysis.assetType,
    timestamp: Date.now(),
    details,
    platformFee: fee,
    dataSnapshot: type === 'ANALYSIS_SAVE' ? analysis : undefined
  };

  history.unshift(newItem); 
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
};

export const getUserHistory = (userId: string): UserHistoryItem[] => {
  const historyStr = localStorage.getItem(HISTORY_KEY);
  let history: UserHistoryItem[] = historyStr ? JSON.parse(historyStr) : [];
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  return history.filter(h => h.userId === userId && h.timestamp > thirtyDaysAgo);
};

export const clearUserHistory = (userId: string) => {
  const historyStr = localStorage.getItem(HISTORY_KEY);
  let history: UserHistoryItem[] = historyStr ? JSON.parse(historyStr) : [];
  const otherHistory = history.filter(h => h.userId !== userId);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(otherHistory));
};

export const calculateTotalPayments = (userId: string): number => {
  const history = getUserHistory(userId);
  return history.reduce((acc, curr) => acc + curr.platformFee, 0);
};

// --- Market Memory (Ground Caching) ---

export const updateMarketCache = (symbol: string, currentPrice: number) => {
  if (!symbol || !currentPrice) return;
  const cacheStr = localStorage.getItem(MARKET_MEMORY_KEY);
  const cache: Record<string, MarketCacheItem[]> = cacheStr ? JSON.parse(cacheStr) : {};
  const cleanSymbol = symbol.toUpperCase();
  const today = new Date().toISOString().split('T')[0];
  
  if (!cache[cleanSymbol]) {
    cache[cleanSymbol] = [];
  }
  const existingIndex = cache[cleanSymbol].findIndex(item => item.date === today);
  if (existingIndex !== -1) {
    cache[cleanSymbol][existingIndex].price = currentPrice;
  } else {
    cache[cleanSymbol].push({ date: today, price: currentPrice });
  }
  if (cache[cleanSymbol].length > 365) {
    cache[cleanSymbol] = cache[cleanSymbol].slice(-365);
  }
  localStorage.setItem(MARKET_MEMORY_KEY, JSON.stringify(cache));
};

export const getMarketCache = (symbol: string): MarketCacheItem[] => {
  const cacheStr = localStorage.getItem(MARKET_MEMORY_KEY);
  if (!cacheStr) return [];
  const cache = JSON.parse(cacheStr);
  return cache[symbol.toUpperCase()] || [];
};
