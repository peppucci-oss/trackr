import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Platform,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';

// Dictionnaire bilingue FR / EN
const translations = {
  fr: {
    appTitle: '⏱️ Trackr',
    newCounter: 'Nouveau Compteur',
    titlePlaceholder: 'Titre (ex: Arrêt du tabac, Début du projet...)',
    startDateLabel: '📅 Date de départ',
    startTimeLabel: '🕒 Heure de départ',
    nowBtn: '⚡ Maintenant',
    startCounterBtn: 'Démarrer le compteur',
    startedOn: 'Démarré le',
    days: 'JOURS',
    hours: 'HEURES',
    mins: 'MIN',
    secs: 'SEC',
    editModalTitle: 'Modifier le compteur',
    editTitlePlaceholder: 'Titre',
    dateLabel: '📅 Date',
    timeLabel: '🕒 Heure',
    cancelBtn: 'Annuler',
    saveBtn: 'Enregistrer',
  },
  en: {
    appTitle: '⏱️ Trackr',
    newCounter: 'New Counter',
    titlePlaceholder: 'Title (e.g. Quit smoking, Project kickoff...)',
    startDateLabel: '📅 Start Date',
    startTimeLabel: '🕒 Start Time',
    nowBtn: '⚡ Now',
    startCounterBtn: 'Start Counter',
    startedOn: 'Started on',
    days: 'DAYS',
    hours: 'HOURS',
    mins: 'MIN',
    secs: 'SEC',
    editModalTitle: 'Edit Counter',
    editTitlePlaceholder: 'Title',
    dateLabel: '📅 Date',
    timeLabel: '🕒 Time',
    cancelBtn: 'Cancel',
    saveBtn: 'Save',
  },
};

