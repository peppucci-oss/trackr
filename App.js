import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Modal,
  Alert,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TRANSLATIONS = {
  fr: {
    tagline: 'Votre tableau de bord personnel',
    timeTitle: 'Durée Écoulée',
    timeDesc: 'Mesurez le temps depuis un événement marquant.',
    counterTitle: 'Occurrences',
    counterDesc: 'Suivez vos répétitions d\'un simple clic ou raccourci.',
    archiveTitle: 'Archives',
    archiveDesc: 'Consultez l\'historique de vos compteurs clôturés.',
    home: 'Accueil',
    back: '← Accueil',
    activeTimers: 'compteurs actifs',
    activeCounters: 'compteurs d\'occurrences',
    archivedCount: 'sessions clôturées',
    addTimer: '+ Nouveau compteur de temps',
    addCounter: '+ Nouveau compteur d\'occurrences',
    modalTitleTime: 'Nouveau compteur de temps',
    modalTitleCounter: 'Nouveau compteur d\'occurrences',
    editTitleTime: 'Modifier le compteur',
    namePlaceholder: 'Nom de l\'événement (ex: Sans GSM)',
    counterPlaceholder: 'Nom de l\'événement (ex: Cafés)',
    datePlaceholder: 'Date et heure (AAAA-MM-JJ HH:mm)',
    initialValuePlaceholder: 'Valeur initiale (défaut: 0)',
    stepPlaceholder: 'Pas d\'incrément (défaut: 1)',
    useNow: 'Prendre l\'heure actuelle',
    save: 'Enregistrer',
    cancel: 'Annuler',
    tapToAdd: 'Appuyez pour ajouter',
    stopAndArchive: 'Clôturer',
    confirmStopTitle: 'Clôturer le compteur',
    confirmStopDesc: 'Voulez-vous figer ce compteur et l\'envoyer dans les archives ?',
    emptyArchive: 'Aucun compteur archivé pour le moment.',
    clearAllArchive: 'Vider toutes les archives',
    confirmClearTitle: 'Supprimer tout l\'historique ?',
    confirmClearDesc: 'Cette action supprimera définitivement toutes les archives.',
    endedOn: 'Terminé le',
    totalDuration: 'Durée totale :',
    days: 'j',
    hours: 'h',
    minutes: 'm',
    seconds: 's',
    linkCopied: 'Lien copié dans le presse-papier pour vos raccourcis Siri / Google !',
  },
  en: {
    tagline: 'Your personal minimalist tracker',
    timeTitle: 'Time Elapsed',
    timeDesc: 'Track elapsed time since key milestones.',
    counterTitle: 'Occurrences',
    counterDesc: 'Log habits with a single tap or voice shortcut.',
    archiveTitle: 'History / Archives',
    archiveDesc: 'Review all completed and stopped trackers.',
    home: 'Home',
    back: '← Home',
    activeTimers: 'active timers',
    activeCounters: 'occurrence trackers',
    archivedCount: 'archived sessions',
    addTimer: '+ New Time Tracker',
    addCounter: '+ New Occurrence Tracker',
    modalTitleTime: 'New Time Tracker',
    modalTitleCounter: 'New Occurrence Tracker',
    editTitleTime: 'Edit Tracker',
    namePlaceholder: 'Event name (e.g. No phone screen)',
    counterPlaceholder: 'Event name (e.g. Coffees)',
    datePlaceholder: 'Date and time (YYYY-MM-DD HH:mm)',
    initialValuePlaceholder: 'Initial count (default: 0)',
    stepPlaceholder: 'Step amount (default: 1)',
    useNow: 'Use current time',
    save: 'Save',
    cancel: 'Cancel',
    tapToAdd: 'Tap to add',
    stopAndArchive: 'Finish & Archive',
    confirmStopTitle: 'Finish Tracker',
    confirmStopDesc: 'Do you want to stop this timer and move it to the archive?',
    emptyArchive: 'No completed trackers yet.',
    clearAllArchive: 'Clear all archives',
    confirmClearTitle: 'Delete all history?',
    confirmClearDesc: 'This will permanently remove all archived sessions.',
    endedOn: 'Ended on',
    totalDuration: 'Total duration:',
    days: 'd',
    hours: 'h',
    minutes: 'm',
    seconds: 's',
    linkCopied: 'Link copied to clipboard for Siri / Google Shortcuts!',
  }
};

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('home'); // 'home' | 'time' | 'counter' | 'archive'
  const [lang, setLang] = useState('fr');

  // State
  const [timers, setTimers] = useState([]);
  const [archives, setArchives] = useState([]);
  const [counters, setCounters] = useState([]);
  const [timeNow, setTimeNow] = useState(Date.now());

  // Modal State
  const [isTimeModalVisible, setIsTimeModalVisible] = useState(false);
  const [editingTimerId, setEditingTimerId] = useState(null);
  const [timerTitle, setTimerTitle] = useState('');
  const [timerDateInput, setTimerDateInput] = useState('');

  const [isCounterModalVisible, setIsCounterModalVisible] = useState(false);
  const [counterTitle, setCounterTitle] = useState('');
  const [counterInitialVal, setCounterInitialVal] = useState('0');
  const [counterStep, setCounterStep] = useState('1');

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    loadData();
    const interval = setInterval(() => setTimeNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const savedLang = await AsyncStorage.getItem('@trackr_lang');
      const savedTimers = await AsyncStorage.getItem('@trackr_timers');
      const savedCounters = await AsyncStorage.getItem('@trackr_counters');
      const savedArchives = await AsyncStorage.getItem('@trackr_archives');

      let loadedCounters = [];
      if (savedLang) setLang(savedLang);
      if (savedTimers) setTimers(JSON.parse(savedTimers));
      if (savedArchives) setArchives(JSON.parse(savedArchives));
      if (savedCounters) {
        loadedCounters = JSON.parse(savedCounters);
        setCounters(loadedCounters);
      }

      // Query params handler (?inc=ID)
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const incId = urlParams.get('inc');
        if (incId && loadedCounters.length > 0) {
          const target = loadedCounters.find((c) => c.id === incId);
          if (target) {
            const updated = loadedCounters.map((c) =>
              c.id === incId ? { ...c, count: c.count + (c.step || 1) } : c
            );
            setCounters(updated);
            await AsyncStorage.setItem('@trackr_counters', JSON.stringify(updated));
            setCurrentScreen('counter');
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleLanguage = async () => {
    const newLang = lang === 'fr' ? 'en' : 'fr';
    setLang(newLang);
    await AsyncStorage.setItem('@trackr_lang', newLang);
  };

  const saveTimersToStorage = async (data) => {
    setTimers(data);
    await AsyncStorage.setItem('@trackr_timers', JSON.stringify(data));
  };

  const saveArchivesToStorage = async (data) => {
    setArchives(data);
    await AsyncStorage.setItem('@trackr_archives', JSON.stringify(data));
  };

  const saveCountersToStorage = async (data) => {
    setCounters(data);
    await AsyncStorage.setItem('@trackr_counters', JSON.stringify(data));
  };

  const formatCurrentDateTime = (dateObj = new Date()) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
  };

  const calculateElapsedTime = (startDateStr, endDateMs = timeNow) => {
    const start = new Date(startDateStr).getTime();
    const diff = Math.max(0, endDateMs - start);
    return {
      totalMs: diff,
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    };
  };

  // Timer Handlers
  const openNewTimerModal = () => {
    setEditingTimerId(null);
    setTimerTitle('');
    setTimerDateInput(formatCurrentDateTime());
    setIsTimeModalVisible(true);
  };

  const openEditTimerModal = (timer) => {
    setEditingTimerId(timer.id);
    setTimerTitle(timer.title);
    setTimerDateInput(formatCurrentDateTime(new Date(timer.startDate)));
    setIsTimeModalVisible(true);
  };

  const handleSaveTimer = () => {
    if (!timerTitle.trim()) return;
    const parsedDate = new Date(timerDateInput.replace(' ', 'T'));
    if (isNaN(parsedDate.getTime())) {
      alert('Format requis : AAAA-MM-JJ HH:mm');
      return;
    }

    if (editingTimerId) {
      const updated = timers.map((item) =>
        item.id === editingTimerId ? { ...item, title: timerTitle, startDate: parsedDate.toISOString() } : item
      );
      saveTimersToStorage(updated);
    } else {
      const newTimer = { id: Date.now().toString(), title: timerTitle, startDate: parsedDate.toISOString() };
      saveTimersToStorage([...timers, newTimer]);
    }
    setIsTimeModalVisible(false);
  };

  const stopAndArchiveTimer = (timer) => {
    const confirmAction = () => {
      const stopTimestamp = Date.now();
      const duration = calculateElapsedTime(timer.startDate, stopTimestamp);
      const newArchive = {
        id: Date.now().toString(),
        title: timer.title,
        startDate: timer.startDate,
        endDate: new Date(stopTimestamp).toISOString(),
        duration,
      };

      const updatedTimers = timers.filter((t) => t.id !== timer.id);
      const updatedArchives = [newArchive, ...archives];
      saveTimersToStorage(updatedTimers);
      saveArchivesToStorage(updatedArchives);
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`${t.confirmStopTitle}\n${t.confirmStopDesc}`)) {
        confirmAction();
      }
    } else {
      Alert.alert(t.confirmStopTitle, t.confirmStopDesc, [
        { text: t.cancel, style: 'cancel' },
        { text: t.stopAndArchive, onPress: confirmAction }
      ]);
    }
  };

  const deleteTimer = (id) => {
    saveTimersToStorage(timers.filter((t) => t.id !== id));
  };

  // Archive Handlers
  const deleteArchive = (id) => {
    saveArchivesToStorage(archives.filter((a) => a.id !== id));
  };

  const clearAllArchives = () => {
    const proceed = () => saveArchivesToStorage([]);
    if (Platform.OS === 'web') {
      if (window.confirm(`${t.confirmClearTitle}\n${t.confirmClearDesc}`)) proceed();
    } else {
      Alert.alert(t.confirmClearTitle, t.confirmClearDesc, [
        { text: t.cancel, style: 'cancel' },
        { text: t.clearAllArchive, style: 'destructive', onPress: proceed }
      ]);
    }
  };

  // Counter Handlers
  const openNewCounterModal = () => {
    setCounterTitle('');
    setCounterInitialVal('0');
    setCounterStep('1');
    setIsCounterModalVisible(true);
  };

  const handleSaveCounter = () => {
    if (!counterTitle.trim()) return;
    const count = parseInt(counterInitialVal, 10) || 0;
    const step = parseInt(counterStep, 10) || 1;
    const newCounter = { id: Date.now().toString(), title: counterTitle, count, step };
    saveCountersToStorage([...counters, newCounter]);
    setIsCounterModalVisible(false);
  };

  const incrementCounter = (id) => {
    const updated = counters.map((c) =>
      c.id === id ? { ...c, count: c.count + (c.step || 1) } : c
    );
    saveCountersToStorage(updated);
  };

  const decrementCounter = (id) => {
    const updated = counters.map((c) =>
      c.id === id ? { ...c, count: Math.max(0, c.count - (c.step || 1)) } : c
    );
    saveCountersToStorage(updated);
  };

  const resetCounter = (id) => {
    const updated = counters.map((c) => (c.id === id ? { ...c, count: 0 } : c));
    saveCountersToStorage(updated);
  };

  const deleteCounter = (id) => {
    saveCountersToStorage(counters.filter((c) => c.id !== id));
  };

  const copyShortcutLink = (id) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const shortcutUrl = `${window.location.origin}/?inc=${id}`;
      navigator.clipboard.writeText(shortcutUrl);
      alert(t.linkCopied);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.topBar}>
        {currentScreen === 'home' ? (
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}><Text style={styles.logoLetter}>T</Text></View>
            <Text style={styles.brandTitle}>TRACKR</Text>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setCurrentScreen('home')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>{t.back}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.langButton} onPress={toggleLanguage}>
          <Text style={styles.langText}>{lang === 'fr' ? '🇬🇧 EN' : '🇫🇷 FR'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* VUE 1 : ACCUEIL */}
        {currentScreen === 'home' && (
          <View style={styles.homeContainer}>
            <View style={styles.heroSection}>
              <Text style={styles.heroSub}>{t.tagline}</Text>
            </View>

            {/* Carte Durée */}
            <TouchableOpacity
              style={[styles.menuCard, styles.menuCardBlue]}
              activeOpacity={0.85}
              onPress={() => setCurrentScreen('time')}
            >
              <View style={styles.menuCardHeader}>
                <Text style={styles.menuCardIcon}>⏱️</Text>
                <Text style={styles.badge}>{timers.length} {t.activeTimers}</Text>
              </View>
              <Text style={styles.menuCardTitle}>{t.timeTitle}</Text>
              <Text style={styles.menuCardDesc}>{t.timeDesc}</Text>
            </TouchableOpacity>

            {/* Carte Occurrences */}
            <TouchableOpacity
              style={[styles.menuCard, styles.menuCardPurple]}
              activeOpacity={0.85}
              onPress={() => setCurrentScreen('counter')}
            >
              <View style={styles.menuCardHeader}>
                <Text style={styles.menuCardIcon}>🔢</Text>
                <Text style={styles.badge}>{counters.length} {t.activeCounters}</Text>
              </View>
              <Text style={styles.menuCardTitle}>{t.counterTitle}</Text>
              <Text style={styles.menuCardDesc}>{t.counterDesc}</Text>
            </TouchableOpacity>

            {/* Carte Archives */}
            <TouchableOpacity
              style={[styles.menuCard, styles.menuCardEmerald]}
              activeOpacity={0.85}
              onPress={() => setCurrentScreen('archive')}
            >
              <View style={styles.menuCardHeader}>
                <Text style={styles.menuCardIcon}>📦</Text>
                <Text style={styles.badge}>{archives.length} {t.archivedCount}</Text>
              </View>
              <Text style={styles.menuCardTitle}>{t.archiveTitle}</Text>
              <Text style={styles.menuCardDesc}>{t.archiveDesc}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* VUE 2 : COMPTEURS DE DURÉE */}
        {currentScreen === 'time' && (
          <>
            <View style={styles.headerActionRow}>
              <TouchableOpacity style={[styles.addButton, { flex: 1 }]} onPress={openNewTimerModal}>
                <Text style={styles.addButtonText}>{t.addTimer}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.archiveShortcutBtn} onPress={() => setCurrentScreen('archive')}>
                <Text style={styles.archiveShortcutText}>📦 ({archives.length})</Text>
              </TouchableOpacity>
            </View>

            {timers.map((timer) => {
              const elapsed = calculateElapsedTime(timer.startDate);
              return (
                <View key={timer.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>{timer.title}</Text>
                    <View style={styles.actionRow}>
                      <TouchableOpacity onPress={() => stopAndArchiveTimer(timer)} style={[styles.actionBtn, styles.stopBtn]}>
                        <Text style={styles.actionBtnText}>⏹️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => openEditTimerModal(timer)} style={styles.actionBtn}>
                        <Text style={styles.actionBtnText}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteTimer(timer.id)} style={styles.actionBtn}>
                        <Text style={styles.actionBtnText}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={styles.timeGrid}>
                    <View style={styles.timeBlock}><Text style={styles.timeNumber}>{elapsed.days}</Text><Text style={styles.timeUnit}>{t.days}</Text></View>
                    <View style={styles.timeBlock}><Text style={styles.timeNumber}>{elapsed.hours}</Text><Text style={styles.timeUnit}>{t.hours}</Text></View>
                    <View style={styles.timeBlock}><Text style={styles.timeNumber}>{elapsed.minutes}</Text><Text style={styles.timeUnit}>{t.minutes}</Text></View>
                    <View style={styles.timeBlock}><Text style={styles.timeNumber}>{elapsed.seconds}</Text><Text style={styles.timeUnit}>{t.seconds}</Text></View>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* VUE 3 : COMPTEURS D'OCCURRENCES */}
        {currentScreen === 'counter' && (
          <>
            <TouchableOpacity style={[styles.addButton, styles.addButtonPurple]} onPress={openNewCounterModal}>
              <Text style={styles.addButtonText}>{t.addCounter}</Text>
            </TouchableOpacity>
            {counters.map((c) => (
              <View key={c.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{c.title}</Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => copyShortcutLink(c.id)} style={styles.actionBtn}><Text style={styles.actionBtnText}>🔗</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => resetCounter(c.id)} style={styles.actionBtn}><Text style={styles.actionBtnText}>🔄</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteCounter(c.id)} style={styles.actionBtn}><Text style={styles.actionBtnText}>🗑️</Text></TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity style={styles.tapArea} activeOpacity={0.7} onPress={() => incrementCounter(c.id)}>
                  <Text style={styles.counterBigNumber}>{c.count}</Text>
                  <Text style={styles.tapHint}>+ {t.tapToAdd} {c.step > 1 ? `(+${c.step})` : ''}</Text>
                </TouchableOpacity>
                <View style={styles.counterFooterControls}>
                  <TouchableOpacity style={styles.counterMinusBtn} onPress={() => decrementCounter(c.id)}>
                    <Text style={styles.counterMinusText}>- {c.step || 1}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.counterPlusBtn, styles.btnPurpleBg]} onPress={() => incrementCounter(c.id)}>
                    <Text style={styles.counterPlusText}>+ {c.step || 1}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {/* VUE 4 : ARCHIVES / HISTORIQUE */}
        {currentScreen === 'archive' && (
          <>
            {archives.length > 0 && (
              <TouchableOpacity style={styles.clearAllBtn} onPress={clearAllArchives}>
                <Text style={styles.clearAllBtnText}>🗑️ {t.clearAllArchive}</Text>
              </TouchableOpacity>
            )}

            {archives.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateIcon}>📦</Text>
                <Text style={styles.emptyStateText}>{t.emptyArchive}</Text>
              </View>
            ) : (
              archives.map((item) => {
                const endFormatted = formatCurrentDateTime(new Date(item.endDate));
                return (
                  <View key={item.id} style={styles.archiveCard}>
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{item.title}</Text>
                        <Text style={styles.archiveDateSub}>{t.endedOn} {endFormatted}</Text>
                      </View>
                      <TouchableOpacity onPress={() => deleteArchive(item.id)} style={styles.actionBtn}>
                        <Text style={styles.actionBtnText}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.archiveResultBox}>
                      <Text style={styles.archiveResultLabel}>{t.totalDuration}</Text>
                      <Text style={styles.archiveResultValue}>
                        {item.duration.days > 0 ? `${item.duration.days}${t.days} ` : ''}
                        {item.duration.hours}{t.hours} {item.duration.minutes}{t.minutes} {item.duration.seconds}{t.seconds}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* Modale Temps */}
      <Modal visible={isTimeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>{editingTimerId ? t.editTitleTime : t.modalTitleTime}</Text>
            <TextInput style={styles.input} placeholder={t.namePlaceholder} placeholderTextColor="#888" value={timerTitle} onChangeText={setTimerTitle} />
            <TextInput style={styles.input} placeholder={t.datePlaceholder} placeholderTextColor="#888" value={timerDateInput} onChangeText={setTimerDateInput} />
            <TouchableOpacity style={styles.quickDateBtn} onPress={() => setTimerDateInput(formatCurrentDateTime())}>
              <Text style={styles.quickDateText}>⚡ {t.useNow}</Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.btn, styles.cancelBtn]} onPress={() => setIsTimeModalVisible(false)}><Text style={styles.btnText}>{t.cancel}</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.saveBtn]} onPress={handleSaveTimer}><Text style={styles.btnText}>{t.save}</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modale Occurrences */}
      <Modal visible={isCounterModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>{t.modalTitleCounter}</Text>
            <TextInput style={styles.input} placeholder={t.counterPlaceholder} placeholderTextColor="#888" value={counterTitle} onChangeText={setCounterTitle} />
            <TextInput style={styles.input} placeholder={t.initialValuePlaceholder} placeholderTextColor="#888" keyboardType="numeric" value={counterInitialVal} onChangeText={setCounterInitialVal} />
            <TextInput style={styles.input} placeholder={t.stepPlaceholder} placeholderTextColor="#888" keyboardType="numeric" value={counterStep} onChangeText={setCounterStep} />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.btn, styles.cancelBtn]} onPress={() => setIsCounterModalVisible(false)}><Text style={styles.btnText}>{t.cancel}</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.saveBtn, styles.btnPurpleBg]} onPress={handleSaveCounter}><Text style={styles.btnText}>{t.save}</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0F19' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: { width: 34, height: 34, borderRadius: 8, backgroundColor: '#3B82F6', alignItems: 'center', justifyContent: 'center' },
  logoLetter: { color: '#FFF', fontWeight: '900', fontSize: 20 },
  brandTitle: { fontSize: 22, fontWeight: '900', color: '#F8FAFC', letterSpacing: 2 },
  backBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#1E293B' },
  backBtnText: { color: '#94A3B8', fontWeight: '700', fontSize: 14 },
  langButton: { backgroundColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: '#334155' },
  langText: { color: '#F8FAFC', fontWeight: '600', fontSize: 13 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 30 },
  homeContainer: { paddingTop: 20, gap: 16 },
  heroSection: { marginBottom: 4 },
  heroSub: { color: '#94A3B8', fontSize: 15 },
  menuCard: { borderRadius: 20, padding: 20, borderWidth: 1 },
  menuCardBlue: { backgroundColor: '#0F172A', borderColor: '#1E3A8A' },
  menuCardPurple: { backgroundColor: '#18122B', borderColor: '#581C87' },
  menuCardEmerald: { backgroundColor: '#062019', borderColor: '#065F46' },
  menuCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  menuCardIcon: { fontSize: 30 },
  badge: { backgroundColor: 'rgba(255,255,255,0.08)', color: '#CBD5E1', fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  menuCardTitle: { fontSize: 20, fontWeight: '800', color: '#FFF', marginBottom: 4 },
  menuCardDesc: { color: '#94A3B8', fontSize: 13, lineHeight: 18 },
  headerActionRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginVertical: 14 },
  addButton: { backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  addButtonPurple: { backgroundColor: '#7C3AED', marginVertical: 14 },
  addButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  archiveShortcutBtn: { backgroundColor: '#1E293B', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  archiveShortcutText: { color: '#34D399', fontWeight: '700' },
  card: { backgroundColor: '#131C2E', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#1E293B' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#F8FAFC', flex: 1 },
  actionRow: { flexDirection: 'row', gap: 6 },
  actionBtn: { padding: 6 },
  stopBtn: { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderRadius: 8 },
  actionBtnText: { fontSize: 16 },
  timeGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  timeBlock: { backgroundColor: '#0B0F19', paddingVertical: 12, borderRadius: 10, flex: 1, marginHorizontal: 3, alignItems: 'center' },
  timeNumber: { color: '#60A5FA', fontSize: 22, fontWeight: '800' },
  timeUnit: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  tapArea: { backgroundColor: '#0B0F19', paddingVertical: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginVertical: 6 },
  counterBigNumber: { color: '#C084FC', fontSize: 52, fontWeight: '900' },
  tapHint: { color: '#64748B', fontSize: 12, marginTop: 4 },
  counterFooterControls: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, gap: 10 },
  counterMinusBtn: { flex: 1, backgroundColor: '#1E293B', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  counterMinusText: { color: '#F8FAFC', fontWeight: '700' },
  counterPlusBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  btnPurpleBg: { backgroundColor: '#7C3AED' },
  counterPlusText: { color: '#FFFFFF', fontWeight: '700' },
  archiveCard: { backgroundColor: '#0C1E1A', borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#065F46' },
  archiveDateSub: { color: '#6EE7B7', fontSize: 12, marginTop: 2 },
  archiveResultBox: { backgroundColor: '#062019', padding: 12, borderRadius: 10, marginTop: 8 },
  archiveResultLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  archiveResultValue: { color: '#34D399', fontSize: 20, fontWeight: '800', marginTop: 2 },
  clearAllBtn: { alignSelf: 'flex-end', marginVertical: 10, paddingVertical: 6, paddingHorizontal: 12 },
  clearAllBtnText: { color: '#EF4444', fontWeight: '600', fontSize: 13 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyStateIcon: { fontSize: 48, marginBottom: 12 },
  emptyStateText: { color: '#64748B', fontSize: 15, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', paddingHorizontal: 20 },
  modalContent: { backgroundColor: '#131C2E', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#334155' },
  modalHeader: { fontSize: 18, fontWeight: '800', color: '#F8FAFC', marginBottom: 16, textAlign: 'center' },
  input: { backgroundColor: '#0B0F19', borderWidth: 1, borderColor: '#334155', borderRadius: 10, padding: 12, color: '#F8FAFC', fontSize: 15, marginBottom: 12 },
  quickDateBtn: { alignSelf: 'flex-start', marginBottom: 16 },
  quickDateText: { color: '#60A5FA', fontSize: 13, fontWeight: '600' },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#334155' },
  saveBtn: { backgroundColor: '#2563EB' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});