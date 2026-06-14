import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Alert, Animated, Easing } from 'react-native';
import { Text, Card, Button, Divider, ActivityIndicator } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import { apiService } from '../services/api';
import RecordingWaveform from '../components/RecordingWaveform';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const audioRecorderPlayer = new AudioRecorderPlayer();

interface RecordingState {
  isRecording: boolean;
  isPlaying: boolean;
  recordTime: string;
  position: string;
  duration: string;
}

interface TranscriptionResult {
  transcription: string;
  aiSummary: string;
}

export default function WitnessScreen({ route, navigation }: any) {
  const { crashEventId } = route.params;
  const [recordingState, setRecordingState] = useState<RecordingState>({
    isRecording: false,
    isPlaying: false,
    recordTime: '00:00',
    position: '00:00',
    duration: '00:00',
  });
  const [amplitude, setAmplitude] = useState(0.5);
  const [uploadedAudioUri, setUploadedAudioUri] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<TranscriptionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (recordingState.isRecording) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.2, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [recordingState.isRecording, pulseAnim]);

  const startRecording = async () => {
    try {
      const result = await audioRecorderPlayer.startRecorder();
      setUploadedAudioUri(result);
      audioRecorderPlayer.addRecordBackListener((e) => {
        setRecordingState((prev) => ({
          ...prev,
          recordTime: audioRecorderPlayer.mmssss(Math.floor(e.currentPosition)),
        }));
        setAmplitude(0.3 + Math.random() * 0.7);
      });
      setRecordingState((prev) => ({ ...prev, isRecording: true }));
    } catch (error) {
      Alert.alert('Error', 'Failed to start recording. Please check microphone permissions.');
    }
  };

  const stopRecording = async () => {
    try {
      const uri = await audioRecorderPlayer.stopRecorder();
      audioRecorderPlayer.removeRecordBackListener();
      setRecordingState((prev) => ({ ...prev, isRecording: false }));
      setAmplitude(0.3);
      setUploadedAudioUri(uri);
    } catch (error) {
      Alert.alert('Error', 'Failed to stop recording.');
    }
  };

  const playAudio = async () => {
    if (!uploadedAudioUri) return;
    try {
      await audioRecorderPlayer.startPlayer(uploadedAudioUri);
      audioRecorderPlayer.addPlayBackListener((e) => {
        setRecordingState((prev) => ({
          ...prev,
          position: audioRecorderPlayer.mmssss(Math.floor(e.currentPosition)),
          duration: audioRecorderPlayer.mmssss(Math.floor(e.duration)),
          isPlaying: e.currentPosition < e.duration,
        }));
      });
      setRecordingState((prev) => ({ ...prev, isPlaying: true }));
    } catch (error) {
      Alert.alert('Error', 'Failed to play audio.');
    }
  };

  const stopPlayback = async () => {
    try {
      await audioRecorderPlayer.stopPlayer();
      audioRecorderPlayer.removePlayBackListener();
      setRecordingState((prev) => ({ ...prev, isPlaying: false }));
    } catch (error) {
      Alert.alert('Error', 'Failed to stop playback.');
    }
  };

  const uploadRecording = async () => {
    if (!uploadedAudioUri) return;
    setIsProcessing(true);
    try {
      const response = await apiService.uploadAudioRecording(crashEventId, uploadedAudioUri);
      if (response.success) {
        setTranscription({
          transcription: response.data.transcription,
          aiSummary: response.data.aiSummary,
        });
        Alert.alert('Success', 'Recording uploaded and transcribed successfully.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload recording.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Button mode="text" onPress={() => navigation.goBack()} icon="arrow-left" labelStyle={styles.backLabel} textColor={colors.textSecondary}>Back</Button>
        <Text style={styles.title}>Witness Statement</Text>
        <Text style={styles.subtitle}>Record your account of what happened</Text>
      </View>

      <Card style={[styles.recordingCard, recordingState.isRecording && styles.activeRecordingCard, shadows.elevated]} mode="contained">
        <Card.Content style={styles.recordingContent}>
          <Animated.View style={[styles.recordButtonOuter, { transform: [{ scale: pulseAnim }] }]}>
            <Button
              mode="contained"
              onPress={recordingState.isRecording ? stopRecording : startRecording}
              buttonColor={recordingState.isRecording ? colors.emergency : colors.primary}
              style={[styles.recordButton, recordingState.isRecording && styles.activeRecordButton]}
              contentStyle={styles.recordButtonContent}
              labelStyle={styles.recordButtonLabel}
              icon={recordingState.isRecording ? 'stop' : 'mic'}
            >
              {recordingState.isRecording ? 'Stop Recording' : 'Start Recording'}
            </Button>
          </Animated.View>

          <Text style={styles.recordTime}>{recordingState.recordTime}</Text>

          <RecordingWaveform isRecording={recordingState.isRecording} amplitude={amplitude} height={80} />
        </Card.Content>
      </Card>

      {uploadedAudioUri && !recordingState.isRecording && (
        <Card style={[styles.playbackCard, shadows.card]} mode="contained">
          <Card.Content>
            <Text style={styles.cardTitle}>Playback</Text>
            <View style={styles.playbackControls}>
              <Button
                mode="contained-tonal"
                onPress={recordingState.isPlaying ? stopPlayback : playAudio}
                icon={recordingState.isPlaying ? 'pause' : 'play'}
                buttonColor={colors.surfaceLight}
                style={styles.playbackButton}
              >
                {recordingState.isPlaying ? 'Pause' : 'Play'}
              </Button>
              <View style={styles.playbackProgress}>
                <Text style={styles.playbackTime}>{recordingState.position}</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${(parseFloat(recordingState.position.replace(':', '.')) / Math.max(parseFloat(recordingState.duration.replace(':', '.')), 1)) * 100 || 0}%` }]} />
                </View>
                <Text style={styles.playbackTime}>{recordingState.duration}</Text>
              </View>
            </View>

            {!transcription && (
              <Button
                mode="contained"
                onPress={uploadRecording}
                loading={isProcessing}
                disabled={isProcessing}
                buttonColor={colors.primary}
                icon="cloud-upload"
                style={styles.uploadButton}
              >
                Upload & Transcribe
              </Button>
            )}
          </Card.Content>
        </Card>
      )}

      {isProcessing && (
        <Card style={[styles.processingCard, shadows.card]} mode="contained">
          <Card.Content style={styles.processingContent}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.processingText}>Processing with AI...</Text>
            <Text style={styles.processingSubtext}>Transcribing audio and generating summary</Text>
          </Card.Content>
        </Card>
      )}

      {transcription && (
        <>
          <Card style={[styles.transcriptionCard, shadows.card]} mode="contained">
            <Card.Content>
              <View style={styles.cardHeader}>
                <Icon name="document-text" size={20} color={colors.primary} />
                <Text style={styles.cardTitle}>Transcription</Text>
              </View>
              <Divider style={styles.divider} />
              <Text style={styles.transcriptionText}>{transcription.transcription}</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.aiCard, shadows.card]} mode="contained">
            <Card.Content>
              <View style={styles.cardHeader}>
                <Icon name="sparkles" size={20} color={colors.primary} />
                <Text style={styles.cardTitle}>AI Analysis</Text>
              </View>
              <Divider style={styles.divider} />
              <Text style={styles.aiSummary}>{transcription.aiSummary}</Text>
            </Card.Content>
          </Card>
        </>
      )}

      <View style={styles.tipsContainer}>
        <Text style={styles.tipsTitle}>Recording Tips</Text>
        <View style={styles.tipItem}>
          <Icon name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.tipText}>Speak clearly and describe what you saw</Text>
        </View>
        <View style={styles.tipItem}>
          <Icon name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.tipText}>Include details about the other vehicle(s)</Text>
        </View>
        <View style={styles.tipItem}>
          <Icon name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.tipText}>Mention weather and road conditions</Text>
        </View>
        <View style={styles.tipItem}>
          <Icon name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.tipText}>Note any injuries or damage observed</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.md },
  header: { marginTop: spacing.xxxl },
  backLabel: { fontSize: 14, alignSelf: 'flex-start' },
  title: { ...typography.h1, marginTop: spacing.sm },
  subtitle: { ...typography.body, marginTop: spacing.xs },
  recordingCard: { backgroundColor: colors.surface },
  activeRecordingCard: { backgroundColor: colors.emergency + '10', borderColor: colors.emergency, borderWidth: 2 },
  recordingContent: { alignItems: 'center', paddingVertical: spacing.lg },
  recordButtonOuter: { marginBottom: spacing.md },
  recordButton: { borderRadius: borderRadius.round, paddingHorizontal: spacing.xl },
  activeRecordButton: { backgroundColor: colors.emergency },
  recordButtonContent: { height: 56 },
  recordButtonLabel: { ...typography.button, fontSize: 16 },
  recordTime: { ...typography.h2, marginBottom: spacing.md, fontVariant: ['tabular-nums'] },
  playbackCard: { backgroundColor: colors.surface },
  cardTitle: { ...typography.h3 },
  playbackControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  playbackButton: { borderRadius: borderRadius.round },
  playbackProgress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  playbackTime: { ...typography.caption, fontVariant: ['tabular-nums'], minWidth: 40 },
  progressBar: { flex: 1, height: 4, backgroundColor: colors.surfaceLight, borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 2 },
  uploadButton: { marginTop: spacing.lg, borderRadius: borderRadius.md },
  processingCard: { backgroundColor: colors.surface },
  processingContent: { alignItems: 'center', paddingVertical: spacing.xl },
  processingText: { ...typography.body, marginTop: spacing.md, color: colors.primary },
  processingSubtext: { ...typography.caption, marginTop: spacing.xs },
  transcriptionCard: { backgroundColor: colors.surface },
  aiCard: { backgroundColor: colors.surface },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  divider: { marginVertical: spacing.md },
  transcriptionText: { ...typography.body, lineHeight: 22, color: colors.textSecondary },
  aiSummary: { ...typography.body, lineHeight: 22, color: colors.textSecondary },
  tipsContainer: { padding: spacing.lg, backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border },
  tipsTitle: { ...typography.h3, marginBottom: spacing.md },
  tipItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  tipText: { ...typography.body, flex: 1, fontSize: 13 },
});
