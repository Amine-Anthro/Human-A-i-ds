import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable,
  ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { streakApi, impactApi, authApi, ongApi } from '../../services/api';
import { getUser, saveToken, saveUser, clearAuth } from '../../services/storage';
import { HA, haFonts, haShadow } from '../../theme/ha';
import {
  HAEyebrow, HATitle, Italic, HAButton, HAInput, HAErrorBanner,
} from '../../components/ha';
import {
  MetaphorIcon, MetaRice, MetaWater, MetaPill, MetaShelter,
} from '../../components/ha/Metaphors';

// Profile tab — board 11 from the design bundle. Avatar/identity header,
// saffron mega-impact number, 4-cell concrete-impact grid, settings list,
// and (for guests) an inline form to migrate to a full account.

type StreakData = {
  currentStreak: number;
  longestStreak: number;
  lastCheckIn: string | null;
  checkedInToday: boolean;
};

type ImpactData = {
  totalMetaphorUnits: number;
  metaphorType: string;
  metaphorLabel: string;
  totalEuros: number;
  causeName: string | null;
  ongName: string | null;
  totalQuizCompleted: number;
  totalWordleCompleted: number;
  totalMemoryCompleted: number;
};

type StoredUser = {
  id: string;
  username?: string;
  email?: string;
  isGuest: boolean;
  guestToken?: string;
};

function formatNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export default function ProfileScreen() {
  const router = useRouter();

  const [user, setUser] = useState<StoredUser | null>(null);
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [impact, setImpact] = useState<ImpactData | null>(null);
  const [ongMeta, setOngMeta] = useState<{ shortName: string; metaphorType: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [migrateOpen, setMigrateOpen] = useState(false);
  const [mUsername, setMUsername] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mPassword, setMPassword] = useState('');
  const [migrating, setMigrating] = useState(false);

  const fetchAll = useCallback(async () => {
    setError(null);
    const [s, i, o] = await Promise.allSettled([
      streakApi.get(),
      impactApi.get(),
      ongApi.getAll(),
    ]);
    if (s.status === 'fulfilled') setStreak(s.value);
    if (i.status === 'fulfilled') setImpact(i.value);

    // Resolve the user's current ONG meta if we have impact data with an ongName
    if (i.status === 'fulfilled' && o.status === 'fulfilled' && i.value.ongName) {
      const match = o.value.find((x: any) => x.name === i.value.ongName || x.shortName === i.value.ongName);
      if (match) setOngMeta({ shortName: match.shortName, metaphorType: match.metaphorType });
    }

    if (s.status === 'rejected' && i.status === 'rejected') {
      setError('Impossible de charger le profil.');
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { getUser().then(setUser); }, []);
  useFocusEffect(useCallback(() => { fetchAll(); }, [fetchAll]));

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  const handleMigrate = async () => {
    setError(null);
    if (!user?.guestToken) { setError('Token invité introuvable.'); return; }
    if (!mUsername || !mEmail || !mPassword) { setError('Merci de remplir tous les champs.'); return; }
    setMigrating(true);
    try {
      const data = await authApi.migrate(user.guestToken, mUsername, mEmail, mPassword);
      await saveToken(data.token);
      const newUser: StoredUser = {
        id: data.userId, username: data.username, email: data.email, isGuest: false,
      };
      await saveUser(newUser);
      setUser(newUser);
      setMigrateOpen(false);
      setMUsername(''); setMEmail(''); setMPassword('');
    } catch (err: any) {
      setError(err.message ?? 'La migration a échoué.');
    } finally {
      setMigrating(false);
    }
  };

  const handleLogout = async () => {
    await clearAuth();
    router.replace('/');
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: HA.sand, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={HA.terra}/>
      </View>
    );
  }

  const displayName = user?.isGuest ? 'Invité' : (user?.username ?? 'Utilisateur');
  const initial = (displayName ?? 'I').trim().charAt(0).toUpperCase();
  const memberSubtitle = user?.isGuest
    ? 'Compte anonyme · ta progression est sauvegardée'
    : user?.email ?? '';

  // Total of all challenges played, used to colour the "X quiz joués" sub-text.
  const totalGamesPlayed =
    (impact?.totalQuizCompleted ?? 0) +
    (impact?.totalWordleCompleted ?? 0) +
    (impact?.totalMemoryCompleted ?? 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: HA.sand }}
      contentContainerStyle={{ paddingTop: 56, paddingHorizontal: 22, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <HATitle size={22}>Mon impact</HATitle>
        <Pressable onPress={handleLogout}>
          <Text style={styles.headerAction}>Déconnexion</Text>
        </Pressable>
      </View>

      {error && <View style={{ marginTop: 14 }}><HAErrorBanner message={error}/></View>}

      {/* Avatar + name */}
      <View style={styles.avatarRow}>
        <View style={[styles.avatar, haShadow(HA.brown, 2, 3)]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.sub}>{memberSubtitle}</Text>
          <Text style={styles.sub}>
            {totalGamesPlayed} défi{totalGamesPlayed > 1 ? 's' : ''} joué{totalGamesPlayed > 1 ? 's' : ''}
            {streak ? ` · 🔥 ${streak.currentStreak} j` : ''}
          </Text>
        </View>
      </View>

      {/* Big saffron impact total */}
      <View style={{ marginTop: 28, alignItems: 'center' }}>
        <HAEyebrow>Ton impact cumulé</HAEyebrow>
        <Text style={styles.bigEuros}>{(impact?.totalEuros ?? 0).toFixed(2)} €</Text>
        <Text style={styles.bigEurosSubtitle}>
          {impact?.causeName ? `générés pour ${impact.causeName}` : 'choisis une cause pour démarrer'}
        </Text>
      </View>

      {/* Concrete impact grid */}
      <View style={styles.grid}>
        <ImpactTile
          icon={ongMeta?.metaphorType
            ? <MetaphorIcon type={ongMeta.metaphorType} size={36}/>
            : <MetaRice size={36}/>}
          big={formatNumber(impact?.totalMetaphorUnits ?? 0)}
          sub={`${impact?.metaphorLabel ?? 'unités'} · ${impact?.ongName ?? '—'}`}
        />
        <ImpactTile
          icon={<MetaWater size={36}/>}
          big={(streak?.currentStreak ?? 0).toString()}
          sub={`jour${(streak?.currentStreak ?? 0) > 1 ? 's' : ''} d'affilée`}
        />
        <ImpactTile
          icon={<MetaPill size={36}/>}
          big={(impact?.totalQuizCompleted ?? 0).toString()}
          sub="quiz complétés"
        />
        <ImpactTile
          icon={<MetaShelter size={36}/>}
          big={(impact?.totalMemoryCompleted ?? 0).toString()}
          sub={`memory · ${impact?.totalWordleCompleted ?? 0} wordle`}
        />
      </View>

      {/* Settings list */}
      <View style={{ marginTop: 22 }}>
        <HAEyebrow>Réglages</HAEyebrow>
        <View style={[styles.settingsBlock, haShadow(HA.brown)]}>
          <SettingsRow label="Mon ONG" value={ongMeta?.shortName ?? impact?.ongName ?? '—'} onPress={() => router.push('/ong')}/>
          <SettingsRow label="Ma cause" value={impact?.causeName ?? '—'} onPress={() => router.push('/ong')}/>
          <SettingsRow
            label="Compte"
            value={user?.isGuest ? 'Invité' : 'Complet'}
            onPress={() => user?.isGuest && setMigrateOpen(true)}
          />
          <SettingsRow label="Record de série" value={`${streak?.longestStreak ?? 0} j`} divider={false}/>
        </View>
      </View>

      {/* Inline migration form for guests */}
      {user?.isGuest && (
        <View style={{ marginTop: 22 }}>
          <HAEyebrow>Sauvegarder ta progression</HAEyebrow>
          <View style={[styles.migrateCard, haShadow(HA.brown)]}>
            <Text style={styles.migrateIntro}>
              Crée un compte pour conserver ton impact, ta série et ton historique sur tous tes appareils.
            </Text>

            {!migrateOpen ? (
              <View style={{ marginTop: 14 }}>
                <HAButton onPress={() => setMigrateOpen(true)}>Créer un compte</HAButton>
              </View>
            ) : (
              <View style={{ marginTop: 14, gap: 12 }}>
                <HAInput label="Nom d'utilisateur" value={mUsername} onChangeText={setMUsername}/>
                <HAInput label="Email" value={mEmail} onChangeText={setMEmail} keyboardType="email-address"/>
                <HAInput label="Mot de passe" value={mPassword} onChangeText={setMPassword} secureTextEntry/>
                <View style={{ marginTop: 6 }}>
                  <HAButton onPress={handleMigrate} loading={migrating}>Valider</HAButton>
                </View>
                <Pressable onPress={() => setMigrateOpen(false)} disabled={migrating}>
                  <Text style={styles.cancelText}>Annuler</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function ImpactTile({
  icon, big, sub,
}: { icon: React.ReactNode; big: string; sub: string }) {
  return (
    <View style={[styles.tile, haShadow(HA.brown)]}>
      <View>{icon}</View>
      <Text style={styles.tileBig}>
        <Italic>{big}</Italic>
      </Text>
      <Text style={styles.tileSub} numberOfLines={2}>{sub}</Text>
    </View>
  );
}

function SettingsRow({
  label, value, onPress, divider = true,
}: { label: string; value: string; onPress?: () => void; divider?: boolean }) {
  const inner = (
    <View style={[styles.settingsRow, !divider && { borderBottomWidth: 0 }]}>
      <Text style={styles.settingsLabel}>{label}</Text>
      <Text style={styles.settingsValue}>
        {value} {onPress ? '›' : ''}
      </Text>
    </View>
  );
  return onPress
    ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>{inner}</Pressable>
    : inner;
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerAction: { fontSize: 12.5, color: HA.terra, fontWeight: '600', fontFamily: haFonts.body },

  avatarRow: {
    marginTop: 22, flexDirection: 'row', gap: 14, alignItems: 'center',
  },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: HA.skinL, borderWidth: 2.2, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: {
    fontFamily: haFonts.serif, fontWeight: '700', fontSize: 26, color: HA.brown,
  },
  name: { fontFamily: haFonts.serif, fontSize: 22, color: HA.brown, lineHeight: 26 },
  sub: { fontSize: 12.5, color: HA.mu, marginTop: 2, fontFamily: haFonts.body },

  bigEuros: {
    fontFamily: haFonts.serif, fontSize: 56, color: HA.saffron,
    lineHeight: 56, marginTop: 6, letterSpacing: -1.12,
  },
  bigEurosSubtitle: { fontSize: 12, color: HA.mu, marginTop: 4, fontFamily: haFonts.body },

  grid: { marginTop: 22, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.5%',
    padding: 12,
    backgroundColor: HA.card,
    borderWidth: 2, borderColor: HA.brown, borderRadius: 14,
  },
  tileBig: {
    fontFamily: haFonts.serif, fontSize: 22, color: HA.brown, marginTop: 4, letterSpacing: -0.22,
  },
  tileSub: { fontSize: 11.5, color: HA.mu, marginTop: 2, fontFamily: haFonts.body },

  settingsBlock: {
    marginTop: 10, backgroundColor: HA.card,
    borderWidth: 1.8, borderColor: HA.brown, borderRadius: 14,
    overflow: 'hidden',
  },
  settingsRow: {
    paddingVertical: 13, paddingHorizontal: 14,
    flexDirection: 'row', justifyContent: 'space-between',
    borderBottomWidth: 1, borderBottomColor: 'rgba(44,26,14,0.08)',
  },
  settingsLabel: { fontSize: 14, color: HA.brown, fontFamily: haFonts.body },
  settingsValue: { fontSize: 14, color: HA.terra, fontWeight: '600', fontFamily: haFonts.body },

  migrateCard: {
    marginTop: 10, padding: 16,
    backgroundColor: HA.cream,
    borderWidth: 1.8, borderColor: HA.terra, borderStyle: 'dashed', borderRadius: 14,
  },
  migrateIntro: { fontSize: 13.5, color: HA.brownSoft, lineHeight: 20, fontFamily: haFonts.body },
  cancelText: {
    textAlign: 'center', fontSize: 13, color: HA.mu, fontFamily: haFonts.body,
  },
});
