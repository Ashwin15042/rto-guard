// Customer reply templates in English, Tamil and Hindi.
// Staff can edit the draft before approving. Nothing is sent automatically.

export const LANGUAGES = {
  en: 'English',
  ta: 'Tamil (தமிழ்)',
  hi: 'Hindi (हिंदी)',
};

const T = {
  CUSTOMER_UNREACHABLE: {
    en: 'Hi {name}, this is {brand}. Our courier tried to deliver your order {orderId} but could not reach you on call. Please reply with a good time to deliver and we will arrange it right away.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. உங்கள் ஆர்டர் {orderId}-ஐ டெலிவரி செய்ய கூரியர் முயன்றார், ஆனால் உங்களை அழைப்பில் தொடர்பு கொள்ள முடியவில்லை. உங்களுக்கு வசதியான நேரத்தை பதில் அனுப்புங்கள், உடனே ஏற்பாடு செய்கிறோம்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। हमारे कूरियर ने आपका ऑर्डर {orderId} डिलीवर करने की कोशिश की, लेकिन कॉल पर आपसे संपर्क नहीं हो पाया। कृपया डिलीवरी के लिए सही समय बताइए, हम तुरंत व्यवस्था करेंगे।',
  },
  ADDRESS_ISSUE: {
    en: 'Hi {name}, this is {brand}. Our courier could not find the address for your order {orderId}. Please reply with your full address, a nearby landmark and pincode so we can deliver it.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. உங்கள் ஆர்டர் {orderId}-க்கான முகவரியை கூரியரால் கண்டுபிடிக்க முடியவில்லை. டெலிவரி செய்ய, உங்கள் முழு முகவரி, அருகிலுள்ள அடையாளம் (landmark) மற்றும் பின்கோடை அனுப்புங்கள்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। हमारे कूरियर को आपके ऑर्डर {orderId} का पता नहीं मिल पाया। कृपया अपना पूरा पता, पास का कोई लैंडमार्क और पिनकोड भेजिए ताकि हम डिलीवरी कर सकें।',
  },
  CUSTOMER_REFUSED: {
    en: 'Hi {name}, this is {brand}. We noticed your order {orderId} was not accepted at delivery. Was there a problem we can help with? Please reply YES if you still want it, or NO and we will cancel it.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. உங்கள் ஆர்டர் {orderId} டெலிவரியின் போது ஏற்கப்படவில்லை. ஏதாவது பிரச்சனை இருந்தால் நாங்கள் உதவுகிறோம். இன்னும் வேண்டும் என்றால் YES என்றும், வேண்டாம் என்றால் NO என்றும் பதில் அனுப்புங்கள், நாங்கள் ரத்து செய்துவிடுகிறோம்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। आपका ऑर्डर {orderId} डिलीवरी के समय स्वीकार नहीं किया गया। क्या कोई समस्या थी जिसमें हम मदद कर सकें? अगर आपको अभी भी ऑर्डर चाहिए तो YES लिखें, नहीं चाहिए तो NO लिखें, हम उसे कैंसल कर देंगे।',
  },
  CASH_NOT_READY: {
    en: 'Hi {name}, this is {brand}. Our courier visited for your COD order {orderId}. If cash is not handy, you can pay online with a UPI link we will send, or tell us a better day for delivery.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. உங்கள் COD ஆர்டர் {orderId}-க்காக கூரியர் வந்தார். கையில் பணம் இல்லையென்றால், நாங்கள் அனுப்பும் UPI லிங்க் மூலம் ஆன்லைனில் செலுத்தலாம், அல்லது டெலிவரிக்கு வசதியான நாளை சொல்லுங்கள்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। हमारा कूरियर आपके COD ऑर्डर {orderId} के लिए आया था। अगर अभी कैश नहीं है, तो हम UPI लिंक भेज सकते हैं जिससे आप ऑनलाइन पेमेंट कर सकें, या डिलीवरी के लिए कोई और दिन बताइए।',
  },
  CUSTOMER_UNAVAILABLE: {
    en: 'Hi {name}, this is {brand}. We missed you while delivering your order {orderId}. Please reply with the date and time that suits you, and we will reschedule the delivery.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. உங்கள் ஆர்டர் {orderId}-ஐ டெலிவரி செய்யும்போது நீங்கள் இல்லை. உங்களுக்கு வசதியான தேதி மற்றும் நேரத்தை பதில் அனுப்புங்கள், டெலிவரியை மாற்றி அமைக்கிறோம்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। आपका ऑर्डर {orderId} डिलीवर करते समय आप उपलब्ध नहीं थे। कृपया अपनी सुविधा की तारीख और समय बताइए, हम डिलीवरी फिर से शेड्यूल कर देंगे।',
  },
  COURIER_ISSUE: {
    en: 'Hi {name}, this is {brand}. We are sorry, there was a problem with the delivery of your order {orderId}. We have raised it with the courier. Please confirm you are available and we will get it to you soon.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. மன்னிக்கவும், உங்கள் ஆர்டர் {orderId} டெலிவரியில் ஒரு பிரச்சனை ஏற்பட்டது. இதை கூரியரிடம் தெரிவித்துள்ளோம். நீங்கள் இருப்பதை உறுதி செய்யுங்கள், விரைவில் டெலிவரி செய்கிறோம்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। माफ़ कीजिए, आपके ऑर्डर {orderId} की डिलीवरी में समस्या हुई। हमने कूरियर से बात कर ली है। कृपया कन्फर्म करें कि आप उपलब्ध हैं, हम जल्द डिलीवरी करेंगे।',
  },
  OTHER: {
    en: 'Hi {name}, this is {brand}. There was an issue delivering your order {orderId}. Please reply here and we will sort it out quickly.',
    ta: 'வணக்கம் {name}, நாங்கள் {brand}. உங்கள் ஆர்டர் {orderId} டெலிவரியில் ஒரு சிக்கல் ஏற்பட்டது. இங்கே பதில் அனுப்புங்கள், விரைவில் சரி செய்கிறோம்.',
    hi: 'नमस्ते {name}, हम {brand} से हैं। आपके ऑर्डर {orderId} की डिलीवरी में कुछ समस्या हुई। कृपया यहाँ जवाब दीजिए, हम इसे जल्दी ठीक कर देंगे।',
  },
};

export function draftReply(reason, language, vars) {
  const lang = LANGUAGES[language] ? language : 'en';
  const template = (T[reason] || T.OTHER)[lang];
  return template.replace(/\{(\w+)\}/g, (_, key) => (vars[key] !== undefined ? String(vars[key]) : ''));
}
