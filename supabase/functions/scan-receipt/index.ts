import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const PLAN_LIMITS: Record<'free' | 'pro', number> = {
  free: 5,
  pro: 100,
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function getCurrentMonth(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return jsonResponse({ error: 'Supabase environment not configured' }, 500);
    }
    if (!geminiApiKey) {
      return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured' }, 500);
    }

    // 1. Verifikasi JWT user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    // 2. Cek plan & kuota memakai service_role (tidak bisa dimanipulasi client)
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const month = getCurrentMonth();

    const { data: sub } = await adminClient
      .from('user_subscriptions')
      .select('plan, expires_at')
      .eq('user_id', user.id)
      .maybeSingle();

    let activePlan: 'free' | 'pro' = 'free';
    if (sub?.plan === 'pro') {
      const isExpired = sub.expires_at ? new Date(sub.expires_at).getTime() < Date.now() : false;
      activePlan = isExpired ? 'free' : 'pro';
    }

    const limit = PLAN_LIMITS[activePlan];

    const { data: usage } = await adminClient
      .from('ai_scan_usage')
      .select('scan_count')
      .eq('user_id', user.id)
      .eq('month', month)
      .maybeSingle();

    const used = usage?.scan_count ?? 0;

    if (used >= limit) {
      return jsonResponse(
        {
          error:
            activePlan === 'free'
              ? `Kuota scan gratis bulan ini (${limit}x) sudah habis. Upgrade ke Pro untuk kuota lebih banyak.`
              : `Kuota scan Pro bulan ini (${limit}x) sudah tercapai.`,
          code: 'QUOTA_EXCEEDED',
          quota: { plan: activePlan, used, limit, remaining: 0, month },
        },
        429
      );
    }

    // 3. Validasi payload gambar
    const body = await req.json();
    const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType : 'image/jpeg';
    const categories: string[] = Array.isArray(body?.categories)
      ? body.categories.filter((c: unknown) => typeof c === 'string')
      : [];

    if (!imageBase64) {
      return jsonResponse({ error: 'imageBase64 is required' }, 400);
    }

    // 4. Panggil Gemini API (Interactions API - gemini-4-hydrogen)
    const categoryInstruction =
      categories.length > 0
        ? `Pilih category paling cocok dari daftar ini: ${categories.join(', ')}. Jika tidak ada yang cocok, isi null.`
        : 'Sarankan category singkat dalam Bahasa Indonesia (contoh: Makanan, Transportasi, Belanja, Tagihan).';

    const prompt = [
      'Analisis foto struk / bukti pembayaran Indonesia ini.',
      'Kembalikan HANYA JSON valid (tanpa markdown code block) dengan format:',
      '{"amount": number, "merchant": string, "description": string, "date": "YYYY-MM-DD", "category": string | null}',
      '- amount: total akhir yang dibayar (angka bulat positif tanpa titik/koma/Rp).',
      '- merchant: nama toko/brand/pihak penerima (contoh: "Indomaret Point Coffee", "Alfamart", "Warung Mbak Sri").',
      '- description: ringkasan singkat barang/layanan yang dibeli TANPA nama toko (contoh: "Kopi", "Belanja harian", "Bensin Pertalite", maksimal 30 karakter).',
      '- date: tanggal transaksi format YYYY-MM-DD (jika tidak terbaca, gunakan null).',
      `- ${categoryInstruction} Prioritaskan nama kategori yang paling spesifik sesuai barang yang dibeli (misal beli kopi -> pilih "Kopi" jika ada, bukan kategori umum).`,
    ].join('\n');

    const geminiRes = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          model: 'gemini-3.5-flash-lite',
          input: [
            { type: 'text', text: prompt },
            {
              type: 'image',
              data: imageBase64,
              mime_type: mimeType,
            },
          ],
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return jsonResponse(
        { error: 'Gemini API request failed', details: errText.slice(0, 300) },
        502
      );
    }

    const geminiJson = await geminiRes.json();

    // Extract text from any Gemini Interactions API or generateContent response shape
    function extractTextFromResponse(obj: unknown): string {
      const textCandidates: string[] = [];

      function walk(node: unknown, depth: number) {
        if (depth > 8 || node == null) return;
        if (typeof node === 'string') {
          if (node.includes('"amount"') || node.includes('"description"')) {
            textCandidates.push(node);
          }
          return;
        }
        if (Array.isArray(node)) {
          for (const item of node) walk(item, depth + 1);
          return;
        }
        if (typeof node === 'object') {
          const rec = node as Record<string, unknown>;
          if (typeof rec.text === 'string' && rec.text.trim()) {
            textCandidates.push(rec.text);
          }
          for (const [k, v] of Object.entries(rec)) {
            if (k === 'usage' || k === 'id' || k === 'model') continue;
            walk(v, depth + 1);
          }
        }
      }

      walk(obj, 0);
      if (textCandidates.length === 0) return '';
      // Prefer candidate containing "amount" JSON key, otherwise last text
      const jsonLike = [...textCandidates]
        .reverse()
        .find((s) => s.includes('"amount"') || s.includes('"description"'));
      return jsonLike ?? textCandidates[textCandidates.length - 1];
    }

    const rawText = extractTextFromResponse(geminiJson);
    if (!rawText) {
      const keys = Object.keys(geminiJson || {}).join(', ');
      return jsonResponse(
        {
          error: 'Respons AI kosong atau format tidak dikenali',
          details: `keys: ${keys} | sample: ${JSON.stringify(geminiJson).slice(-300)}`,
        },
        502
      );
    }

    // Strip optional markdown code fences if model wraps JSON
    const cleanedText = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    let parsed: {
      amount?: number | string | null;
      merchant?: string | null;
      description?: string | null;
      date?: string | null;
      category?: string | null;
    } = {};
    try {
      parsed = JSON.parse(cleanedText);
    } catch {
      return jsonResponse(
        { error: 'Gagal mem-parse hasil AI', details: cleanedText.slice(0, 300) },
        502
      );
    }

    // Parse amount robustly (handles both number and "25000" / "Rp 25.000")
    let parsedAmount: number | null = null;
    if (typeof parsed.amount === 'number' && parsed.amount > 0) {
      parsedAmount = Math.round(parsed.amount);
    } else if (typeof parsed.amount === 'string') {
      const digits = parsed.amount.replace(/[^\d]/g, '');
      if (digits) parsedAmount = parseInt(digits, 10);
    }

    // 5. Increment kuota hanya setelah Gemini sukses
    const { data: newCount, error: incError } = await adminClient.rpc('increment_ai_scan_usage', {
      p_user_id: user.id,
      p_month: month,
    });

    const updatedUsed = !incError && typeof newCount === 'number' ? newCount : used + 1;

    return jsonResponse({
      data: {
        amount: parsedAmount,
        merchant: typeof parsed.merchant === 'string' ? parsed.merchant.trim() : '',
        description: typeof parsed.description === 'string' ? parsed.description.trim() : '',
        date: typeof parsed.date === 'string' ? parsed.date : null,
        category: typeof parsed.category === 'string' ? parsed.category : null,
      },
      quota: {
        plan: activePlan,
        used: updatedUsed,
        limit,
        remaining: Math.max(limit - updatedUsed, 0),
        month,
      },
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      500
    );
  }
});
