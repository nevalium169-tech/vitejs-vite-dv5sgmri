import React, { useEffect, useState } from 'react';
import {
  AdventurerRank,
  Quest,
  QuestType,
  User,
  UserRole,
} from './types';
import {
  ADVENTURER_CONTRACT_CLAUSES,
  calculateNetPayoutPerParticipant,
  calculateRankFromExp,
  canAdventurerTakeQuest,
  CONTRACT_VERSION,
  DEFAULT_GUILD_COMMISSION_RATE,
  RANK_ORDER,
} from './guildRules';
import './App.css';

const STORAGE_USER_KEY = 'guild_mvp_user_v1';
const STORAGE_QUESTS_KEY = 'guild_mvp_quests_v1';

const INITIAL_QUESTS: Quest[] = [
  {
    id: 'q-1',
    title: 'Antar Dokumen & Sampel ke Cikande',
    description:
      'Mengambil berkas dan mengantarkannya ke lokasi tujuan. Biaya bensin/transportasi dan keselamatan perjalanan ditanggung Petualang.',
    questType: 'SOLO',
    maxParticipants: 1,
    participants: [],
    minRank: 'F',
    location: 'Cikande, Serang',
    category: 'Kurir',
    deadline: 'Hari ini, 17:00 WIB',
    expReward: 30,
    reputationReward: 5,
    cashReward: 50000,
    guildCommissionRate: DEFAULT_GUILD_COMMISSION_RATE,
    status: 'OPEN',
    questGiverId: 'giver-demo-1',
    questGiverApproved: false,
    guildAdminApproved: false,
    createdAt: '2026-12-10',
  },
  {
    id: 'q-2',
    title: 'Pembersihan & Penataan Gudang Logistik',
    description:
      'Misi tim beranggotakan maksimal 3 orang untuk merapikan rak dan area gudang. Utamakan keselamatan kerja masing-masing.',
    questType: 'GROUP',
    maxParticipants: 3,
    participants: [],
    minRank: 'E',
    location: 'Jayanti, Tangerang',
    category: 'Tenaga Kerja',
    deadline: 'Besok, 14:00 WIB',
    expReward: 80,
    reputationReward: 12,
    cashReward: 300000,
    guildCommissionRate: DEFAULT_GUILD_COMMISSION_RATE,
    status: 'OPEN',
    questGiverId: 'giver-demo-2',
    questGiverApproved: false,
    guildAdminApproved: false,
    createdAt: '2026-12-10',
  },
  {
    id: 'q-3',
    title: 'Pengecekan & Dokumentasi Lapangan',
    description:
      'Survei kondisi fasilitas dan unggah foto laporan lengkap sebelum pengajuan persetujuan.',
    questType: 'SOLO',
    maxParticipants: 1,
    participants: [],
    minRank: 'D',
    location: 'Kawasan Industri',
    category: 'Survei & QC',
    deadline: '2 hari lagi',
    expReward: 150,
    reputationReward: 20,
    cashReward: 200000,
    guildCommissionRate: DEFAULT_GUILD_COMMISSION_RATE,
    status: 'OPEN',
    questGiverId: 'giver-demo-1',
    questGiverApproved: false,
    guildAdminApproved: false,
    createdAt: '2026-12-10',
  },
];

