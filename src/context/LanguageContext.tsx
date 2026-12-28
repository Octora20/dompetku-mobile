import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppLanguage = 'id' | 'en';

const LANGUAGE_KEY = 'dompetku_language';

const translations = {
  id: {
    // Common
    cancel: 'Batal',
    save: 'Simpan',
    edit: 'Edit',
    add: 'Tambah',
    active: 'Aktif',
    inactive: 'Nonaktif',
    logout: 'Keluar dari Akun',
    logoutFull: 'Keluar dari Akun (Logout)',
    // Settings
    settingsTitle: 'Pengaturan Akun',
    settingsSubtitle: 'Tema tampilan, profil, bahasa & sesi akun',
    theme: 'Tema',
    darkMode: 'Mode Gelap',
    lightMode: 'Mode Terang',
    profileName: 'Nama Profil',
    profilePlaceholder: 'Nama lengkap...',
    email: 'Email',
    currency: 'Mata Uang',
    language: 'Bahasa',
    hideBalance: 'Sembunyikan Saldo',
    appVersion: 'Versi Aplikasi',
    validation: 'Validasi',
    profileEmptyError: 'Nama profil tidak boleh kosong.',
    success: 'Berhasil',
    profileUpdated: 'Nama profil berhasil diperbarui.',
    failed: 'Gagal',
    profileUpdateFailed: 'Gagal memperbarui nama profil.',
    // More Menu
    moreTitle: 'Menu Lainnya',
    moreSubtitle: 'Akses seluruh modul & pengaturan DompetKu',
    groupPlanning: 'PERENCANAAN & ANGGARAN',
    groupAssets: 'ASET & LAPORAN',
    groupMore: 'LAINNYA',
    planning: 'Perencanaan',
    planningDesc: 'Tagihan, utang & target',
    budgets: 'Anggaran Bulanan',
    budgetsDesc: 'Atur batas belanja',
    categories: 'Kategori Keuangan',
    categoriesDesc: 'Pemasukan & pengeluaran',
    masterItems: 'Master Barang',
    masterItemsDesc: 'Daftar barang rencana',
    assets: 'Aset & Kekayaan',
    assetsDesc: 'Portofolio & nilai aset',
    business: 'Keuangan Usaha',
    businessDesc: 'Arus kas & P&L bisnis',
    sharedWallet: 'Dompet Bersama',
    sharedWalletDesc: 'Kolaborasi & patungan',
    reports: 'Laporan & Analisis',
    reportsDesc: 'Grafik & ringkasan',
    settings: 'Pengaturan',
    settingsDesc: 'Profil & workspace',
    // Tabs
    tabHome: 'Beranda',
    tabTransactions: 'Transaksi',
    tabAccounts: 'Rekening',
    tabMore: 'Lainnya',
    // Workspaces
    wsAll: 'Semua Workspace',
    wsPersonal: 'Keuangan Pribadi',
    wsBusiness: 'Keuangan Usaha',
    wsShared: 'Dompet Bersama',
    // Dashboard
    totalBalance: 'Total Saldo Kas & Bank',
    activeAccounts: 'rekening aktif',
    income: 'Pemasukan',
    expense: 'Pengeluaran',
    txIn: 'trx masuk',
    txOut: 'trx keluar',
    netCashFlow: 'Net Cash Flow',
    savings: 'Simpanan',
    cashFlow7Days: 'Arus Kas 7 Hari Terakhir',
    inLabel: 'Masuk',
    outLabel: 'Keluar',
    cashHealth: 'STATUS KESEHATAN KAS',
    surplusTitle: 'Surplus Finansial',
    deficitTitle: 'Defisit Pengeluaran',
    surplusDesc: 'Arus kas Anda bertumbuh sehat dengan penerimaan lebih tinggi dibanding beban.',
    deficitDesc: 'Pengeluaran melebihi pemasukan. Evaluasi pos biaya non-esensial Anda.',
    budgetLimit: 'Plafon Anggaran:',
    remainingBudget: 'Sisa Plafon:',
    unpaidObligations: 'Kewajiban Belum Lunas:',
    pickMonth: 'Pilih Bulan',
    thisMonth: 'Bulan Ini',
    close: 'Tutup',
    recentTitle: 'Terbaru',
    recentSub: '5 mutasi terakhir tersimpan',
    seeAll: 'Lihat semua',
    noTxYet: 'Belum ada transaksi tersimpan.',
    // Transactions Screen
    trxTitle: 'Riwayat Transaksi',
    trxSubtitle: 'Pantau, cari & kelola semua mutasi',
    searchTxPlaceholder: 'Cari transaksi...',
    filter: 'Filter',
    txType: 'Jenis Transaksi',
    allTypes: 'Semua Jenis',
    incomeIn: 'Pemasukan (Masuk)',
    expenseOut: 'Pengeluaran (Keluar)',
    transferBetween: 'Transfer Antar Rekening',
    adjustmentType: 'Penyesuaian Saldo (Rekonsiliasi)',
    accountSource: 'Sumber Rekening',
    allAccounts: 'Semua Rekening',
    fromDate: 'Dari Tanggal',
    toDate: 'Sampai Tanggal',
    allPreset: 'Semua',
    today: 'Hari Ini',
    yesterday: 'Kemarin',
    lastMonth: 'Bulan Lalu',
    showing: 'Menampilkan',
    txWord: 'transaksi',
    noMatchingTx: 'Tidak ada transaksi yang sesuai filter.',
    general: 'Umum',
    balanceAdjustment: 'Penyesuaian Saldo',
    // Accounts Screen
    accountsTitle: 'Rekening & Dompet',
    totalActiveBalance: 'Total Saldo Aktif',
    recordedBalance: 'SALDO TERCATAT',
    reconcile: 'Rekonsiliasi',
    cashLabel: 'TUNAI',
    // Reconcile Screen
    reconcileTitle: 'Rekonsiliasi Saldo',
    reconcileSubtitle: 'Sesuaikan saldo tercatat dengan saldo nyata',
    recordedNow: 'Saldo Tercatat Saat Ini:',
    diffLabel: 'Selisih (Nyata − Tercatat)',
    matchedLabel: 'Rp0 (Sesuai)',
    recordType: 'Tipe Pencatatan:',
    balanceOf: 'Saldo',
    notAffected: 'Tidak terpengaruh',
    totalCashBalance: 'Total Saldo Kas:',
    reasonHeading: 'PENYEBAB SELISIH SALDO',
    r1Title: '1. Pengeluaran terlupakan',
    r1Desc: 'Dicatat sebagai Expense. Memengaruhi Total Pengeluaran, Net Cash Flow & saldo.',
    r2Title: '2. Pemasukan terlupakan',
    r2Desc: 'Dicatat sebagai Income. Memengaruhi Total Pemasukan, Net Cash Flow & saldo.',
    r3Title: '3. Selisih tidak diketahui',
    r3Desc: 'Dicatat sebagai Adjustment. Tidak memengaruhi Cash Flow, tetap ubah Total Saldo.',
    actualBalanceLabel: 'Saldo Nyata Sebenarnya (Rp)',
    pickCatOpt: 'Pilih kategori (opsional)...',
    noCategory: 'Tanpa Kategori / Umum',
    accountLabel: 'Rekening',
    txAmountLabel: 'Nominal Transaksi (Rp)',
    actualTxDate: 'Tanggal Transaksi Sebenarnya',
    descNotesLabel: 'Deskripsi / Catatan',
    descNotesPlaceholder: 'Contoh: Lupa catat beli kopi / cashback',
    adjDateLabel: 'Tanggal Penyesuaian',
    adjNotesLabel: 'Catatan Penyesuaian',
    adjNotesPlaceholder: 'Contoh: Selisih kas fisik / biaya admin',
    previewImpactTitle: 'PREVIEW DAMPAK REKONSILIASI',
    // Categories Screen
    categoriesTitle: 'Kategori Keuangan',
    categoriesSubtitle: 'Kelola kategori pemasukan & pengeluaran',
    addCategoryBtn: 'Tambah Kategori Baru',
    expenseCategoriesHeading: 'KATEGORI PENGELUARAN',
    incomeCategoriesHeading: 'KATEGORI PEMASUKAN',
    systemBadge: 'Sistem',
  },
  en: {
    // Common
    cancel: 'Cancel',
    save: 'Save',
    edit: 'Edit',
    add: 'Add',
    active: 'Active',
    inactive: 'Off',
    logout: 'Sign Out',
    logoutFull: 'Sign Out (Logout)',
    // Settings
    settingsTitle: 'Account Settings',
    settingsSubtitle: 'Theme, profile, language & account session',
    theme: 'Theme',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    profileName: 'Profile Name',
    profilePlaceholder: 'Full name...',
    email: 'Email',
    currency: 'Currency',
    language: 'Language',
    hideBalance: 'Hide Balance',
    appVersion: 'App Version',
    validation: 'Validation',
    profileEmptyError: 'Profile name cannot be empty.',
    success: 'Success',
    profileUpdated: 'Profile name updated successfully.',
    failed: 'Failed',
    profileUpdateFailed: 'Failed to update profile name.',
    // More Menu
    moreTitle: 'More Menu',
    moreSubtitle: 'Access all DompetKu modules & settings',
    groupPlanning: 'PLANNING & BUDGET',
    groupAssets: 'ASSETS & REPORTS',
    groupMore: 'MORE',
    planning: 'Planning',
    planningDesc: 'Bills, debts & goals',
    budgets: 'Monthly Budgets',
    budgetsDesc: 'Set spending limits',
    categories: 'Categories',
    categoriesDesc: 'Income & expense categories',
    masterItems: 'Item Catalog',
    masterItemsDesc: 'Planned shopping items',
    assets: 'Assets & Wealth',
    assetsDesc: 'Portfolio & asset value',
    business: 'Business Finance',
    businessDesc: 'Business cash flow & P&L',
    sharedWallet: 'Shared Wallet',
    sharedWalletDesc: 'Collaborate & split bills',
    reports: 'Reports & Analytics',
    reportsDesc: 'Charts & summaries',
    settings: 'Settings',
    settingsDesc: 'Profile & preferences',
    // Tabs
    tabHome: 'Home',
    tabTransactions: 'Transactions',
    tabAccounts: 'Accounts',
    tabMore: 'More',
    // Workspaces
    wsAll: 'All Workspaces',
    wsPersonal: 'Personal Finance',
    wsBusiness: 'Business Finance',
    wsShared: 'Shared Wallet',
    // Dashboard
    totalBalance: 'Total Cash & Bank Balance',
    activeAccounts: 'active accounts',
    income: 'Income',
    expense: 'Expense',
    txIn: 'incoming tx',
    txOut: 'outgoing tx',
    netCashFlow: 'Net Cash Flow',
    savings: 'Savings',
    cashFlow7Days: 'Last 7 Days Cash Flow',
    inLabel: 'In',
    outLabel: 'Out',
    cashHealth: 'CASH HEALTH STATUS',
    surplusTitle: 'Financial Surplus',
    deficitTitle: 'Spending Deficit',
    surplusDesc: 'Your cash flow is healthy with income exceeding expenses.',
    deficitDesc: 'Expenses exceed income. Consider reviewing non-essential spending.',
    budgetLimit: 'Budget Limit:',
    remainingBudget: 'Remaining:',
    unpaidObligations: 'Unpaid Obligations:',
    pickMonth: 'Select Month',
    thisMonth: 'This Month',
    close: 'Close',
    recentTitle: 'Recent',
    recentSub: 'Last 5 saved transactions',
    seeAll: 'See all',
    noTxYet: 'No transactions saved yet.',
    // Transactions Screen
    trxTitle: 'Transactions',
    trxSubtitle: 'Track, search & manage all activity',
    searchTxPlaceholder: 'Search transactions...',
    filter: 'Filter',
    txType: 'Transaction Type',
    allTypes: 'All Types',
    incomeIn: 'Income (In)',
    expenseOut: 'Expense (Out)',
    transferBetween: 'Account Transfer',
    adjustmentType: 'Balance Adjustment (Reconcile)',
    accountSource: 'Source Account',
    allAccounts: 'All Accounts',
    fromDate: 'From Date',
    toDate: 'To Date',
    allPreset: 'All',
    today: 'Today',
    yesterday: 'Yesterday',
    lastMonth: 'Last Month',
    showing: 'Showing',
    txWord: 'transactions',
    noMatchingTx: 'No transactions match this filter.',
    general: 'General',
    balanceAdjustment: 'Balance Adjustment',
    // Accounts Screen
    accountsTitle: 'Accounts & Wallets',
    totalActiveBalance: 'Total Active Balance',
    recordedBalance: 'RECORDED BALANCE',
    reconcile: 'Reconcile',
    cashLabel: 'CASH',
    // Reconcile Screen
    reconcileTitle: 'Balance Reconciliation',
    reconcileSubtitle: 'Match recorded balance with actual balance',
    recordedNow: 'Current Recorded Balance:',
    diffLabel: 'Difference (Actual − Recorded)',
    matchedLabel: 'Rp0 (Matched)',
    recordType: 'Record Type:',
    balanceOf: 'Balance',
    notAffected: 'Not affected',
    totalCashBalance: 'Total Cash Balance:',
    reasonHeading: 'REASON FOR DIFFERENCE',
    r1Title: '1. Forgotten expense',
    r1Desc: 'Recorded as Expense. Affects Total Expenses, Net Cash Flow & balance.',
    r2Title: '2. Forgotten income',
    r2Desc: 'Recorded as Income. Affects Total Income, Net Cash Flow & balance.',
    r3Title: '3. Unknown difference',
    r3Desc: 'Recorded as Adjustment. Does not affect Cash Flow, still updates balance.',
    actualBalanceLabel: 'Actual Balance (Rp)',
    pickCatOpt: 'Select category (optional)...',
    noCategory: 'Uncategorized / General',
    accountLabel: 'Account',
    txAmountLabel: 'Transaction Amount (Rp)',
    actualTxDate: 'Actual Transaction Date',
    descNotesLabel: 'Description / Notes',
    descNotesPlaceholder: 'e.g. Forgot to log coffee / cashback',
    adjDateLabel: 'Adjustment Date',
    adjNotesLabel: 'Adjustment Notes',
    adjNotesPlaceholder: 'e.g. Cash difference / admin fee',
    previewImpactTitle: 'RECONCILIATION IMPACT PREVIEW',
    // Categories Screen
    categoriesTitle: 'Categories',
    categoriesSubtitle: 'Manage income & expense categories',
    addCategoryBtn: 'Add New Category',
    expenseCategoriesHeading: 'EXPENSE CATEGORIES',
    incomeCategoriesHeading: 'INCOME CATEGORIES',
    systemBadge: 'System',
  },
} as const;

export type TranslationKey = keyof typeof translations.id;

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'id',
  setLanguage: async () => {},
  t: (key) => translations.id[key],
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>('id');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then((val) => {
        if (val === 'id' || val === 'en') setLanguageState(val);
      })
      .catch(() => {});
  }, []);

  async function setLanguage(lang: AppLanguage) {
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, lang);
    } catch {
      // ignore storage error
    }
  }

  function t(key: TranslationKey): string {
    return translations[language][key] || translations.id[key];
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  return useContext(LanguageContext);
}
