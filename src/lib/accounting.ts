import { supabase } from './supabase';
import { Transaction } from '../types/database';
import { getTodayDateStr } from './formatters';

export type ReconciliationReason =
  | 'forgotten_expense'
  | 'forgotten_income'
  | 'unknown_adjustment';

export interface AccountingMutationResult {
  success: boolean;
  message: string;
  transaction?: Transaction;
}

function formatDotsForDescription(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const absStr = Math.round(Math.abs(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${absStr}`;
}

export class AccountingEngine {
  /**
   * Catat Transaksi Baru secara Atomik (Pemasukan, Pengeluaran, Transfer, Refund, Penyesuaian)
   */
  static async recordTransaction(params: {
    userId: string;
    workspaceId?: string;
    type: 'income' | 'expense' | 'transfer' | 'refund' | 'adjustment';
    amount: number;
    categoryId?: string;
    sourceAccountId?: string;
    destinationAccountId?: string;
    description: string;
    merchantRecipient?: string;
    date?: string;
    tags?: string[];
    notes?: string;
  }): Promise<AccountingMutationResult> {
    const {
      userId,
      workspaceId,
      type,
      amount,
      categoryId,
      sourceAccountId,
      destinationAccountId,
      description,
      merchantRecipient,
      date = getTodayDateStr(),
      tags = [],
      notes,
    } = params;

    if (!amount || amount <= 0) {
      return { success: false, message: 'Nominal transaksi harus lebih besar dari 0' };
    }

    if (!description.trim()) {
      return { success: false, message: 'Deskripsi transaksi wajib diisi' };
    }

    if (type === 'transfer') {
      if (!sourceAccountId || !destinationAccountId) {
        return { success: false, message: 'Transfer membutuhkan Rekening Asal dan Rekening Tujuan' };
      }
      if (sourceAccountId === destinationAccountId) {
        return { success: false, message: 'Rekening asal dan tujuan tidak boleh sama' };
      }
    } else {
      if (!sourceAccountId) {
        return { success: false, message: 'Pilih rekening untuk transaksi ini' };
      }
    }

    const { data: newTx, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        workspace_id: workspaceId || null,
        type,
        amount: Math.round(amount),
        category_id: categoryId || null,
        source_account_id: sourceAccountId || null,
        destination_account_id: destinationAccountId || null,
        description: description.trim(),
        merchant_recipient: merchantRecipient || null,
        date,
        tags,
        notes: notes || null,
      })
      .select('*, category:categories(*), source_account:accounts!source_account_id(*), destination_account:accounts!destination_account_id(*)')
      .single();

    if (txError) {
      return { success: false, message: txError.message || 'Gagal menyimpan transaksi ke database' };
    }

    return {
      success: true,
      message: 'Transaksi berhasil disimpan',
      transaction: newTx as unknown as Transaction,
    };
  }

  /**
   * Hapus Transaksi (Soft Delete)
   */
  static async deleteTransaction(txId: string, userId: string): Promise<{ success: boolean; message: string }> {
    const { error } = await supabase
      .from('transactions')
      .update({ is_deleted: true, deleted_at: new Date().toISOString() })
      .eq('id', txId)
      .eq('user_id', userId);

    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: 'Transaksi berhasil dipindahkan ke tempat sampah' };
  }

  /**
   * Rekonsiliasi Saldo Rekening dengan 3 pilihan penyebab selisih
   */
  static async reconcileAccount(params: {
    userId: string;
    accountId: string;
    actualBalance: number;
    recordedBalance: number;
    reason?: ReconciliationReason;
    categoryId?: string;
    transactionAccountId?: string;
    transactionAmount?: number;
    transactionDate?: string;
    description?: string;
    notes?: string;
  }): Promise<AccountingMutationResult> {
    const {
      userId,
      accountId,
      actualBalance,
      recordedBalance,
      reason = 'unknown_adjustment',
      categoryId,
      transactionAccountId,
      transactionAmount,
      transactionDate,
      description,
      notes,
    } = params;
    const difference = actualBalance - recordedBalance;
    const finalDate = transactionDate || getTodayDateStr();

    if (reason === 'forgotten_expense' || reason === 'forgotten_income') {
      const txType = reason === 'forgotten_expense' ? 'expense' : 'income';
      const targetAccountId = transactionAccountId || accountId;
      const finalAmount = Math.round(
        transactionAmount && transactionAmount > 0 ? transactionAmount : Math.abs(difference)
      );

      if (!finalAmount || finalAmount <= 0) {
        return { success: false, message: 'Nominal transaksi rekonsiliasi harus lebih besar dari 0.' };
      }

      const defaultDesc =
        reason === 'forgotten_expense'
          ? 'Pengeluaran terlupakan (Rekonsiliasi)'
          : 'Pemasukan terlupakan (Rekonsiliasi)';
      const customText = description?.trim() || notes?.trim();
      const finalDesc = customText ? `${customText} (Rekonsiliasi)` : defaultDesc;

      // Trigger DB tr_sync_account_balance otomatis update saldo 1x secara atomik
      return AccountingEngine.recordTransaction({
        userId,
        type: txType,
        amount: finalAmount,
        categoryId: categoryId || undefined,
        sourceAccountId: targetAccountId,
        description: finalDesc,
        date: finalDate,
        tags: ['rekonsiliasi'],
        notes:
          notes?.trim() ||
          `Rekonsiliasi saldo (${txType === 'expense' ? 'Pengeluaran terlupakan' : 'Pemasukan terlupakan'})`,
      });
    }

    if (difference === 0) {
      return { success: true, message: 'Saldo sudah sesuai, tidak ada penyesuaian yang diperlukan.' };
    }

    const adjNote = notes?.trim() || description?.trim() || 'Rekonsiliasi berkala';
    const signPrefix = difference > 0 ? '+' : '';
    const adjDescription = `Penyesuaian Saldo (${signPrefix}${formatDotsForDescription(difference)}): ${adjNote}`;

    // Trigger DB mengabaikan type='adjustment', jadi update current_balance manual di sini
    const { error: accErr } = await supabase
      .from('accounts')
      .update({ current_balance: actualBalance, updated_at: new Date().toISOString() })
      .eq('id', accountId)
      .eq('user_id', userId);

    if (accErr) {
      return { success: false, message: accErr.message };
    }

    const { data: newTx, error: txErr } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'adjustment',
        amount: Math.abs(difference),
        source_account_id: accountId,
        description: adjDescription,
        date: finalDate,
        tags: ['rekonsiliasi', difference > 0 ? 'surplus' : 'defisit'],
        notes: notes?.trim() || 'Rekonsiliasi Saldo Akun (Selisih tidak diketahui)',
      })
      .select('*, category:categories(*), source_account:accounts!source_account_id(*), destination_account:accounts!destination_account_id(*)')
      .single();

    if (txErr) {
      return { success: false, message: txErr.message || 'Saldo diperbarui, tetapi gagal mencatat riwayat penyesuaian.' };
    }

    return {
      success: true,
      message: 'Rekonsiliasi saldo akun berhasil dicatat.',
      transaction: newTx as unknown as Transaction,
    };
  }
}