export function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(STORAGE_USER_KEY);
    return saved ? (JSON.parse(saved) as User) : null;
  });

  const [quests, setQuests] = useState<Quest[]>(() => {
    const saved = localStorage.getItem(STORAGE_QUESTS_KEY);
    return saved ? (JSON.parse(saved) as Quest[]) : INITIAL_QUESTS;
  });

  // Form Registrasi
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<UserRole>('ADVENTURER');
  const [contractAgreed, setContractAgreed] = useState(false);
  const [signedName, setSignedName] = useState('');
  const [formError, setFormError] = useState('');

  // Filter Guild Hall
  const [rankFilter, setRankFilter] = useState<'ALL' | AdventurerRank>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | QuestType>('ALL');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_QUESTS_KEY, JSON.stringify(quests));
  }, [quests]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = username.trim();
    if (!cleanName) {
      setFormError('Username wajib diisi.');
      return;
    }

    if (role === 'ADVENTURER') {
      if (!contractAgreed) {
        setFormError(
          'Sebagai Petualang, Anda wajib menyetujui kontrak tanggung jawab akomodasi & risiko kecelakaan.'
        );
        return;
      }
      if (signedName.trim().toLowerCase() !== cleanName.toLowerCase()) {
        setFormError(
          'Tanda tangan digital harus sama persis dengan Username yang didaftarkan.'
        );
        return;
      }
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      username: cleanName,
      role,
      rank: 'F',
      exp: 0,
      reputation: 0,
      balance: 0,
      activeQuestId: null,
      contract:
        role === 'ADVENTURER'
          ? {
              agreed: true,
              version: CONTRACT_VERSION,
              signedName: signedName.trim(),
              signedAt: new Date().toLocaleString('id-ID'),
              waivesAccommodationAndAccidentLiability: true,
            }
          : undefined,
    };

    setUser(newUser);
    setInfoMessage(`Selamat datang di Guild Hall, ${newUser.username}!`);
  };

  const handleTakeQuest = (questId: string) => {
    if (!user) return;
    setInfoMessage('');

    const target = quests.find((q) => q.id === questId);
    if (!target) return;

    const check = canAdventurerTakeQuest(user, target);
    if (!check.allowed) {
      alert(check.reason || 'Tidak dapat mengambil quest ini.');
      return;
    }

    const updatedParticipants = [...target.participants, user.id];
    const isNowFull = updatedParticipants.length >= target.maxParticipants;

    setQuests((prev) =>
      prev.map((q) =>
        q.id === questId
          ? {
              ...q,
              participants: updatedParticipants,
              status: isNowFull ? 'IN_PROGRESS' : 'OPEN',
            }
          : q
      )
    );

    setUser({
      ...user,
      activeQuestId: questId,
    });

    setInfoMessage(
      `Quest "${target.title}" berhasil diambil! Ingat: 1 Petualang = 1 Quest Aktif.`
    );
  };

  const handleSubmitProof = (questId: string) => {
    if (!user) return;
    setQuests((prev) =>
      prev.map((q) =>
        q.id === questId ? { ...q, status: 'PENDING_REVIEW' } : q
      )
    );
    setInfoMessage(
      'Bukti penyelesaian dikirim. Menunggu approval Quest Giver dan Admin Guild.'
    );
  };

  // Simulasi approval Quest Giver + Admin Guild agar alur EXP, Rank & saldo bisa langsung diuji di MVP
  const handleSimulateFullApproval = (questId: string) => {
    if (!user) return;
    const target = quests.find((q) => q.id === questId);
    if (!target) return;

    const netPerPerson = calculateNetPayoutPerParticipant(target);
    const nextExp = user.exp + target.expReward;
    const nextRank = calculateRankFromExp(nextExp);

    setQuests((prev) =>
      prev.map((q) =>
        q.id === questId
          ? {
              ...q,
              questGiverApproved: true,
              guildAdminApproved: true,
              status: 'COMPLETED_PAID',
            }
          : q
      )
    );

    setUser({
      ...user,
      exp: nextExp,
      rank: nextRank,
      reputation: user.reputation + target.reputationReward,
      balance: user.balance + netPerPerson,
      activeQuestId: user.activeQuestId === questId ? null : user.activeQuestId,
    });

    setInfoMessage(
      `Quest selesai & di-approve! +${target.expReward} EXP (Rank ${nextRank}) & +Rp ${netPerPerson.toLocaleString('id-ID')} (setelah komisi Guild 20%).`
    );
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_QUESTS_KEY);
    setUser(null);
    setQuests(INITIAL_QUESTS);
    setUsername('');
    setSignedName('');
    setContractAgreed(false);
    setFormError('');
    setInfoMessage('');
  };

  const filteredQuests = quests.filter((q) => {
    const matchRank = rankFilter === 'ALL' || q.minRank === rankFilter;
    const matchType = typeFilter === 'ALL' || q.questType === typeFilter;
    return matchRank && matchType;
  });

  if (!user) {
    return (
      <main style={{ maxWidth: 680, margin: '24px auto', padding: 16 }}>
        <h1>⚔️ Guild Hall — Registrasi</h1>
        <p>Daftar sebagai Petualang (Adventurer) atau Pemberi Misi (Quest Giver).</p>

        <form onSubmit={handleRegister}>
          <div style={{ marginBottom: 12 }}>
            <label>
              <strong>Peran:</strong>
            </label>
            <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
              <label>
                <input
                  type="radio"
                  name="role"
                  checked={role === 'ADVENTURER'}
                  onChange={() => setRole('ADVENTURER')}
                />{' '}
                Adventurer (Petualang)
              </label>
              <label>
                <input
                  type="radio"
                  name="role"
                  checked={role === 'QUEST_GIVER'}
                  onChange={() => setRole('QUEST_GIVER')}
                />{' '}
                Quest Giver
              </label>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label htmlFor="username">
              <strong>Username:</strong>
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: Nevalium"
              style={{ width: '100%', padding: 8, marginTop: 4 }}
            />
          </div>

          {role === 'ADVENTURER' && (
            <div
              style={{
                border: '1px solid #888',
                borderRadius: 8,
                padding: 12,
                marginBottom: 14,
              }}
            >
              <h3 style={{ marginTop: 0 }}>📜 Kontrak Perjanjian Petualang</h3>
              <ul style={{ paddingLeft: 18, marginTop: 6 }}>
                {ADVENTURER_CONTRACT_CLAUSES.map((clause, idx) => (
                  <li key={idx} style={{ marginBottom: 6 }}>
                    {clause}
                  </li>
                ))}
              </ul>

              <label style={{ display: 'block', marginTop: 10 }}>
                <input
                  type="checkbox"
                  checked={contractAgreed}
                  onChange={(e) => setContractAgreed(e.target.checked)}
                />{' '}
                Saya menyetujui bahwa biaya akomodasi & risiko kecelakaan selama quest ditanggung Petualang, serta Guild tidak bertanggung jawab.
              </label>

              <div style={{ marginTop: 10 }}>
                <label htmlFor="signedName">
                  <strong>Tanda Tangan Digital (ketik ulang Username):</strong>
                </label>
                <input
                  id="signedName"
                  type="text"
                  value={signedName}
                  onChange={(e) => setSignedName(e.target.value)}
                  placeholder="Ketik ulang username persis"
                  style={{ width: '100%', padding: 8, marginTop: 4 }}
                />
              </div>
            </div>
          )}

          {formError && (
            <p style={{ color: '#e05252', fontWeight: 600 }}>{formError}</p>
          )}

          <button type="submit" style={{ padding: '10px 16px', cursor: 'pointer' }}>
            Masuk ke Guild Hall
          </button>
        </form>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 820, margin: '20px auto', padding: 16 }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          borderBottom: '1px solid #555',
          paddingBottom: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>🏰 Guild Hall</h1>
          <p style={{ margin: '4px 0 0' }}>
            Akun: <strong>{user.username}</strong> ({user.role}) • Rank:{' '}
            <strong>{user.rank}</strong> • EXP: <strong>{user.exp}</strong> •
            Reputasi: <strong>{user.reputation}</strong> • Saldo:{' '}
            <strong>Rp {user.balance.toLocaleString('id-ID')}</strong>
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 13 }}>
            Status Quest Aktif:{' '}
            <strong>{user.activeQuestId ? user.activeQuestId : 'Tidak ada (Bisa ambil 1 quest)'}</strong>
          </p>
        </div>

        <button onClick={handleResetDemo} style={{ padding: '8px 12px', cursor: 'pointer' }}>
          Reset Demo
        </button>
      </header>

      {infoMessage && (
        <div
          style={{
            border: '1px solid #38b778',
            borderRadius: 8,
            padding: 10,
            marginBottom: 14,
          }}
        >
          {infoMessage}
        </div>
      )}

      {/* Filter Quest */}
      <section
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <label>
          Filter Min. Rank:{' '}
          <select
            value={rankFilter}
            onChange={(e) => setRankFilter(e.target.value as 'ALL' | AdventurerRank)}
          >
            <option value="ALL">Semua Rank</option>
            {RANK_ORDER.map((r) => (
              <option key={r} value={r}>
                Rank {r}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tipe Quest:{' '}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | QuestType)}
          >
            <option value="ALL">Solo & Grup</option>
            <option value="SOLO">Solo</option>
            <option value="GROUP">Grup</option>
          </select>
        </label>
      </section>

      {/* Daftar Quest */}
      <section style={{ display: 'grid', gap: 12 }}>
        {filteredQuests.map((quest) => {
          const netPerPerson = calculateNetPayoutPerParticipant(quest);
          const check = canAdventurerTakeQuest(user, quest);
          const isParticipant = quest.participants.includes(user.id);

          return (
            <article
              key={quest.id}
              style={{
                border: '1px solid #666',
                borderRadius: 10,
                padding: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>
                  [{quest.questType}] {quest.title}
                </h2>
                <strong>Min. Rank {quest.minRank}</strong>
              </div>

              <p style={{ margin: '8px 0' }}>{quest.description}</p>

              <p style={{ margin: '4px 0', fontSize: 13 }}>
                Lokasi: <strong>{quest.location}</strong> • Kategori:{' '}
                <strong>{quest.category}</strong> • Deadline:{' '}
                <strong>{quest.deadline}</strong> • Peserta:{' '}
                <strong>
                  {quest.participants.length}/{quest.maxParticipants}
                </strong>{' '}
                • Status: <strong>{quest.status}</strong>
              </p>

              <p style={{ margin: '4px 0 10px', fontSize: 13 }}>
                Reward: <strong>+{quest.expReward} EXP</strong>,{' '}
                <strong>+{quest.reputationReward} Reputasi</strong>,{' '}
                <strong>
                  Rp {quest.cashReward.toLocaleString('id-ID')}
                </strong>{' '}
                (Est. bersih/orang: Rp {netPerPerson.toLocaleString('id-ID')} setelah komisi{' '}
                {Math.round(quest.guildCommissionRate * 100)}%)
              </p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {user.role === 'ADVENTURER' && quest.status === 'OPEN' && !isParticipant && (
                  <button
                    onClick={() => handleTakeQuest(quest.id)}
                    disabled={!check.allowed}
                    title={check.reason}
                    style={{ padding: '8px 14px', cursor: check.allowed ? 'pointer' : 'not-allowed' }}
                  >
                    {check.allowed ? 'Ambil Quest' : check.reason}
                  </button>
                )}

                {isParticipant && quest.status !== 'COMPLETED_PAID' && (
                  <>
                    {quest.status === 'IN_PROGRESS' || quest.status === 'OPEN' ? (
                      <button
                        onClick={() => handleSubmitProof(quest.id)}
                        style={{ padding: '8px 14px', cursor: 'pointer' }}
                      >
                        Kirim Bukti Selesai
                      </button>
                    ) : null}

                    <button
                      onClick={() => handleSimulateFullApproval(quest.id)}
                      style={{ padding: '8px 14px', cursor: 'pointer' }}
                    >
                      Simulasi Approval (Giver + Admin)
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default App;
