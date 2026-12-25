import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { challengesApi } from '../services/api';
import { formatEuros, formatNumber } from '../services/format';
import { HA, haFonts, haShadow } from '../theme/ha';
import { HAButton, HAErrorBanner, HAEyebrow, HATitle, Italic } from './ha';
import { MetaphorIcon } from './ha/Metaphors';
import RewardedVideoPrompt from './RewardedVideoPrompt';

// Fin de partie commune aux 3 jeux : proposition de vidéo, enregistrement du don,
// puis affichage du montant réellement enregistré par le serveur (jamais calculé ici).

type AdType = 'banner' | 'rewarded_video';

type Credit = {
  impactEuros: number;
  metaphorUnits: number;
  metaphorLabel: string;
  metaphorType: string | null;
  ongShortName: string | null; // null : aucune ONG choisie, donc aucun don
};

export default function ChallengeCredit({ type }: { type: 'quiz' | 'wordle' | 'memory' }) {
  const router = useRouter();
  const [showAdPrompt, setShowAdPrompt] = useState(false);
  const [adType, setAdType] = useState<AdType | null>(null); // conservé pour pouvoir réessayer
  const [saving, setSaving] = useState(false);
  const [credit, setCredit] = useState<Credit | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (choice: AdType) => {
    setShowAdPrompt(false);
    setAdType(choice);
    setError(null);
    setSaving(true);
    try {
      setCredit(await challengesApi.complete(type, choice));
    } catch (e: any) {
      setError(e.message ?? "Ton don n'a pas pu être enregistré.");
    } finally {
      setSaving(false);
    }
  };

  if (credit) {
    return (
      <View style={styles.wrap}>
        <View style={[styles.card, haShadow(HA.brown, 4, 5)]}>
          {credit.ongShortName ? (
            <>
              <View style={styles.iconBox}>
                <MetaphorIcon type={credit.metaphorType} size={44}/>
              </View>
              <View style={{ flex: 1 }}>
                <HAEyebrow>Ton don · {credit.ongShortName}</HAEyebrow>
                <HATitle size={24} style={{ marginTop: 4 }}>
                  <Italic>+{formatNumber(credit.metaphorUnits)}</Italic> {credit.metaphorLabel}
                </HATitle>
                <Text style={styles.subtle}>≈ {formatEuros(credit.impactEuros)} de revenu pub (estimation)</Text>
              </View>
            </>
          ) : (
            <View style={{ flex: 1 }}>
              <HAEyebrow>Défi validé</HAEyebrow>
              <Text style={styles.subtle}>
                Tu n'as pas encore choisi d'ONG : cette partie n'a pas généré de don.
              </Text>
            </View>
          )}
        </View>
        {!credit.ongShortName && (
          <HAButton onPress={() => router.navigate('/ong')}>Choisir une cause →</HAButton>
        )}
        <HAButton
          variant={credit.ongShortName ? 'primary' : 'ghost'}
          onPress={() => router.navigate('/challenges')}
        >
          Retour aux défis
        </HAButton>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {error && <HAErrorBanner message={error}/>}
      {saving ? (
        <ActivityIndicator color={HA.terra}/>
      ) : (
        <>
          <HAButton onPress={() => adType ? submit(adType) : setShowAdPrompt(true)}>
            {adType ? 'Réessayer' : 'Valider mon don →'}
          </HAButton>
          {error && (
            <HAButton variant="ghost" onPress={() => router.navigate('/challenges')}>Retour aux défis</HAButton>
          )}
        </>
      )}
      <RewardedVideoPrompt visible={showAdPrompt} onComplete={submit}/>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 12 },
  card: {
    flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16,
    backgroundColor: HA.cream, borderWidth: 2.4, borderColor: HA.brown, borderRadius: 18,
  },
  iconBox: {
    width: 56, height: 56, backgroundColor: HA.sand,
    borderRadius: 12, borderWidth: 1.8, borderColor: HA.brown,
    alignItems: 'center', justifyContent: 'center',
  },
  subtle: { fontSize: 12.5, color: HA.mu, marginTop: 4, lineHeight: 18, fontFamily: haFonts.body },
});
