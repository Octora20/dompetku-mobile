import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

export interface ReceiptScanResult {
  amount: number | null;
  merchant?: string;
  description: string;
  date: string | null;
  category: string | null;
}

export interface ReceiptScanQuota {
  plan: 'free' | 'pro';
  used: number;
  limit: number;
  remaining: number;
  month: string;
}

export interface ReceiptScanResponse {
  success: boolean;
  data?: ReceiptScanResult;
  quota?: ReceiptScanQuota;
  code?: string;
  error?: string;
}

function getCurrentMonth(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export async function fetchReceiptQuota(userId: string): Promise<ReceiptScanQuota> {
  const month = getCurrentMonth();

  const [{ data: sub }, { data: usage }] = await Promise.all([
    supabase
      .from('user_subscriptions')
      .select('plan, expires_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('ai_scan_usage')
      .select('scan_count')
      .eq('user_id', userId)
      .eq('month', month)
      .maybeSingle(),
  ]);

  let plan: 'free' | 'pro' = 'free';
  if (sub?.plan === 'pro') {
    const isExpired = sub.expires_at ? new Date(sub.expires_at).getTime() < Date.now() : false;
    plan = isExpired ? 'free' : 'pro';
  }

  const limit = plan === 'pro' ? 100 : 5;
  const used = usage?.scan_count ?? 0;

  return {
    plan,
    used,
    limit,
    remaining: Math.max(limit - used, 0),
    month,
  };
}

export async function pickReceiptImage(
  source: 'camera' | 'gallery'
): Promise<{ base64: string; mimeType: string } | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Izin kamera ditolak. Aktifkan izin kamera di pengaturan HP.');
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.4,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]?.base64) return null;
    return {
      base64: result.assets[0].base64,
      mimeType: result.assets[0].mimeType || 'image/jpeg',
    };
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Izin galeri ditolak. Aktifkan izin galeri di pengaturan HP.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.4,
    base64: true,
  });
  if (result.canceled || !result.assets?.[0]?.base64) return null;
  return {
    base64: result.assets[0].base64,
    mimeType: result.assets[0].mimeType || 'image/jpeg',
  };
}

export async function scanReceiptWithAI(
  imageBase64: string,
  mimeType: string,
  categories: string[]
): Promise<ReceiptScanResponse> {
  const { data, error } = await supabase.functions.invoke('scan-receipt', {
    body: { imageBase64, mimeType, categories },
  });

  if (error) {
    let message = 'Gagal memindai struk. Coba lagi.';
    let code: string | undefined;
    let quota: ReceiptScanQuota | undefined;

    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const errBody = await ctx.json();
        if (errBody?.error) {
          message = errBody.details ? `${errBody.error}: ${errBody.details}` : errBody.error;
        }
        if (errBody?.code) code = errBody.code;
        if (errBody?.quota) quota = errBody.quota;
      } catch {
        // ignore JSON parse error
      }
    }

    return { success: false, error: message, code, quota };
  }

  if (data?.error) {
    return {
      success: false,
      error: data.error,
      code: data.code,
      quota: data.quota,
    };
  }

  return {
    success: true,
    data: data?.data,
    quota: data?.quota,
  };
}
