import { LANGUAGE_BY_CODE } from '../data/dictionaries.js';

/**
 * Generates short localized translations for key ShopTalk replies while always preserving numbers.
 */
export function translateReplyForLang(englishText, langCode) {
  if (!englishText || typeof englishText !== 'string') return '';
  if (!langCode || langCode === 'en') return englishText;

  const nums = englishText.match(/\d+(?:\.\d+)?/g) || [];

  if (englishText === 'Please ask the owner') {
    const map = {
      ta: 'தயவுசெய்து உரிமையாளரிடம் கேளுங்கள்.',
      te: 'దయచేసి యజమానిని అడగండి.',
      kn: 'ದಯವಿಟ್ಟು ಮಾಲೀಕರನ್ನು ಕೇಳಿ.',
      ml: 'ദയവായി ഉടമയോട് ചോദിക്കുക.',
      hi: 'कृपया मालिक से पूछें।',
    };
    return map[langCode] || englishText;
  }

  if (englishText.startsWith("I didn't catch that")) {
    const map = {
      ta: 'புரியவில்லை. தயவுசெய்து மீண்டும் சொல்லுங்கள்.',
      te: 'నాకు అర్థం కాలేదు. దయచేసి మళ్లీ చెప్పండి.',
      kn: 'ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.',
      ml: 'മനസ്സിലായില്ല. ദയവായി വീണ്ടും പറയുക.',
      hi: 'समझ नहीं आया। कृपया फिर से बोलें।',
    };
    return map[langCode] || englishText;
  }

  if (englishText.startsWith("I don't have that data")) {
    const map = {
      ta: 'என்னிடம் அந்த தகவல் இல்லை.',
      te: 'నా వద్ద ఆ సమాచారం లేదు.',
      kn: 'ನನ್ನ ಬಳಿ ಆ ಮಾಹಿತಿ ಇಲ್ಲ.',
      ml: 'എന്റെ പക്കൽ ആ വിവരം ഇല്ല.',
      hi: 'मेरे पास यह डेटा नहीं है।',
    };
    return map[langCode] || englishText;
  }

  if (englishText.includes('Say done to confirm') && nums.length > 0) {
    const total = nums[0];
    const map = {
      ta: `மொத்தம் ${total} ரூபாய். உறுதிப்படுத்த done சொல்லவும்.`,
      te: `మొత్తం ${total} రూపాయలు. నిర్ధారించడానికి done చెప్పండి.`,
      kn: `ಒಟ್ಟು ${total} ರೂಪಾಯಿ. ಖಚಿತಪಡಿಸಲು done ಹೇಳಿ.`,
      ml: `ആകെ ${total} രൂപ. ഉറപ്പിക്കാൻ done എന്ന് പറയുക.`,
      hi: `कुल ${total} रुपये। पक्का करने के लिए done बोलें।`,
    };
    return map[langCode] || englishText;
  }

  if (englishText.includes('Cash, UPI, or udhaar') && nums.length > 0) {
    const total = nums[0];
    const map = {
      ta: `மொத்தம் ${total} ரூபாய். பணம், UPI அல்லது உधार்?`,
      te: `మొత్తం ${total} రూపాయలు. నగదు, UPI, లేదా ఉధార్?`,
      kn: `ಒಟ್ಟು ${total} ರೂಪಾಯಿ. ನಗದು, UPI, ಅಥವಾ ಉಧಾರ್?`,
      ml: `ആകെ ${total} രൂപ. ക്യാഷ്, UPI, അല്ലെങ്കിൽ ഉധാർ?`,
      hi: `कुल ${total} रुपये। कैश, UPI, या उधार?`,
    };
    return map[langCode] || englishText;
  }

  if (englishText.includes('Saved') && nums.length > 0) {
    const joined = nums.join(', ');
    const map = {
      ta: `சேமிக்கப்பட்டது. தொகை ${joined} ரூபாய்.`,
      te: `సేవ్ చేయబడింది. మొత్తం ${joined} రూపాయలు.`,
      kn: `ಉಳಿಸಲಾಗಿದೆ. ಮೊತ್ತ ${joined} ರೂಪಾಯಿ.`,
      ml: `സേവ് ചെയ്തു. തുക ${joined} രൂപ.`,
      hi: `सेव हो गया। राशि ${joined} रुपये।`,
    };
    return map[langCode] || englishText;
  }

  return englishText;
}

function getSafeSpeechSynthesis() {
  try {
    if (
      typeof window === 'undefined' ||
      !window.speechSynthesis ||
      typeof window.speechSynthesis.getVoices !== 'function' ||
      typeof window.speechSynthesis.speak !== 'function'
    ) {
      return null;
    }
    return window.speechSynthesis;
  } catch {
    return null;
  }
}

/**
 * Finds an available browser speechSynthesis voice matching the selected language.
 * Returns null if speechSynthesis or matching voices are missing so callers fall back to text-only.
 */
export function findVoiceForLanguage(langCode) {
  const synth = getSafeSpeechSynthesis();
  if (!synth) return null;

  try {
    const target = LANGUAGE_BY_CODE[langCode]?.speechLang || 'en-IN';
    const prefix = target.split('-')[0].toLowerCase();
    const voices = synth.getVoices();
    if (!Array.isArray(voices) || voices.length === 0) return null;

    const exact = voices.find(
      (v) => v && typeof v.lang === 'string' && v.lang.toLowerCase() === target.toLowerCase()
    );
    if (exact) return exact;

    const partial = voices.find(
      (v) => v && typeof v.lang === 'string' && v.lang.toLowerCase().startsWith(prefix)
    );
    return partial || null;
  } catch {
    return null;
  }
}

/**
 * Speaks a reply using browser speechSynthesis in the chosen language when a matching voice exists.
 * If speechSynthesis, SpeechSynthesisUtterance, or a matching voice is missing, returns text-only safely.
 */
export function speakReply(text, langCode) {
  const localizedText = translateReplyForLang(text, langCode);
  if (!text || typeof text !== 'string') {
    return { spoken: false, localizedText };
  }

  const synth = getSafeSpeechSynthesis();
  if (
    !synth ||
    typeof window === 'undefined' ||
    typeof window.SpeechSynthesisUtterance !== 'function'
  ) {
    return { spoken: false, localizedText };
  }

  const voice = findVoiceForLanguage(langCode);
  if (!voice) {
    return { spoken: false, localizedText };
  }

  try {
    if (typeof synth.cancel === 'function') {
      synth.cancel();
    }
    const utterance = new window.SpeechSynthesisUtterance(localizedText);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.98;
    synth.speak(utterance);
    return { spoken: true, localizedText };
  } catch {
    return { spoken: false, localizedText };
  }
}
