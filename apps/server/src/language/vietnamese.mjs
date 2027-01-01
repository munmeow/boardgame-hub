// Small dependency-free language primitives; domain vocabulary stays with each game.
export const fold = text => String(text ?? '').normalize('NFC').normalize('NFD')
 .replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
 .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

export const selfPronoun = '(?:toi|minh|t|mk|minh day|em|i)';
export const uncertainty = /\b(?:neu|gia su|co the|nghi rang|nghi|hinh nhu|chac la|doan|chua chac|if|maybe|might|pretend|suppose|probably|think)\b/;
export const negation = /\b(?:khong|ko|kh|k|k0|hok|hong|chua|chang|not|never|didn't|didnt|wasn't|wasnt|no)\b/;
export const conversational = /^(?:ok(?:ay)?|oke|oki|uh|um|vang|da|roi|cam on|thanks|thank you|hello|hi|chao|lol|haha|gg|nice|dong y)[.! ]*$/;
export const questionEnding = /(?:\?|\b(?:dung khong|phai khong|dung ko|dung k|phai ko|phai k|ha|sao|khong|ko|hok|right)\s*[.!]*$)/;
