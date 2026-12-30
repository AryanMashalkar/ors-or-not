const MESSAGES = {
  en: {
    matches: 'The values on this label match the WHO ORS formula. This is not medical advice.',
    does_not_match: 'This label does not match the WHO ORS formula. Ask a pharmacist for WHO-formula ORS.',
    cannot_tell: 'We cannot tell from this label. Please ask a pharmacist.',
  },
  hi: {
    matches: 'इस लेबल की मात्राएँ WHO के ORS फ़ॉर्मूले से मिलती हैं। यह चिकित्सा सलाह नहीं है।',
    does_not_match: 'यह लेबल WHO के ORS फ़ॉर्मूले से नहीं मिलता। फ़ार्मासिस्ट से WHO फ़ॉर्मूले वाला ORS माँगें।',
    cannot_tell: 'इस लेबल से पता नहीं चल सकता। कृपया फ़ार्मासिस्ट से पूछें।',
  },
  mr: {
    matches: 'या लेबलवरील प्रमाण WHO च्या ORS सूत्राशी जुळते. हा वैद्यकीय सल्ला नाही.',
    does_not_match: 'हे लेबल WHO च्या ORS सूत्राशी जुळत नाही. फार्मासिस्टकडे WHO सूत्राचे ORS मागा.',
    cannot_tell: 'या लेबलवरून सांगता येत नाही. कृपया फार्मासिस्टला विचारा.',
  },
};

export function message(result, lang = 'en') {
  return (MESSAGES[lang] ?? MESSAGES.en)[result?.verdict] ?? (MESSAGES[lang] ?? MESSAGES.en).cannot_tell;
}

export function complaintDraft(result, { product = '[product]', shop = '[shop]', date = '[date]' } = {}) {
  if (result?.verdict !== 'does_not_match' || !result.usesOrsTerm) return null;
  const facts = result.reasons.filter((r) => /does not match|WHO range is/.test(r));
  return [
    'Subject: Request to review a product label',
    '',
    `On ${date}, I saw the product "${product}" at ${shop}. Its label contains ${result.orsTerm ?? 'the letters "ORS"'}.`,
    'Based on the amounts read from the label (calculated per litre):',
    ...facts.map((f) => `- ${f}`),
    '',
    'These figures come from an automated reading of the label and may contain errors.',
    'Please check the product and its labelling, and let me know the outcome.',
    '',
    'Regards,',
    '[your name]',
  ].join('\n');
}