export default function App() {
  const [lang, setLang] = useState('fr');
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(new Date());

  // Sélecteurs mobiles (iOS/Android)
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Modification
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState(new Date());
  const [showEditDatePicker, setShowEditDatePicker] = useState(false);
  const [showEditTimePicker, setShowEditTimePicker] = useState(false);

  const [counters, setCounters] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  const t = translations[lang];

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    loadCounters();
    loadLang();
    return () => clearInterval(timer);
  }, []);

  const saveCounters = async (newCounters) => {
    try {
      setCounters(newCounters);
      await AsyncStorage.setItem('saved_counters', JSON.stringify(newCounters));
    } catch (e) {
      console.error(e);
    }
  };

  const loadCounters = async () => {
    try {
      const data = await AsyncStorage.getItem('saved_counters');
      if (data) setCounters(JSON.parse(data));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleLanguage = async () => {
    const nextLang = lang === 'fr' ? 'en' : 'fr';
    setLang(nextLang);
    try {
      await AsyncStorage.setItem('app_lang', nextLang);
    } catch (e) {
      console.error(e);
    }
  };

  const loadLang = async () => {
    try {
      const savedLang = await AsyncStorage.getItem('app_lang');
      if (savedLang) setLang(savedLang);
    } catch (e) {
      console.error(e);
    }
  };

  const formatDateForWeb = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTimeForWeb = (d) => {
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const handleWebDateChange = (dateStr, isEditing = false) => {
    if (!dateStr) return;
    const [y, m, d] = dateStr.split('-').map(Number);
    const target = isEditing ? new Date(editDate) : new Date(startDate);
    target.setFullYear(y, m - 1, d);
    isEditing ? setEditDate(new Date(target)) : setStartDate(new Date(target));
  };

  const handleWebTimeChange = (timeStr, isEditing = false) => {
    if (!timeStr) return;
    const [h, min] = timeStr.split(':').map(Number);
    const target = isEditing ? new Date(editDate) : new Date(startDate);
    target.setHours(h, min, 0, 0);
    isEditing ? setEditDate(new Date(target)) : setStartDate(new Date(target));
  };

  const setNow = (isEditing = false) => {
    const rightNow = new Date();
    if (isEditing) {
      setEditDate(rightNow);
    } else {
      setStartDate(rightNow);
    }
  };

  const addCounter = () => {
    if (!title.trim()) return;
    const newEntry = {
      id: Date.now().toString(),
      title: title.trim(),
      date: startDate.toISOString(),
    };
    saveCounters([newEntry, ...counters]);
    setTitle('');
    setStartDate(new Date());
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDate(new Date(item.date));
  };

  const saveEdit = () => {
    if (!editTitle.trim()) return;
    const updated = counters.map((c) =>
      c.id === editingId ? { ...c, title: editTitle.trim(), date: editDate.toISOString() } : c
    );
    saveCounters(updated);
    setEditingId(null);
  };

  const deleteCounter = (id) => {
    saveCounters(counters.filter((c) => c.id !== id));
  };

  const getTimeElapsed = (dateString) => {
    const diff = Math.max(0, currentTime - new Date(dateString));
    const seconds = Math.floor((diff / 1000) % 60);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    return { days, hours, minutes, seconds };
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* En-tête avec bouton de langue */}
        <View style={styles.topHeaderRow}>
          <Text style={styles.appTitle}>{t.appTitle}</Text>
          <TouchableOpacity style={styles.langButton} onPress={toggleLanguage}>
            <Text style={styles.langButtonText}>{lang === 'fr' ? '🇬🇧 EN' : '🇫🇷 FR'}</Text>
          </TouchableOpacity>
        </View>

        {/* Formulaire d'ajout */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardHeader}>{t.newCounter}</Text>
            <TouchableOpacity style={styles.nowSmallBtn} onPress={() => setNow(false)}>
              <Text style={styles.nowSmallBtnText}>{t.nowBtn}</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder={t.titlePlaceholder}
            placeholderTextColor="#888"
            value={title}
            onChangeText={setTitle}
          />

          <View style={styles.row}>
            {Platform.OS === 'web' ? (
              <>
                <View style={styles.webPickerWrapper}>
                  <Text style={styles.pickerLabel}>{t.startDateLabel}</Text>
                  <input
                    type="date"
                    value={formatDateForWeb(startDate)}
                    onChange={(e) => handleWebDateChange(e.target.value)}
                    style={webInputStyle}
                  />
                </View>
                <View style={styles.webPickerWrapper}>
                  <Text style={styles.pickerLabel}>{t.startTimeLabel}</Text>
                  <input
                    type="time"
                    value={formatTimeForWeb(startDate)}
                    onChange={(e) => handleWebTimeChange(e.target.value)}
                    style={webInputStyle}
                  />
                </View>
              </>
            ) : (
              <>
                <TouchableOpacity style={styles.buttonSecondary} onPress={() => setShowDatePicker(true)}>
                  <Text style={styles.buttonSecondaryText}>📅 {startDate.toLocaleDateString()}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.buttonSecondary} onPress={() => setShowTimePicker(true)}>
                  <Text style={styles.buttonSecondaryText}>
                    🕒 {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Pickers natifs iOS / Android */}
          {showDatePicker && (
            <DateTimePicker
              value={startDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  const updated = new Date(startDate);
                  updated.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
                  setStartDate(updated);
                }
              }}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={startDate}
              mode="time"
              is24Hour={true}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowTimePicker(false);
                if (selectedDate) {
                  const updated = new Date(startDate);
                  updated.setHours(selectedDate.getHours(), selectedDate.getMinutes());
                  setStartDate(updated);
                }
              }}
            />
          )}

          <TouchableOpacity style={styles.buttonPrimary} onPress={addCounter}>
            <Text style={styles.buttonPrimaryText}>{t.startCounterBtn}</Text>
          </TouchableOpacity>
        </View>

        {/* Liste des compteurs */}
        {counters.map((item) => {
          const { days, hours, minutes, seconds } = getTimeElapsed(item.date);
          return (
            <View key={item.id} style={styles.counterCard}>
              <View style={styles.counterHeader}>
                <Text style={styles.counterTitle}>{item.title}</Text>
                <View style={styles.actionsRow}>
                  <TouchableOpacity onPress={() => openEditModal(item)} style={styles.actionBtn}>
                    <Text style={styles.editBtn}>✏️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteCounter(item.id)} style={styles.actionBtn}>
                    <Text style={styles.deleteBtn}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.sinceDate}>
                {t.startedOn} {new Date(item.date).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })}
              </Text>

              <View style={styles.grid}>
                <View style={styles.unitBox}>
                  <Text style={styles.unitValue}>{days}</Text>
                  <Text style={styles.unitLabel}>{t.days}</Text>
                </View>
                <View style={styles.unitBox}>
                  <Text style={styles.unitValue}>{hours}</Text>
                  <Text style={styles.unitLabel}>{t.hours}</Text>
                </View>
                <View style={styles.unitBox}>
                  <Text style={styles.unitValue}>{minutes}</Text>
                  <Text style={styles.unitLabel}>{t.mins}</Text>
                </View>
                <View style={styles.unitBox}>
                  <Text style={styles.unitValue}>{seconds}</Text>
                  <Text style={styles.unitLabel}>{t.secs}</Text>
                </View>
              </View>
            </View>
          );
        })}

        {/* Fenêtre Modale de modification */}
        <Modal visible={editingId !== null} transparent={true} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.modalTitle}>{t.editModalTitle}</Text>
                <TouchableOpacity style={styles.nowSmallBtn} onPress={() => setNow(true)}>
                  <Text style={styles.nowSmallBtnText}>{t.nowBtn}</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder={t.editTitlePlaceholder}
                placeholderTextColor="#888"
                value={editTitle}
                onChangeText={setEditTitle}
              />

              <View style={styles.row}>
                {Platform.OS === 'web' ? (
                  <>
                    <View style={styles.webPickerWrapper}>
                      <Text style={styles.pickerLabel}>{t.dateLabel}</Text>
                      <input
                        type="date"
                        value={formatDateForWeb(editDate)}
                        onChange={(e) => handleWebDateChange(e.target.value, true)}
                        style={webInputStyle}
                      />
                    </View>
                    <View style={styles.webPickerWrapper}>
                      <Text style={styles.pickerLabel}>{t.timeLabel}</Text>
                      <input
                        type="time"
                        value={formatTimeForWeb(editDate)}
                        onChange={(e) => handleWebTimeChange(e.target.value, true)}
                        style={webInputStyle}
                      />
                    </View>
                  </>
                ) : (
                  <>
                    <TouchableOpacity style={styles.buttonSecondary} onPress={() => setShowEditDatePicker(true)}>
                      <Text style={styles.buttonSecondaryText}>📅 {editDate.toLocaleDateString()}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.buttonSecondary} onPress={() => setShowEditTimePicker(true)}>
                      <Text style={styles.buttonSecondaryText}>
                        🕒 {editDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>

              {showEditDatePicker && (
                <DateTimePicker
                  value={editDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowEditDatePicker(false);
                    if (selectedDate) {
                      const updated = new Date(editDate);
                      updated.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
                      setEditDate(updated);
                    }
                  }}
                />
              )}

              {showEditTimePicker && (
                <DateTimePicker
                  value={editDate}
                  mode="time"
                  is24Hour={true}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    setShowEditTimePicker(false);
                    if (selectedDate) {
                      const updated = new Date(editDate);
                      updated.setHours(selectedDate.getHours(), selectedDate.getMinutes());
                      setEditDate(updated);
                    }
                  }}
                />
              )}

              <View style={styles.modalButtonsRow}>
                <TouchableOpacity style={styles.btnCancel} onPress={() => setEditingId(null)}>
                  <Text style={styles.buttonSecondaryText}>{t.cancelBtn}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnConfirm} onPress={saveEdit}>
                  <Text style={styles.buttonPrimaryText}>{t.saveBtn}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const webInputStyle = {
  backgroundColor: '#3A506B',
  color: '#FFFFFF',
  border: 'none',
  borderRadius: 8,
  padding: '10px',
  fontSize: '14px',
  fontWeight: '600',
  width: '100%',
  boxSizing: 'border-box',
  cursor: 'pointer',
  outline: 'none',
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B132B' },
  scrollContent: { padding: 20, paddingTop: 30, maxWidth: 650, alignSelf: 'center', width: '100%' },
  topHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  appTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  langButton: { backgroundColor: '#1C2541', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#3A506B' },
  langButtonText: { color: '#48CAE4', fontWeight: 'bold', fontSize: 13 },
  card: { backgroundColor: '#1C2541', borderRadius: 16, padding: 18, marginBottom: 25 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardHeader: { fontSize: 16, fontWeight: 'bold', color: '#48CAE4' },
  nowSmallBtn: { backgroundColor: '#0077B6', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  nowSmallBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  input: { backgroundColor: '#0B132B', color: '#FFF', padding: 14, borderRadius: 10, marginBottom: 14, fontSize: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14, gap: 10 },
  webPickerWrapper: { flex: 1 },
  pickerLabel: { color: '#8D99AE', fontSize: 11, fontWeight: '600', marginBottom: 5 },
  buttonSecondary: { flex: 1, backgroundColor: '#3A506B', padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonSecondaryText: { color: '#FFF', fontWeight: '600' },
  buttonPrimary: { backgroundColor: '#00B4D8', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 5 },
  buttonPrimaryText: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },
  counterCard: { backgroundColor: '#1C2541', borderRadius: 16, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: '#3A506B' },
  counterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counterTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actionBtn: { padding: 4 },
  editBtn: { fontSize: 16 },
  deleteBtn: { color: '#FF5C5C', fontSize: 18, fontWeight: 'bold' },
  sinceDate: { color: '#8D99AE', fontSize: 12, marginBottom: 12, marginTop: 2 },
  grid: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  unitBox: { flex: 1, backgroundColor: '#0B132B', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  unitValue: { fontSize: 20, fontWeight: 'bold', color: '#48CAE4' },
  unitLabel: { fontSize: 9, color: '#8D99AE', fontWeight: '700', marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { backgroundColor: '#1C2541', borderRadius: 16, padding: 20, width: '100%', maxWidth: 450 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#48CAE4' },
  modalButtonsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 15 },
  btnCancel: { flex: 1, backgroundColor: '#3A506B', padding: 12, borderRadius: 10, alignItems: 'center' },
  btnConfirm: { flex: 1, backgroundColor: '#00B4D8', padding: 12, borderRadius: 10, alignItems: 'center' },
});