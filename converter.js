// converter.js — KrutiDev 010 conversion engine & UI wiring

const MATRA_I = "\u093F"; // ि

// Full consonants (including Nukta variants where mapped in KrutiDev 010)
const consonantMap = {
  "क़": "d+",
  "ख़": "[+k",
  "ग़": "x+",
  "ज़": "t+",
  "ड़": "M+",
  "ढ़": "<+",
  "फ़": "Q+",

  "क": "d",
  "ख": "[k",
  "ग": "x",
  "घ": "?k",
  "ङ": "³",

  "च": "p",
  "छ": "N",
  "ज": "t",
  "झ": ">",
  "ञ": "¥",

  "ट": "V",
  "ठ": "B",
  "ड": "M",
  "ढ": "<",
  "ण": ".k",

  "त": "r",
  "थ": "Fk",
  "द": "n",
  "ध": "/k",
  "न": "u",

  "प": "i",
  "फ": "Q",
  "ब": "c",
  "भ": "Hk",
  "म": "e",

  "य": ";",
  "र": "j",
  "ल": "y",
  "ळ": "G",
  "व": "o",

  "श": "'k",
  "ष": "\"k",
  "स": "l",
  "ह": "g"
};

// Half-forms (consonant + halant)
const halfConsonantMap = {
  "क्": "D",
  "ख्": "[",
  "ग्": "X",
  "घ्": "?",
  "ङ्": "³्",

  "च्": "P",
  "छ्": "N्",
  "ज्": "T",
  "झ्": ">्",
  "ञ्": "¥्",

  "ट्": "V्",
  "ठ्": "B्",
  "ड्": "M्",
  "ढ्": "<्",
  "ण्": ".",

  "त्": "R",
  "थ्": "F",
  "द्": "n्",
  "ध्": "/",
  "न्": "U",

  "प्": "I",
  "फ्": "Q्",
  "ब्": "C",
  "भ्": "H",
  "म्": "E",

  "य्": ";्",
  "र्": "Z",
  "ल्": "Y",
  "ळ्": "G्",
  "व्": "O",

  "श्": "'",
  "ष्": "\"",
  "स्": "L",
  "ह्": "g्"
};

// Common conjuncts (full & half)
const conjunctMap = {
  "क्ष": "{k",
  "क्ष्": "{",
  "त्र": "=",
  "त्र्": "=्",
  "ज्ञ": "K",
  "ज्ञ्": "K्",
  "श्र": "J",
  "श्र्": "J्",
  "द्य": "|",
  "द्व": "}"
};

// Independent vowels, matras, digits, and punctuation
const otherMap = {
  // Independent vowels
  "अ": "v",
  "आ": "vk",
  "इ": "b",
  "ई": "bZ",
  "उ": "m",
  "ऊ": "Å",
  "ऋ": "_",
  "ए": ",",
  "ऐ": ",s",
  "ओ": "vks",
  "औ": "vkS",

  // Dependent matras & signs
  "ा": "k",
  "ी": "h",
  "ु": "q",
  "ू": "w",
  "ृ": "`",
  "े": "s",
  "ै": "S",
  "ो": "ks",
  "ौ": "kS",
  "ं": "a",
  "ँ": "¡",
  "ः": "%",

  // Devanagari digits
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",

  // Punctuation
  "।": "A",
  "॥": "AA"
};

function convertUnicodeToKrutiDev(input) {
  if (!input) return "";

  // 1. Normalize Unicode and strip ZWJ / ZWNJ / zero-width space
  let text = input.normalize("NFC").replace(/[\u200B-\u200D\uFEFF]/g, "");

  // 2. Move chhoti 'ि' before its preceding consonant cluster + optional matras
  text = text.replace(
    /([\u0915-\u0939\u0958-\u095F](?:[\u093C\u094D][\u0915-\u0939\u0958-\u095F])*)\u093F/g,
    (_, cluster) => MATRA_I + cluster
  );

  // 3. Handle Reph ('र्' before a consonant): move 'र्' after the following consonant & any matra
  text = text.replace(
    /र\u094D([\u0915-\u0939\u0958-\u095F])([\u093E-\u094C\u093C\u094D]*)/g,
    (_, cons, matras) => cons + matras + "र्"
  );

  // 4. Handle common 'र' combinations ('रु', 'रू', and '्र' padi r)
  text = text.replace(/रु/g, "jqq").replace(/रू/g, "jw");
  text = text.replace(
    /([\u0915-\u0939\u0958-\u095F])(\u093C?)\u094D\u0930/g,
    (_, cons, nukta) => cons + nukta + "z"
  );

  // 5. Replace conjuncts first, then half-consonants, then full consonants & others
  const combinedMap = {
    ...conjunctMap,
    ...halfConsonantMap,
    ...consonantMap,
    ...otherMap
  };

  // Sort keys by length descending so multi-character sequences match first
  const tokens = Object.keys(combinedMap).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g"
  );

  return text.replace(pattern, (match) => combinedMap[match] ?? match);
}

// --- UI Wiring ---
const inputEl = document.getElementById("unicodeInput");
const outputEl = document.getElementById("krutidevOutput");
const copyBtn = document.getElementById("copyBtn");
const clearBtn = document.getElementById("clearBtn");

function updateCounts(str) {
  const trimmed = str.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return `${str.length} chars | ${words} words`;
}

function syncConversion() {
  if (!inputEl || !outputEl) return;
  const converted = convertUnicodeToKrutiDev(inputEl.value);
  outputEl.value = converted;

  const uCount = document.getElementById("unicodeCount");
  const kCount = document.getElementById("krutidevCount");
  if (uCount) uCount.textContent = updateCounts(inputEl.value);
  if (kCount) kCount.textContent = updateCounts(converted);
}

if (inputEl) {
  inputEl.addEventListener("input", syncConversion);
}

if (clearBtn && inputEl) {
  clearBtn.addEventListener("click", () => {
    inputEl.value = "";
    syncConversion();
    inputEl.focus();
  });
}

if (copyBtn && outputEl) {
  copyBtn.addEventListener("click", async () => {
    if (!outputEl.value) return;
    await navigator.clipboard.writeText(outputEl.value);
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = "Copy Output"), 1500);
  });
}