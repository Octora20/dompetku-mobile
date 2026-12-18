import React from 'react';
import {
  Utensils,
  Car,
  ShoppingBag,
  FileText,
  Film,
  Book,
  HeartPulse,
  CreditCard,
  Briefcase,
  TrendingUp,
  PieChart,
  Gift,
  Coffee,
  Home,
  Wifi,
  Zap,
  Gamepad2,
  Plane,
  Smartphone,
  Shirt,
  Sparkles,
  Tag,
  Coins,
  GraduationCap,
  Baby,
  Dumbbell,
  Music,
  ShoppingBasket,
  Wallet,
} from 'lucide-react-native';
import { neoColors } from '../theme/neo';

export const AVAILABLE_CATEGORY_ICONS = [
  { key: 'utensils', label: 'Makan & Minum', icon: Utensils },
  { key: 'coffee', label: 'Kopi & Kafe', icon: Coffee },
  { key: 'shopping-bag', label: 'Belanja', icon: ShoppingBag },
  { key: 'shopping-basket', label: 'Groceries / Pasar', icon: ShoppingBasket },
  { key: 'car', label: 'Transportasi', icon: Car },
  { key: 'home', label: 'Tempat Tinggal', icon: Home },
  { key: 'zap', label: 'Listrik & Utilitas', icon: Zap },
  { key: 'wifi', label: 'Internet / Wifi', icon: Wifi },
  { key: 'smartphone', label: 'Pulsa & Paket', icon: Smartphone },
  { key: 'file-text', label: 'Tagihan Rutin', icon: FileText },
  { key: 'credit-card', label: 'Cicilan / Kartu', icon: CreditCard },
  { key: 'heart-pulse', label: 'Kesehatan & Medis', icon: HeartPulse },
  { key: 'dumbbell', label: 'Olahraga / Fitness', icon: Dumbbell },
  { key: 'film', label: 'Hiburan / Bioskop', icon: Film },
  { key: 'gamepad-2', label: 'Game / Gaming', icon: Gamepad2 },
  { key: 'music', label: 'Musik / Konser', icon: Music },
  { key: 'plane', label: 'Liburan / Wisata', icon: Plane },
  { key: 'book', label: 'Buku / Edukasi', icon: Book },
  { key: 'graduation-cap', label: 'Kuliah / Sekolah', icon: GraduationCap },
  { key: 'shirt', label: 'Pakaian / Fashion', icon: Shirt },
  { key: 'baby', label: 'Keluarga / Anak', icon: Baby },
  { key: 'gift', label: 'Hadiah / Kado', icon: Gift },
  { key: 'briefcase', label: 'Gaji / Pekerjaan', icon: Briefcase },
  { key: 'trending-up', label: 'Freelance & Usaha', icon: TrendingUp },
  { key: 'coins', label: 'Investasi / Passive', icon: Coins },
  { key: 'pie-chart', label: 'Dividen / Bunga', icon: PieChart },
  { key: 'wallet', label: 'Dompet / Kas', icon: Wallet },
  { key: 'sparkles', label: 'Lainnya / Bonus', icon: Sparkles },
  { key: 'tag', label: 'Umum', icon: Tag },
];

export function getCategoryIconComponent(
  iconKey?: string | null,
  size: number = 15,
  color: string = neoColors.black
) {
  const match = AVAILABLE_CATEGORY_ICONS.find((item) => item.key === iconKey);
  const IconComponent = match ? match.icon : Tag;
  return <IconComponent size={size} color={color} strokeWidth={2.4} />;
}
