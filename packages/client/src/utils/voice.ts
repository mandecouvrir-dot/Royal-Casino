// Multilingual Casino Voice & TTS Engine
// Plays pre-generated gTTS / Vieneu MP3/WAV clips for VI, EN, RU, ZH, KO, TH, PT-BR
// and falls back safely to Web Speech API only when a matching OS voice exists.

export type VoiceClipKey =
  | 'heo'
  | 'doi-heo'
  | 'ba-doi-thong'
  | 'bon-doi-thong'
  | 'tu-quy'
  | 'chat-heo'
  | 'rong-bay'
  | 'sanh-dai'
  | 'bo-luot'
  | 'thang';

const PHRASES_VI: Record<VoiceClipKey, string[]> = {
  heo: ['Heo nè! Đỡ đi bạn ơi!', 'Ra con heo cho mát trời!'],
  'doi-heo': ['Đôi heo nặng đô quá!', 'Cặp heo này ai dám chặt?'],
  'ba-doi-thong': ['Ba đôi thông! Cẩn thận cái ví!', 'Ba đôi thông tới công chuyện!'],
  'bon-doi-thong': ['Bốn đôi thông! Chặt hết không chừa!', 'Bốn đôi thông! Quá khét!'],
  'tu-quy': ['Tứ quý đây! Ngồi im nhé!', 'Tứ quý chặt đẹp!'],
  'chat-heo': ['Chặt heo thành công! Bay màu nha!', 'Ối giời ơi, mất con heo rồi!'],
  'rong-bay': ['Rồng bay phượng múa! Tới trắng luôn!', 'Sảnh rồng xuất hiện! Quá đỉnh!'],
  'sanh-dai': ['Sảnh dài thượt! Chạy đâu cho thoát!'],
  'bo-luot': ['Xin phép bỏ lượt nha!', 'Nhường bạn đi trước đó!'],
  thang: ['Thắng rồi! Nộp coin đây nào!', 'Quá dễ! Thắng trắng tay!'],
};

