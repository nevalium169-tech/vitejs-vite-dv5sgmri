import { AdventurerRank, Quest, User } from './types';

export const RANK_ORDER: AdventurerRank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];

export const RANK_MIN_EXP: Record<AdventurerRank, number> = {
  F: 0,
  E: 100,
  D: 250,
  C: 500,
  B: 1000,
  A: 2000,
  S: 4000,
};

export const DEFAULT_GUILD_COMMISSION_RATE = 0.2; // 20%

export const CONTRACT_VERSION = 'v1.0-WAIVER';

export const ADVENTURER_CONTRACT_CLAUSES: string[] = [
  'Petualang berstatus mitra mandiri/independen dan bukan karyawan atau perwakilan hukum Guild.',
  'Seluruh biaya akomodasi, transportasi, konsumsi, maupun perlengkapan selama menjalankan quest sepenuhnya ditanggung oleh Petualang (kecuali dinyatakan lain oleh pemberi quest).',
  'Segala risiko cedera, kerugian, maupun kecelakaan kerja selama menjalankan quest sepenuhnya ditanggung oleh Petualang.',
  'Guild tidak bertanggung jawab dan dibebaskan dari segala tuntutan ganti rugi, biaya medis, maupun klaim apa pun atas kejadian selama quest berlangsung.',
];

export function calculateRankFromExp(exp: number): AdventurerRank {
  let currentRank: AdventurerRank = 'F';
  for (const rank of RANK_ORDER) {
    if (exp >= RANK_MIN_EXP[rank]) {
      currentRank = rank;
    }
  }
  return currentRank;
}

export function canAdventurerTakeQuest(
  user: User,
  quest: Quest
): { allowed: boolean; reason?: string } {
  if (user.role !== 'ADVENTURER') {
    return { allowed: false, reason: 'Hanya akun Petualang yang dapat mengambil quest.' };
  }

  if (!user.contract?.agreed) {
    return { allowed: false, reason: 'Kontrak tanggung jawab Petualang belum disetujui.' };
  }

  // Aturan inti: 1 Petualang = 1 Quest Aktif (baik Solo maupun Grup)
  if (user.activeQuestId !== null) {
    return {
      allowed: false,
      reason: 'Anda masih memiliki 1 quest aktif. Selesaikan quest tersebut terlebih dahulu.',
    };
  }

  if (quest.status !== 'OPEN') {
    return { allowed: false, reason: 'Quest ini sudah tidak terbuka.' };
  }

  if (quest.participants.includes(user.id)) {
    return { allowed: false, reason: 'Anda sudah terdaftar di quest ini.' };
  }

  if (quest.participants.length >= quest.maxParticipants) {
    return { allowed: false, reason: 'Kuota peserta quest sudah penuh.' };
  }

  const userRankIndex = RANK_ORDER.indexOf(user.rank);
  const minRankIndex = RANK_ORDER.indexOf(quest.minRank);
  if (userRankIndex < minRankIndex) {
    return { allowed: false, reason: `Minimal diperlukan Rank ${quest.minRank} untuk quest ini.` };
  }

  return { allowed: true };
}

export function calculateNetPayoutPerParticipant(quest: Quest): number {
  if (quest.cashReward <= 0 || quest.maxParticipants <= 0) return 0;
  const commission = quest.cashReward * quest.guildCommissionRate;
  const netTotal = Math.max(0, quest.cashReward - commission);
  return Math.floor(netTotal / quest.maxParticipants);
}

