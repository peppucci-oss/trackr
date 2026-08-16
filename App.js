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
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TRANSLATIONS = {
  fr: {
    tabTime: 'Durée',
    tabCounter: 'Occurrences',
    titleTime: 'Trackr - Durée',
    titleCounter: 'Trackr - Occurrences',
    addTimer: '+ Nouveau compteur de temps',
    addCounter: '+ Nouveau compteur d\'occurrences',
    modalTitleTime: 'Nouveau compteur de temps',
    modalTitleCounter: 'Nouveau compteur d\'occurrences',
    editTitleTime: 'Modifier le compteur',
    namePlaceholder: 'Nom de l\'événement (ex: Sans café)',
    counterPlaceholder: 'Nom de l\'événement (ex: Verres d\'eau)',
    datePlaceholder: 'Date et heure (AAAA-MM-JJ HH:mm)',
    initialValuePlaceholder: 'Valeur initiale (défaut: 0)',
    stepPlaceholder: 'Pas d\'incrément (défaut: 1)',
    useNow: 'Prendre l\'heure actuelle',
    save: 'Enregistrer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    reset: 'Réinitialiser',
    edit: 'Modifier',
    days: 'j',
    hours: 'h',
    minutes: 'm',
    seconds: 's',
    totalOccurrences: 'Total :',
  },
  en: {
    tabTime: 'Time',
    tabCounter: 'Counters',
    titleTime: 'Trackr - Time',
    titleCounter: 'Trackr - Counters',
    addTimer: '+ New Time Tracker',
    addCounter: '+ New Occurrence Tracker',
    modalTitleTime: 'New Time Tracker',
    modalTitleCounter: 'New Occurrence Tracker',
    editTitleTime: 'Edit Tracker',
    namePlaceholder: 'Event name (e.g. No coffee)',
    counterPlaceholder: 'Event name (e.g. Glasses of water)',
    datePlaceholder: 'Date and time (YYYY-MM-DD HH:mm)',
    initialValuePlaceholder: 'Initial count (default: 0)',
    stepPlaceholder: 'Step amount (default: 1)',
    useNow: 'Use current time',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    reset: 'Reset',
    edit: 'Edit',
    days: 'd',
    hours: 'h',
    minutes: 'm',
    seconds: 's',
    totalOccurrences: 'Total:',
  }
};