const PHRASES_I18N: Record<string, Record<VoiceClipKey, string>> = {
  en: {
    heo: 'Big Two! Block this!',
    'doi-heo': 'Pair of Twos! Too heavy!',
    'ba-doi-thong': 'Three consecutive pairs!',
    'bon-doi-thong': 'Four consecutive pairs! Watch out!',
    'tu-quy': 'Four of a kind! Freeze!',
    'chat-heo': 'Chopped the Two! Boom!',
    'rong-bay': 'Dragon and Phoenix! Instant win!',
    'sanh-dai': 'Long straight! Nowhere to run!',
    'bo-luot': 'I pass this turn!',
    thang: 'Winner! Pay up the coins!',
  },
  ru: {
    heo: 'Двойка пошла! Держись!',
    'doi-heo': 'Пара двоек! Мощный ход!',
    'ba-doi-thong': 'Три пары подряд!',
    'bon-doi-thong': 'Четыре пары подряд! Огонь!',
    'tu-quy': 'Каре на стол! Тишина!',
    'chat-heo': 'Срубил двойку! Красота!',
    'rong-bay': 'Дракон и Феникс! Чистая победа!',
    'sanh-dai': 'Длинный стрит! Не уйти!',
    'bo-luot': 'Я пасую на этот ход!',
    thang: 'Победа! Монеты на базу!',
  },
  zh: {
    heo: '出大二啦！接招吧！',
    'doi-heo': '一对大二！谁敢压？',
    'ba-doi-thong': '三连对！小心钱包！',
    'bon-doi-thong': '四连对！全场通杀！',
    'tu-quy': '炸弹来了！全部停手！',
    'chat-heo': '成功斩二！太帅了！',
    'rong-bay': '龙飞凤舞！直接天胡！',
    'sanh-dai': '超长顺子！无路可逃！',
    'bo-luot': '这一轮我过！',
    thang: '赢啦！快把金币交出来！',
  },
  ko: {
    heo: '투 카드 나간다! 막아봐!',
    'doi-heo': '원페어 투! 너무 세다!',
    'ba-doi-thong': '쓰리 연속 페어!',
    'bon-doi-thong': '포 연속 페어! 대박이다!',
    'tu-quy': '포카드 등장! 모두 정지!',
    'chat-heo': '투 카드 컷 성공! 나이스!',
    'rong-bay': '용과 봉황! 완벽한 승리!',
    'sanh-dai': '긴 스트레이트! 도망 못 가!',
    'bo-luot': '이번 턴은 패스할게요!',
    thang: '승리했다! 코인 받아가세요!',
  },
  th: {
    heo: 'ไพ่สองมาแล้ว! รับมือให้ดี!',
    'doi-heo': 'คู่สองมาเต็ม! ใครจะกล้าสู้!',
    'ba-doi-thong': 'สามคู่เรียงมาแล้ว!',
    'bon-doi-thong': 'สี่คู่เรียง! โหดจัด!',
    'tu-quy': 'โฟร์การ์ดลงโต๊ะ! นิ่งไว้!',
    'chat-heo': 'สับไพ่สองสำเร็จ! สุดยอด!',
    'rong-bay': 'มังกรบินหงส์รำ! ชนะน็อคเลย!',
    'sanh-dai': 'สเตรทยาว! หนีไม่พ้นหรอก!',
    'bo-luot': 'ขอผ่านตานี้ก่อนนะ!',
    thang: 'ชนะแล้ว! จ่ายเหรียญมาเลย!',
  },
  'pt-BR': {
    heo: 'Carta Dois na mesa! Segura!',
    'doi-heo': 'Par de Dois! Pesado demais!',
    'ba-doi-thong': 'Três pares seguidos!',
    'bon-doi-thong': 'Quatro pares seguidos! Que jogada!',
    'tu-quy': 'Quadra na mesa! Ninguém passa!',
    'chat-heo': 'Cortou o Dois! Espetacular!',
    'rong-bay': 'Dragão e Fênix! Vitória imediata!',
    'sanh-dai': 'Sequência longa! Sem saída!',
    'bo-luot': 'Eu passo essa rodada!',
    thang: 'Vitória! Pode pagar as moedas!',
  },
};

class VoiceEngine {
  public enabled = true;
  private lang = 'en';
  private currentAudio: HTMLAudioElement | null = null;
  private audioCache = new Map<string, boolean>();

  setLang(lang: string) {
    this.lang = lang === 'zh' ? 'zh' : 'en';
  }

  speak(key: VoiceClipKey, customText?: string): string {
    const activeLang = this.lang === 'zh' ? 'zh' : 'en';
    const text = customText ?? PHRASES_I18N[activeLang][key];

    if (!this.enabled || typeof window === 'undefined') return text;

    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }

    const primarySrc = `/assets/voices/${activeLang}/${key}.mp3`;
    const wavFallback = `/assets/voices/${key}.wav`;

    const tryPlay = (src: string, onFail: () => void) => {
      if (this.audioCache.get(src) === false) {
        onFail();
        return;
      }
      const audio = new Audio(src);
      audio.volume = 0.92;
      audio.playbackRate = 1.05;
      this.currentAudio = audio;
      audio
        .play()
        .then(() => {
          this.audioCache.set(src, true);
        })
        .catch((err: unknown) => {
          if (this.currentAudio === audio) this.currentAudio = null;
          const name = (err as { name?: string })?.name;
          // Do NOT permanently mark invalid if browser blocked autoplay before user click
          if (name === 'NotAllowedError') return;
          this.audioCache.set(src, false);
          onFail();
        });
    };

    tryPlay(primarySrc, () => {
      tryPlay(wavFallback, () => {
        this.speakWebTTS(text);
      });
    });

    return text;
  }

  private speakWebTTS(text: string) {
    if (!('speechSynthesis' in window)) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      const prefix = this.lang.split('-')[0].toLowerCase();
      const matchedVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (!matchedVoice) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = matchedVoice.lang;
      utter.voice = matchedVoice;
      utter.rate = 1.04;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore TTS errors
    }
  }
}

export const voice = new VoiceEngine();
