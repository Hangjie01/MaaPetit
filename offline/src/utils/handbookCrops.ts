import data from '@/data/handbook/cropDetails.json';

interface CropDetails {
  enName: string;
  twName: string;
  ingredientId: string;
  maxFruits: number;
  seasonRaw: string;
  seedName: string;
  seedEnName: string;
  seedShop: { name: string; prices: number[]; currency: string }[];
  fruits: Record<string, number>;
}

export const cropDetails: Readonly<Record<string, CropDetails>> = data.crops;
export const dreamcrownNotes = data.dreamcrownGuideNotes;