export default function App() {
  const [lang, setLang] = useState('fr');
  const [activeTab, setActiveTab] = useState('time'); // 'time' | 'counter'

  // Time Trackers State
  const [timers, setTimers] = useState([]);
  const [timeNow, setTimeNow] = useState(Date.now());
  const [isTimeModalVisible, setIsTimeModalVisible] = useState(false);
  const [editingTimerId, setEditingTimerId] = useState(null);
  const [timerTitle, setTimerTitle] = useState('');
  const [timerDateInput, setTimerDateInput] = useState('');

  // Occurrence Trackers State
  const [counters, setCounters] = useState([]);
  const [isCounterModalVisible, setIsCounterModalVisible] = useState(false);
  const [counterTitle, setCounterTitle] = useState('');
  const [counterInitialVal, setCounterInitialVal] = useState('0');
  const [counterStep, setCounterStep] = useState('1');

  const t = TRANSLATIONS[lang];

  // Chargement initial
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
      if (savedLang) setLang(savedLang);
      if (savedTimers) setTimers(JSON.parse(savedTimers));
      if (savedCounters) setCounters(JSON.parse(savedCounters));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleLanguage = async () => {
    const newLang = lang === 'fr' ? 'en' : 'fr';
    setLang(newLang);
    await AsyncStorage.setItem('@trackr_lang', newLang);
  };

  // Sauvegardes
  const saveTimersToStorage = async (data) => {
    setTimers(data);
    await AsyncStorage.setItem('@trackr_timers', JSON.stringify(data));
  };

  const saveCountersToStorage = async (data) => {
    setCounters(data);
    await AsyncStorage.setItem('@trackr_counters', JSON.stringify(data));
  };

  // Helpers Temps
  const formatCurrentDateTime = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

  const calculateElapsedTime = (startDateStr) => {
    const start = new Date(startDateStr).getTime();
    const diff = Math.max(0, timeNow - start);
    const seconds = Math.floor((diff / 1000) % 60);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    return { days, hours, minutes, seconds };
  };

  // Actions Compteurs de Temps
  const openNewTimerModal = () => {
    setEditingTimerId(null);
    setTimerTitle('');
    setTimerDateInput(formatCurrentDateTime());
    setIsTimeModalVisible(true);
  };

  const openEditTimerModal = (timer) => {
    setEditingTimerId(timer.id);
    setTimerTitle(timer.title);
    const d = new Date(timer.startDate);
    const pad = (n) => String(n).padStart(2, '0');
    setTimerDateInput(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`);
    setIsTimeModalVisible(true);
  };

  const handleSaveTimer = () => {
    if (!timerTitle.trim()) return;
    const parsedDate = new Date(timerDateInput.replace(' ', 'T'));
    if (isNaN(parsedDate.getTime())) {
      Alert.alert('Format invalide', 'Utilisez le format AAAA-MM-JJ HH:mm');
      return;
    }

    if (editingTimerId) {
      const updated = timers.map((item) =>
        item.id === editingTimerId ? { ...item, title: timerTitle, startDate: parsedDate.toISOString() } : item
      );
      saveTimersToStorage(updated);
    } else {
      const newTimer = {
        id: Date.now().toString(),
        title: timerTitle,
        startDate: parsedDate.toISOString(),
      };
      saveTimersToStorage([...timers, newTimer]);
    }
    setIsTimeModalVisible(false);
  };

  const deleteTimer = (id) => {
    const updated = timers.filter((t) => t.id !== id);
    saveTimersToStorage(updated);
  };

  // Actions Compteurs d'Occurrences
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
    const newCounter = {
      id: Date.now().toString(),
      title: counterTitle,
      count: count,
      step: step,
      history: [Date.now()],
    };
    saveCountersToStorage([...counters, newCounter]);
    setIsCounterModalVisible(false);
  };

  const incrementCounter = (id) => {
    const updated = counters.map((c) =>
      c.id === id ? { ...c, count: c.count + (c.step || 1), history: [...(c.history || []), Date.now()] } : c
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
    const updated = counters.map((c) =>
      c.id === id ? { ...c, count: 0 } : c
    );
    saveCountersToStorage(updated);
  };

  const deleteCounter = (id) => {
    const updated = counters.filter((c) => c.id !== id);
    saveCountersToStorage(updated);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Barre supérieure : Header & Sélecteur de langue */}
      <View style={styles.topBar}>
        <Text style={styles.headerTitle}>
          {activeTab === 'time' ? t.titleTime : t.titleCounter}
        </Text>
        <TouchableOpacity style={styles.langButton} onPress={toggleLanguage}>
          <Text style={styles.langText}>{lang === 'fr' ? '🇬🇧 EN' : '🇫🇷 FR'}</Text>
        </TouchableOpacity>
      </View>

      {/* Onglets de navigation principale */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'time' && styles.tabButtonActive]}
          onPress={() => setActiveTab('time')}
        >
          <Text style={[styles.tabText, activeTab === 'time' && styles.tabTextActive]}>
            ⏱️ {t.tabTime}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'counter' && styles.tabButtonActive]}
          onPress={() => setActiveTab('counter')}
        >
          <Text style={[styles.tabText, activeTab === 'counter' && styles.tabTextActive]}>
            🔢 {t.tabCounter}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* VUE 1 : Compteurs de Temps */}
        {activeTab === 'time' && (
          <>
            <TouchableOpacity style={styles.addButton} onPress={openNewTimerModal}>
              <Text style={styles.addButtonText}>{t.addTimer}</Text>
            </TouchableOpacity>

            {timers.map((timer) => {
              const elapsed = calculateElapsedTime(timer.startDate);
              return (
                <View key={timer.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>{timer.title}</Text>
                    <View style={styles.actionRow}>
                      <TouchableOpacity onPress={() => openEditTimerModal(timer)} style={styles.actionBtn}>
                        <Text style={styles.actionBtnText}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteTimer(timer.id)} style={styles.actionBtn}>
                        <Text style={styles.actionBtnText}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={styles.timeGrid}>
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeNumber}>{elapsed.days}</Text>
                      <Text style={styles.timeUnit}>{t.days}</Text>
                    </View>
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeNumber}>{elapsed.hours}</Text>
                      <Text style={styles.timeUnit}>{t.hours}</Text>
                    </View>
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeNumber}>{elapsed.minutes}</Text>
                      <Text style={styles.timeUnit}>{t.minutes}</Text>
                    </View>
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeNumber}>{elapsed.seconds}</Text>
                      <Text style={styles.timeUnit}>{t.seconds}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* VUE 2 : Compteurs d'Occurrences */}
        {activeTab === 'counter' && (
          <>
            <TouchableOpacity style={styles.addButton} onPress={openNewCounterModal}>
              <Text style={styles.addButtonText}>{t.addCounter}</Text>
            </TouchableOpacity>

            {counters.map((c) => (
              <View key={c.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{c.title}</Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => resetCounter(c.id)} style={styles.actionBtn}>
                      <Text style={styles.actionBtnText}>🔄</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteCounter(c.id)} style={styles.actionBtn}>
                      <Text style={styles.actionBtnText}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Grand affichage & bouton d'incrémentation rapide */}
                <TouchableOpacity
                  style={styles.tapArea}
                  activeOpacity={0.7}
                  onPress={() => incrementCounter(c.id)}
                >
                  <Text style={styles.counterBigNumber}>{c.count}</Text>
                  <Text style={styles.tapHint}>+ Appuyer pour ajouter {c.step > 1 ? `(${c.step})` : ''}</Text>
                </TouchableOpacity>

                {/* Boutons de contrôle rapide */}
                <View style={styles.counterFooterControls}>
                  <TouchableOpacity
                    style={styles.counterMinusBtn}
                    onPress={() => decrementCounter(c.id)}
                  >
                    <Text style={styles.counterMinusText}>- {c.step || 1}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.counterPlusBtn}
                    onPress={() => incrementCounter(c.id)}
                  >
                    <Text style={styles.counterPlusText}>+ {c.step || 1}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Modale d'ajout / modification de compteur de temps */}
      <Modal visible={isTimeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>
              {editingTimerId ? t.editTitleTime : t.modalTitleTime}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={t.namePlaceholder}
              placeholderTextColor="#888"
              value={timerTitle}
              onChangeText={setTimerTitle}
            />
            <TextInput
              style={styles.input}
              placeholder={t.datePlaceholder}
              placeholderTextColor="#888"
              value={timerDateInput}
              onChangeText={setTimerDateInput}
            />
            <TouchableOpacity
              style={styles.quickDateBtn}
              onPress={() => setTimerDateInput(formatCurrentDateTime())}
            >
              <Text style={styles.quickDateText}>⚡ {t.useNow}</Text>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.btn, styles.cancelBtn]}
                onPress={() => setIsTimeModalVisible(false)}
              >
                <Text style={styles.btnText}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.saveBtn]}
                onPress={handleSaveTimer}
              >
                <Text style={styles.btnText}>{t.save}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modale de création de compteur d'occurrences */}
      <Modal visible={isCounterModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>{t.modalTitleCounter}</Text>
            <TextInput
              style={styles.input}
              placeholder={t.counterPlaceholder}
              placeholderTextColor="#888"
              value={counterTitle}
              onChangeText={setCounterTitle}
            />
            <TextInput
              style={styles.input}
              placeholder={t.initialValuePlaceholder}
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={counterInitialVal}
              onChangeText={setCounterInitialVal}
            />
            <TextInput
              style={styles.input}
              placeholder={t.stepPlaceholder}
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={counterStep}
              onChangeText={setCounterStep}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.btn, styles.cancelBtn]}
                onPress={() => setIsCounterModalVisible(false)}
              >
                <Text style={styles.btnText}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.saveBtn]}
                onPress={handleSaveCounter}
              >
                <Text style={styles.btnText}>{t.save}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  langButton: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  langText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 13,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 10,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabButtonActive: {
    backgroundColor: '#3B82F6',
  },
  tabText: {
    color: '#94A3B8',
    fontWeight: '700',
    fontSize: 14,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  addButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 14,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    padding: 6,
  },
  actionBtnText: {
    fontSize: 16,
  },
  timeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeBlock: {
    backgroundColor: '#0F172A',
    paddingVertical: 12,
    borderRadius: 10,
    flex: 1,
    marginHorizontal: 3,
    alignItems: 'center',
  },
  timeNumber: {
    color: '#60A5FA',
    fontSize: 22,
    fontWeight: '800',
  },
  timeUnit: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  tapArea: {
    backgroundColor: '#0F172A',
    paddingVertical: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  counterBigNumber: {
    color: '#38BDF8',
    fontSize: 48,
    fontWeight: '900',
  },
  tapHint: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },
  counterFooterControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 10,
  },
  counterMinusBtn: {
    flex: 1,
    backgroundColor: '#334155',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  counterMinusText: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  counterPlusBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  counterPlusText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    padding: 12,
    color: '#F8FAFC',
    fontSize: 15,
    marginBottom: 12,
  },
  quickDateBtn: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  quickDateText: {
    color: '#60A5FA',
    fontSize: 13,
    fontWeight: '600',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: '#475569',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});