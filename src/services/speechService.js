import { API_URL } from '../config';

const PREFERRED_VOICE = 'Microsoft Arjun Online (Natural) - English (India)';
const VOICE_KEYWORDS = ['arjun', 'dragonhdlatestneural', 'en-in-arjun'];
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

class VoiceAssistant {
  constructor() {
    this.enabled = true;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.selectedVoice = null;

    this.rate = 1.05;
    this.pitch = 1.0;
    this.volume = 1.0;

    this.speaking = false;
    this.activeUtterance = null;
    this.currentText = '';
    this.speechId = 0;

    this.speakTimer = null;
    this.startFallbackTimer = null;
    this.keepAliveTimer = null;
    this.safetyTimer = null;

    this.audio = typeof Audio !== 'undefined' ? new Audio() : null;

    if (this.synth) {
      this.initVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.initVoices();
      }
    }
  }

  initVoices() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    if (!voices || voices.length === 0) return;
    this.selectedVoice = this.findBestVoice(voices);
  }

  findBestVoice(voices) {
    const exact = voices.find(v => v.name === PREFERRED_VOICE);
    if (exact) return exact;

    const arjun = voices.find(v => {
      const name = (v.name || '').toLowerCase();
      const uri = (v.voiceURI || '').toLowerCase();
      return VOICE_KEYWORDS.some(k => name.includes(k) || uri.includes(k));
    });
    if (arjun) return arjun;

    const localIndian = voices.find(
      v => v.localService && (v.lang || '').toLowerCase().startsWith('en-in')
    );
    if (localIndian) return localIndian;

    const indian = voices.find(v => (v.lang || '').toLowerCase().startsWith('en-in'));
    if (indian) return indian;

    const localEnglish = voices.find(
      v => v.localService && (v.lang || '').toLowerCase().startsWith('en')
    );
    if (localEnglish) return localEnglish;

    return voices.find(v => (v.lang || '').toLowerCase().startsWith('en')) || voices[0];
  }

  // Start Attendance button click par audio + speech unlock karta hai
  unlock() {
    if (this.audio) {
      try {
        this.audio.src = SILENT_WAV;
        this.audio.volume = 0;
        const p = this.audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.audio.pause();
            this.audio.currentTime = 0;
            this.audio.volume = this.volume;
          }).catch(() => {
            this.audio.volume = this.volume;
          });
        }
      } catch {
        this.audio.volume = this.volume;
      }
    }

    if (this.synth) {
      try {
        this.initVoices();
        if (this.synth.paused) this.synth.resume();
        const warmup = new SpeechSynthesisUtterance('');
        warmup.volume = 0;
        this.synth.speak(warmup);
      } catch {
        // ignore
      }
    }
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (!this.enabled) this.cancel();
  }

  isEnabled() {
    return this.enabled;
  }

  isSpeaking() {
    return this.speaking;
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  cancel() {
    this.speechId++;
    this.speaking = false;
    this.activeUtterance = null;
    this.currentText = '';

    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    if (this.startFallbackTimer) {
      clearTimeout(this.startFallbackTimer);
      this.startFallbackTimer = null;
    }
    this.stopKeepAlive();
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }

    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // ignore
      }
    }

    if (this.synth && (this.synth.speaking || this.synth.pending)) {
      try {
        this.synth.cancel();
      } catch (error) {
        console.warn(error);
      }
    }

    if (typeof window !== 'undefined' && window._voiceAssistantUtterances) {
      window._voiceAssistantUtterances.clear();
    }
  }

  cleanText(text) {
    if (!text) return '';
    return text
      .replace(/\s+/g, ' ')
      .replace(/,\s*/g, ', ')
      .replace(/\.\s*/g, '. ')
      .replace(/:\s*/g, ': ')
      .trim();
  }

  speak(text, { force = false } = {}) {
    if (!this.enabled || !text) return;

    const clean = this.cleanText(text);
    if (!clean) return;

    if (this.isSpeaking() && this.currentText === clean && !force) return;
    if (this.isSpeaking() && !force) return;

    const wasBusy = Boolean(
      this.speaking || (this.synth && (this.synth.speaking || this.synth.pending))
    );

    this.cancel();
    const currentSpeechId = this.speechId;

    this.speaking = true;
    this.currentText = clean;

    const voices = this.synth ? this.synth.getVoices() : [];
    const canUseWebSpeech = Boolean(this.synth && voices && voices.length > 0);

    if (!canUseWebSpeech) {
      // Phone APK (Android WebView) seedha backend MP3 chalayega
      this.playBackendAudio(clean, currentSpeechId);
      return;
    }

    if (!this.selectedVoice) this.initVoices();

    const startSpeech = () => {
      if (currentSpeechId !== this.speechId) return;

      const utterance = new SpeechSynthesisUtterance(clean);
      if (this.selectedVoice) {
        utterance.voice = this.selectedVoice;
        utterance.lang = this.selectedVoice.lang || 'en-IN';
      } else {
        utterance.lang = 'en-IN';
      }
      utterance.rate = this.rate;
      utterance.pitch = this.pitch;
      utterance.volume = this.volume;

      this.activeUtterance = utterance;

      if (typeof window !== 'undefined') {
        window._voiceAssistantUtterances = window._voiceAssistantUtterances || new Set();
        window._voiceAssistantUtterances.add(utterance);
      }

      let started = false;

      const cleanup = () => {
        if (currentSpeechId !== this.speechId) return;
        this.speaking = false;
        this.activeUtterance = null;
        this.currentText = '';
        this.stopKeepAlive();
        if (this.startFallbackTimer) {
          clearTimeout(this.startFallbackTimer);
          this.startFallbackTimer = null;
        }
        if (this.safetyTimer) {
          clearTimeout(this.safetyTimer);
          this.safetyTimer = null;
        }
        if (typeof window !== 'undefined' && window._voiceAssistantUtterances) {
          window._voiceAssistantUtterances.delete(utterance);
        }
      };

      const fallbackToAudio = () => {
        if (currentSpeechId !== this.speechId) return;
        if (this.startFallbackTimer) {
          clearTimeout(this.startFallbackTimer);
          this.startFallbackTimer = null;
        }
        this.stopKeepAlive();
        if (this.synth && (this.synth.speaking || this.synth.pending)) {
          try { this.synth.cancel(); } catch {}
        }
        this.playBackendAudio(clean, currentSpeechId);
      };

      utterance.onstart = () => {
        started = true;
        if (this.startFallbackTimer) {
          clearTimeout(this.startFallbackTimer);
          this.startFallbackTimer = null;
        }
      };

      utterance.onend = () => cleanup();

      utterance.onerror = (event) => {
        console.warn('[VoiceAssistant] Speech error:', event.error);
        if (!started && event.error !== 'canceled') {
          fallbackToAudio();
        } else {
          cleanup();
        }
      };

      this.startFallbackTimer = setTimeout(() => {
        if (!started && currentSpeechId === this.speechId) {
          fallbackToAudio();
        }
      }, 900);

      this.startKeepAlive();
      const words = clean.split(/\s+/).length;
      const estimatedTime = Math.max(7000, (words / 2) * 1000 + 5000);
      this.safetyTimer = setTimeout(() => {
        if (this.activeUtterance === utterance) cleanup();
      }, estimatedTime);

      try {
        if (this.synth.paused) this.synth.resume();
        this.synth.speak(utterance);
      } catch {
        fallbackToAudio();
      }
    };

    if (wasBusy) {
      this.speakTimer = setTimeout(startSpeech, 60);
    } else {
      startSpeech();
    }
  }

  playBackendAudio(clean, currentSpeechId) {
    if (!this.audio || currentSpeechId !== this.speechId) {
      this.speaking = false;
      return;
    }

    const cleanupAudio = () => {
      if (currentSpeechId !== this.speechId) return;
      this.speaking = false;
      this.currentText = '';
      if (this.safetyTimer) {
        clearTimeout(this.safetyTimer);
        this.safetyTimer = null;
      }
    };

    const baseUrl = String(API_URL || '').replace(/\/+$/, '');
    const url = `${baseUrl}/api/tts?text=${encodeURIComponent(clean)}`;
    this.audio.src = url;
    this.audio.volume = this.volume;
    this.audio.onended = cleanupAudio;
    this.audio.onerror = cleanupAudio;

    this.safetyTimer = setTimeout(cleanupAudio, 10000);

    this.audio.play().catch((err) => {
      console.warn('[VoiceAssistant] Audio fallback failed:', err);
      cleanupAudio();
    });
  }

  startKeepAlive() {
    this.stopKeepAlive();
    this.keepAliveTimer = setInterval(() => {
      if (!this.speaking || !this.synth) {
        this.stopKeepAlive();
        return;
      }
      if (this.synth.paused) this.synth.resume();
    }, 1000);
  }

  stopKeepAlive() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  announceFaceDetected(studentName) {
    if (studentName) {
      this.speak(`Face detected successfully. ${studentName}, your attendance has been marked.`, { force: true });
    } else {
      this.speak('Face detected successfully. Attendance has been marked.', { force: true });
    }
  }

  announceAlreadyMarked(studentName) {
    if (studentName) {
      this.speak(`Hello ${studentName}. Your attendance is already marked.`, { force: true });
    } else {
      this.speak('Your attendance is already marked.', { force: true });
    }
  }

  announceUnknownFace() {
    this.speak('Face detected, but I could not recognize you. Please register first.');
  }

  announceMultipleFaces() {
    this.speak('Multiple faces detected. Please look into the camera one by one.');
  }

  announceWelcome() {
    this.speak('Welcome to SmartFace Attend. Please look into the camera.');
  }

  announceScanning() {
    this.speak('Scanning your face. Please hold still.');
  }

  announceProcessing() {
    this.speak('Face detected. Processing your attendance.');
  }

  announceGoodbye() {
    this.speak('Attendance session completed. Have a nice day.');
  }
}

export const voiceAssistant = new VoiceAssistant();
export default voiceAssistant;
