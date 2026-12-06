
const PREFERRED_VOICE = 'Microsoft Arjun Online (Natural) - English (India)';

const VOICE_KEYWORDS = [
  'arjun',
  'dragonhdlatestneural',
  'en-in-arjun'
];

class VoiceAssistant {

  constructor() {

    this.enabled = true;

    this.synth =
      typeof window !== 'undefined'
        ? window.speechSynthesis
        : null;

    this.selectedVoice = null;

    // ==============================
    // PREMIUM VOICE SETTINGS
    // ==============================

    // Slightly faster than normal
    this.rate = 1.08;

    // Slightly deep male tone
    this.pitch = 0.88;

    // Full volume
    this.volume = 1.0;

    // ==============================
    // SPEECH STATE
    // ==============================

    this.speaking = false;
    this.activeUtterance = null;
    this.currentText = '';

    this.keepAliveTimer = null;
    this.safetyTimer = null;

    // Used to stop old speech completely
    this.speechId = 0;

    if (this.synth) {

      this.initVoices();

      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => {
          this.initVoices();
        };
      }
    }
  }


  // =========================================================
  // FIND BEST VOICE
  // =========================================================

  initVoices() {

    if (!this.synth) return;

    const voices = this.synth.getVoices();

    if (!voices || voices.length === 0) return;

    this.selectedVoice = this.findBestVoice(voices);

    if (this.selectedVoice) {

      console.info(
        `[VoiceAssistant] Selected voice: ${this.selectedVoice.name}`
      );

      console.info(
        `[VoiceAssistant] Language: ${this.selectedVoice.lang}`
      );
    }
  }


  findBestVoice(voices) {

    // -----------------------------------------
    // 1. Exact Microsoft Arjun
    // -----------------------------------------

    const exact = voices.find(
      voice => voice.name === PREFERRED_VOICE
    );

    if (exact) return exact;


    // -----------------------------------------
    // 2. Arjun keyword match
    // -----------------------------------------

    const arjun = voices.find(voice => {

      const name =
        (voice.name || '').toLowerCase();

      const uri =
        (voice.voiceURI || '').toLowerCase();

      return VOICE_KEYWORDS.some(
        keyword =>
          name.includes(keyword) ||
          uri.includes(keyword)
      );
    });

    if (arjun) return arjun;


    // -----------------------------------------
    // 3. Indian English male voices
    // -----------------------------------------

    const indianMale = voices.find(voice => {

      const lang =
        (voice.lang || '').toLowerCase();

      const name =
        (voice.name || '').toLowerCase();

      const indian =
        lang.startsWith('en-in') ||
        name.includes('india');

      const male =
        name.includes('male') ||
        name.includes('ravi') ||
        name.includes('prabhat') ||
        name.includes('deepak') ||
        name.includes('amit') ||
        name.includes('raj');

      return indian && male;
    });

    if (indianMale) return indianMale;


    // -----------------------------------------
    // 4. Any Indian English voice
    // -----------------------------------------

    const indian = voices.find(voice => {

      const lang =
        (voice.lang || '').toLowerCase();

      return lang.startsWith('en-in');
    });

    if (indian) return indian;


    // -----------------------------------------
    // 5. Microsoft English male
    // -----------------------------------------

    const englishMale = voices.find(voice => {

      const lang =
        (voice.lang || '').toLowerCase();

      const name =
        (voice.name || '').toLowerCase();

      return (
        lang.startsWith('en') &&
        (
          name.includes('david') ||
          name.includes('mark') ||
          name.includes('george') ||
          name.includes('male')
        )
      );
    });

    if (englishMale) return englishMale;


    // -----------------------------------------
    // 6. Any English voice
    // -----------------------------------------

    const english = voices.find(voice => {

      const lang =
        (voice.lang || '').toLowerCase();

      return lang.startsWith('en');
    });

    if (english) return english;


    // -----------------------------------------
    // 7. Last fallback
    // -----------------------------------------

    return voices[0];
  }


  // =========================================================
  // ENABLE / DISABLE
  // =========================================================

  setEnabled(value) {

    this.enabled = Boolean(value);

    if (!this.enabled) {
      this.cancel();
    }
  }


  isEnabled() {
    return this.enabled;
  }


  // =========================================================
  // CHECK SPEAKING
  // =========================================================

  isSpeaking() {

    if (!this.synth) return false;

    return this.speaking;
  }


  // =========================================================
  // CANCEL SPEECH
  // =========================================================

  cancel() {

    this.speechId++;

    this.speaking = false;
    this.activeUtterance = null;
    this.currentText = '';

    this.stopKeepAlive();

    if (this.safetyTimer) {

      clearTimeout(this.safetyTimer);

      this.safetyTimer = null;
    }

    if (this.synth) {

      try {
        this.synth.cancel();
      } catch (error) {
        console.warn(error);
      }
    }

    if (
      typeof window !== 'undefined' &&
      window._voiceAssistantUtterances
    ) {

      window._voiceAssistantUtterances.clear();
    }
  }


  // =========================================================
  // TOGGLE
  // =========================================================

  toggle() {

    this.setEnabled(!this.enabled);

    return this.enabled;
  }


  // =========================================================
  // CLEAN TEXT
  // =========================================================

  cleanText(text) {

    if (!text) return '';

    return text

      // Remove excessive spaces
      .replace(/\s+/g, ' ')

      // Better pauses
      .replace(/,\s*/g, ', ')

      .replace(/\.\s*/g, '. ')

      .replace(/:\s*/g, ': ')

      .trim();
  }


  // =========================================================
  // SPEAK
  // =========================================================

  speak(text, { force = false } = {}) {

    if (
      !this.enabled ||
      !this.synth ||
      !text
    ) {
      return;
    }


    const clean = this.cleanText(text);


    // Don't repeat exactly same message
    if (
      this.isSpeaking() &&
      this.currentText === clean &&
      !force
    ) {
      return;
    }


    // If another message is speaking
    if (
      this.isSpeaking() &&
      !force
    ) {
      return;
    }


    // Stop previous speech
    this.cancel();


    if (!this.selectedVoice) {
      this.initVoices();
    }


    const currentSpeechId = this.speechId;


    const utterance =
      new SpeechSynthesisUtterance(clean);


    // -----------------------------------------
    // VOICE
    // -----------------------------------------

    if (this.selectedVoice) {

      utterance.voice =
        this.selectedVoice;

      utterance.lang =
        this.selectedVoice.lang || 'en-IN';

    } else {

      utterance.lang = 'en-IN';
    }


    // -----------------------------------------
    // PREMIUM AI VOICE TUNING
    // -----------------------------------------

    utterance.rate = this.rate;

    utterance.pitch = this.pitch;

    utterance.volume = this.volume;


    // -----------------------------------------
    // STATE
    // -----------------------------------------

    this.speaking = true;

    this.activeUtterance = utterance;

    this.currentText = clean;


    // -----------------------------------------
    // PREVENT CHROME / EDGE GC BUG
    // -----------------------------------------

    if (typeof window !== 'undefined') {

      window._voiceAssistantUtterances =
        window._voiceAssistantUtterances ||
        new Set();

      window._voiceAssistantUtterances.add(
        utterance
      );
    }


    // -----------------------------------------
    // CLEANUP
    // -----------------------------------------

    const cleanup = () => {

      if (currentSpeechId !== this.speechId) {
        return;
      }

      this.speaking = false;

      this.activeUtterance = null;

      this.currentText = '';

      this.stopKeepAlive();


      if (this.safetyTimer) {

        clearTimeout(this.safetyTimer);

        this.safetyTimer = null;
      }


      if (
        typeof window !== 'undefined' &&
        window._voiceAssistantUtterances
      ) {

        window._voiceAssistantUtterances.delete(
          utterance
        );
      }
    };


    utterance.onstart = () => {

      console.log(
        '[VoiceAssistant] Speaking...'
      );
    };


    utterance.onend = () => {

      cleanup();
    };


    utterance.onerror = (event) => {

      console.warn(
        '[VoiceAssistant] Speech error:',
        event.error
      );

      cleanup();
    };


    // -----------------------------------------
    // KEEP ALIVE
    // -----------------------------------------

    this.startKeepAlive();


    // -----------------------------------------
    // SAFETY TIMER
    // -----------------------------------------

    const words =
      clean.split(/\s+/).length;

    const estimatedTime =
      Math.max(
        7000,
        (words / 2) * 1000 + 5000
      );


    this.safetyTimer =
      setTimeout(() => {

        if (
          this.activeUtterance === utterance
        ) {

          cleanup();
        }

      }, estimatedTime);


    // -----------------------------------------
    // START SPEAKING
    // -----------------------------------------

    try {

      // Fix browser speech freeze
      if (this.synth.paused) {
        this.synth.resume();
      }

      this.synth.speak(utterance);

    } catch (error) {

      console.error(
        '[VoiceAssistant] Error:',
        error
      );

      cleanup();
    }
  }


  // =========================================================
  // KEEP ALIVE
  // =========================================================

  startKeepAlive() {

    this.stopKeepAlive();


    this.keepAliveTimer =
      setInterval(() => {

        if (
          !this.speaking ||
          !this.synth
        ) {

          this.stopKeepAlive();

          return;
        }


        if (this.synth.paused) {

          this.synth.resume();
        }

      }, 1000);
  }


  stopKeepAlive() {

    if (this.keepAliveTimer) {

      clearInterval(
        this.keepAliveTimer
      );

      this.keepAliveTimer = null;
    }
  }


  // =========================================================
  // ATTENDANCE VOICE MESSAGES
  // =========================================================

  announceFaceDetected(studentName) {

    if (studentName) {

      this.speak(
        `Face detected successfully. ${studentName}, your attendance has been marked.`
      );

    } else {

      this.speak(
        'Face detected successfully. Attendance has been marked.'
      );
    }
  }


  announceAlreadyMarked(studentName) {

    if (studentName) {

      this.speak(
        `Hello ${studentName}. Your attendance is already marked.`
      );

    } else {

      this.speak(
        'Your attendance is already marked.'
      );
    }
  }


  announceUnknownFace() {

    this.speak(
      'Face detected, but I could not recognize you. Please register first.'
    );
  }


  announceMultipleFaces() {

    this.speak(
      'Multiple faces detected. Please look into the camera one by one.'
    );
  }


  // =========================================================
  // EXTRA AI STYLE MESSAGES
  // =========================================================

  announceWelcome() {

    this.speak(
      'Welcome to SmartFace Attend. Please look into the camera.'
    );
  }


  announceScanning() {

    this.speak(
      'Scanning your face. Please hold still.'
    );
  }


  announceProcessing() {

    this.speak(
      'Face detected. Processing your attendance.'
    );
  }


  announceGoodbye() {

    this.speak(
      'Attendance session completed. Have a nice day.'
    );
  }
}


// =========================================================
// CREATE SINGLE VOICE ASSISTANT
// =========================================================

export const voiceAssistant =
  new VoiceAssistant();

export default voiceAssistant;