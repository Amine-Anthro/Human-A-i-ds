import { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';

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

  const handleWatch = () => {
    setWatching(true);
    // Stub : simule la durée d'une vidéo AdMob. Sera remplacé par l'API réelle.
    setTimeout(() => {
      setWatching(false);
      onComplete('rewarded_video');
    }, STUB_VIDEO_DURATION_MS);
  };

  const handleSkip = () => {
    onComplete('banner');
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      {/* pointer-events: auto contourne un bug connu de react-native-web où
          le wrapper du <Modal> hérite de pointer-events:none et bloque les clics. */}
      <View style={[styles.backdrop, { pointerEvents: 'auto' } as any]}>
        <View style={[styles.card, { pointerEvents: 'auto' } as any]}>
          {watching ? (
            <>
              <ActivityIndicator size="large" color="#2e7d32" />
              <Text style={styles.watchingTitle}>Vidéo en cours…</Text>
              <Text style={styles.watchingSub}>Merci pour ton soutien !</Text>
            </>
          ) : (
            <>
              <Text style={styles.emoji}>🎁</Text>
              <Text style={styles.title}>Double ta contribution !</Text>
              <Text style={styles.description}>
                Regarde une courte vidéo pour multiplier par 10 l'impact de cette session.
              </Text>

              <TouchableOpacity style={styles.btnPrimary} onPress={handleWatch} activeOpacity={0.8}>
                <Text style={styles.btnPrimaryText}>Regarder la vidéo</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.btnSecondary} onPress={handleSkip} activeOpacity={0.8}>
                <Text style={styles.btnSecondaryText}>Non merci</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 12,
  },
  emoji: { fontSize: 44 },
  title: { fontSize: 20, fontWeight: '800', color: '#1a1a1a', textAlign: 'center' },
  description: { fontSize: 14, color: '#555', textAlign: 'center', lineHeight: 20 },

  btnPrimary: {
    backgroundColor: '#2e7d32',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
    marginTop: 6,
  },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  btnSecondary: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
  },
  btnSecondaryText: { color: '#888', fontWeight: '600', fontSize: 14 },

  watchingTitle: { fontSize: 17, fontWeight: '700', color: '#2e7d32', marginTop: 6 },
  watchingSub: { fontSize: 13, color: '#666' },
});
