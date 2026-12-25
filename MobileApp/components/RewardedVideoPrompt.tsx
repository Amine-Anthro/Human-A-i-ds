import { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { HA, haFonts, haShadow } from '../theme/ha';
import { HAButton, HATitle, Italic } from './ha';

// Durée simulée de la "vidéo" tant qu'AdMob n'est pas branché.
// À remplacer par un vrai appel rewardedAd.show() quand on intègrera
// react-native-google-mobile-ads.
const STUB_VIDEO_DURATION_MS = 2000;

type Props = {
  visible: boolean;
  // Appelé avec le type de pub effectivement "visionnée" :
  // 'rewarded_video' si l'utilisateur a regardé la vidéo,
  // 'banner' s'il a refusé (on crédite quand même, car il a vu la bannière).
  onComplete: (adType: 'banner' | 'rewarded_video') => void;
};

export default function RewardedVideoPrompt({ visible, onComplete }: Props) {
  const [watching, setWatching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Écran quitté pendant la vidéo : on n'exécute pas la suite sur un écran démonté
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const handleWatch = () => {
    setWatching(true);
    // Stub : simule la durée d'une vidéo AdMob. Sera remplacé par l'API réelle.
    timer.current = setTimeout(() => {
      setWatching(false);
      onComplete('rewarded_video');
    }, STUB_VIDEO_DURATION_MS);
  };

  const handleSkip = () => onComplete('banner');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      // Bouton retour Android = "Non merci"
      onRequestClose={() => { if (!watching) handleSkip(); }}
    >
      {/* pointer-events: auto contourne un bug connu de react-native-web où
          le wrapper du <Modal> hérite de pointer-events:none et bloque les clics. */}
      <View style={[styles.backdrop, { pointerEvents: 'auto' } as any]}>
        <View style={[styles.card, haShadow(HA.brown, 4, 5), { pointerEvents: 'auto' } as any]}>
          {watching ? (
            <>
              <ActivityIndicator size="large" color={HA.terra}/>
              <Text style={styles.watchingTitle}>Vidéo en cours…</Text>
              <Text style={styles.description}>
                Simulation : la régie publicitaire n'est pas encore branchée.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.emoji}>🎁</Text>
              <HATitle size={26} style={{ textAlign: 'center' }}>
                Multiplie ton don <Italic>par 10</Italic>
              </HATitle>
              <Text style={styles.description}>
                Regarde une courte vidéo pour que cette partie rapporte 10 fois plus à ton ONG.
              </Text>
              <HAButton onPress={handleWatch}>Regarder la vidéo</HAButton>
              <HAButton variant="ghost" onPress={handleSkip}>Non merci</HAButton>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(44,26,14,0.55)',
    justifyContent: 'center', alignItems: 'center', padding: 24,
  },
  card: {
    backgroundColor: HA.card, borderWidth: 2.4, borderColor: HA.brown, borderRadius: 18,
    padding: 24, width: '100%', maxWidth: 360, alignItems: 'center', gap: 12,
  },
  emoji: { fontSize: 44 },
  description: {
    fontSize: 14, color: HA.brownSoft, textAlign: 'center', lineHeight: 20,
    marginBottom: 4, fontFamily: haFonts.body,
  },
  watchingTitle: { fontFamily: haFonts.serif, fontSize: 20, color: HA.terra, marginTop: 6 },
});
