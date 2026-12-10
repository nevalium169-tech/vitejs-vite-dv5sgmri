export type UserRole = 'ADVENTURER' | 'QUEST_GIVER';

export type AdventurerRank = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type QuestType = 'SOLO' | 'GROUP';

export type QuestStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING_REVIEW'
  | 'PENDING_GUILD_APPROVAL'
  | 'COMPLETED_PAID'
  | 'DISPUTED';

export interface ContractAgreement {
  agreed: boolean;
  version: string;
  signedName: string;
  signedAt: string;
  waivesAccommodationAndAccidentLiability: boolean;
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
  rank: AdventurerRank;
  exp: number;
  reputation: number;
  balance: number; // Saldo / komisi uang asli (Rp)
  activeQuestId: string | null; // Aturan: 1 Petualang = 1 Quest Aktif
  contract?: ContractAgreement;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  questType: QuestType;
  maxParticipants: number; // 1 untuk SOLO, misal 2-5 untuk GROUP
  participants: string[]; // Daftar userId petualang yang tergabung
  minRank: AdventurerRank;
  location: string;
  category: string;
  deadline: string;
  expReward: number;
  reputationReward: number;
  cashReward: number; // Nominal uang asli (0 jika murni reputasi/EXP)
  guildCommissionRate: number; // Contoh: 0.2 (20%)
  status: QuestStatus;
  questGiverId: string;
  proofPhotoUrl?: string;
  questGiverApproved: boolean;
  guildAdminApproved: boolean;
  createdAt: string;
}
