import type { DelhiVoiceEvent } from './types';

interface BanterLine {
  text: string;   // Shown as punchy Delhi dialogue caption
  speak: string;  // Spoken naturally via Web Speech API (hi-IN / en-IN)
}

const BANK: Record<DelhiVoiceEvent, BanterLine[]> = {
  start: [
    { text: 'Oye Delhiwale! Full speed laga, system phaad de!', speak: 'Oye Delhiwale! Full speed laga, system phaad de!' },
    { text: 'Chal bhai! Ring Road pe jalwa dikhate hain!', speak: 'Chal bhai! Ring Road pe jalwa dikhate hain!' }
  ],
  punch: [
    { text: 'Le beta! Side hoke chala!', speak: 'Le beta! Side hoke chala!' },
    { text: 'Oye heavy driver! Aage nikal!', speak: 'Oye heavy driver! Aage nikal!' },
    { text: 'Kya scene hai bhai? Mil gaya swaad!', speak: 'Kya scene hai bhai? Mil gaya swaad!' }
  ],
  ko: [
    { text: 'Bawaal! Gaddi palat di bhai!', speak: 'Bawaal! Gaddi palat di bhai!' },
    { text: 'Tera bhai asli Road Rash hai!', speak: 'Tera bhai asli Road Rash hai!' }
  ],
  pothole: [
    { text: 'Arre PWD walo! Yeh gaddha hai ya swimming pool?!', speak: 'Arre P W D walo! Yeh gaddha hai ya swimming pool?' },
    { text: 'Oye hoye! Kamar toot gayi bhai!', speak: 'Oye hoye! Kamar toot gayi bhai!' }
  ],
  ped: [
    { text: 'Arre dekh ke chal bhai! Road tere baap ka hai kya?!', speak: 'Arre dekh ke chal bhai! Side ho ja!' },
    { text: 'Oye side ho ja! Horn nahi sunai deta?!', speak: 'Oye side ho ja! Horn nahi sunai deta?' }
  ],
  bus: [
    { text: 'Bhaag bhai! DTC aari hai!', speak: 'Bhaag bhai! D T C bus aa rahi hai!' },
    { text: 'Arre DTC ne poora road rok liya!', speak: 'Arre D T C ne poora road rok liya!' }
  ],
  redlight: [
    { text: 'Oye red light todi! Challan katega bhai!', speak: 'Oye red light todi! Challan katega bhai!' },
    { text: 'Traffic signal gaya tel lene!', speak: 'Traffic signal dekh bhai!' }
  ],
  stall: [
    { text: 'Ek plate garam momos aur chai laga bhai!', speak: 'Ek plate garam momos aur chai laga bhai!' },
    { text: 'Chhole bhature break! Full power recharge!', speak: 'Chhole bhature break! Full power recharge!' }
  ],
  rain: [
    { text: 'Oye baarish shuru! Slip mat ho jaana!', speak: 'Oye baarish shuru! Sambhal ke chala!' },
    { text: 'Delhi monsoon vibe! Pakode aur bike!', speak: 'Delhi monsoon vibe! Maza aa gaya!' }
  ],
  sunny: [
    { text: 'Dhoop nikal aayi bhai! Khich ke chala!', speak: 'Dhoop nikal aayi bhai! Full speed!' }
  ],
  mission: [
    { text: 'Bawaal kar diya bhai! Mission complete!', speak: 'Bawaal kar diya bhai! Mission complete!' },
    { text: 'System hang kar diya! Agla mission dekh!', speak: 'System hang kar diya! Agla mission dekh!' }
  ],
  crash: [
    { text: 'Arre bhatt! Uth ja sher, kuch nahi hua!', speak: 'Arre bhai sambhal ke! Uth ja!' },
    { text: 'Oye aankhein khol ke chala!', speak: 'Oye aankhein khol ke chala!' }
  ],
  boost: [
    { text: 'NITRO ON! Hawa se baat karegi gaddi!', speak: 'Nitro on! Full speed!' }
  ]
};

/**
 * Playful Delhi slang voice synthesizer + caption queue.
 * Uses browser Web Speech API preferring hi-IN / en-IN voices,
 * with cooldown gating so dialogues stay hilarious and never overlap.
 */
export class DelhiVoice {
  private muted = false;
  private lastSpoken = 0;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private onCaption?: (text: string, event: DelhiVoiceEvent) => void;

  constructor(onCaption?: (text: string, event: DelhiVoiceEvent) => void) {
    this.onCaption = onCaption;
    this.pickVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.pickVoice());
    }
  }

  private pickVoice(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    this.preferredVoice =
      voices.find((v) => /hi[-_]?IN/i.test(v.lang)) ||
      voices.find((v) => /en[-_]?IN/i.test(v.lang)) ||
      voices.find((v) => /hi/i.test(v.lang)) ||
      voices[0];
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
  }

  public trigger(event: DelhiVoiceEvent, force = false): void {
    const now = performance.now();
    const minGap = force ? 1400 : 3400;
    if (now - this.lastSpoken < minGap) return;
    this.lastSpoken = now;

    const list = BANK[event];
    const line = list[Math.floor(Math.random() * list.length)];
    this.onCaption?.(line.text, event);

    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(line.speak);
      if (this.preferredVoice) utt.voice = this.preferredVoice;
      utt.lang = this.preferredVoice?.lang || 'en-IN';
      utt.rate = 1.12;
      utt.pitch = 1.05;
      utt.volume = 0.92;
      window.speechSynthesis.speak(utt);
    } catch {
      // Speech synthesis may be unavailable in some headless browsers
    }
  }
}
