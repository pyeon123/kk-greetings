const phraseCategories = {
    adjectives: [
        { ko: "안녕하세요.", en: "Hello/How are you? (formal)", rom: "an-nyeong-ha-se-yo" },
        { ko: "안녕.", en: "Hi/Bye. (informal)", rom: "an-nyeong" },
        { ko: "좋은 아침이에요.", en: "Good morning.", rom: "jo-eun a-chim-i-e-yo" },
        { ko: "좋은 밤이에요.", en: "Good night.", rom: "jo-eun bam-i-e-yo" },
        { ko: "잘 자요.", en: "Sleep well.", rom: "jal ja-yo" },
        { ko: "잘 가요.", en: "Go well. (Goodbye, when you are staying)", rom: "jal ga-yo" },
        { ko: "안녕히 가세요.", en: "Goodbye. (to someone leaving)", rom: "an-nyeong-hi ga-se-yo" },
        { ko: "안녕히 계세요.", en: "Goodbye. (from someone leaving)", rom: "an-nyeong-hi gye-se-yo" },
        { ko: "또 만나요.", en: "See you again.", rom: "tto man-na-yo" },
        { ko: "내일 봐요.", en: "See you tomorrow.", rom: "nae-il bwa-yo" },
        { ko: "여보세요.", en: "Hello? (on the phone)", rom: "yeo-bo-se-yo" },
        { ko: "주말 잘 보내세요.", en: "Have a good weekend.", rom: "ju-mal jal bo-nae-se-yo" },
        { ko: "좋은 하루 되세요.", en: "Have a good day.", rom: "jo-eun ha-ru doe-se-yo" },
        { ko: "오늘 어때요?", en: "How's your day?", rom: "o-neul eo-ttae-yo" },
        { ko: "잘 있었어요?", en: "Have you been well?", rom: "jal i-sseoss-eo-yo" },
        { ko: "어디 가요?", en: "Where are you going?", rom: "eo-di ga-yo" },
        { ko: "다녀왔어요?", en: "I'm back. (Hello, when returning)", rom: "da-nyeos-seo-yo" },
        { ko: "좋은 아침!", en: "Good morning! (informal)", rom: "jo-eun a-chim" },
        { ko: "잘 지내요?", en: "Are you doing well?", rom: "jal ji-nae-yo" },
        { ko: "좋은 저녁이에요.", en: "Good evening.", rom: "jo-eun jeo-nyeok-i-e-yo" },
        { ko: "오늘 기분 어때요?", en: "How do you feel today?", rom: "o-neul gi-bun eo-ttae-yo" },
        { ko: "반갑습니다.", en: "Nice to meet you.", rom: "ban-gab-seum-ni-da" },
        { ko: "모두 안녕하세요.", en: "Hello, everyone.", rom: "mo-du an-nyeong-ha-se-yo" },
        { ko: "잘 있었니?", en: "Have you been well? (informal)", rom: "jal i-sseoss-ni" },
        { ko: "다녀올게요.", en: "I'll go and come back.", rom: "da-nyeol-ge-yo" },
        { ko: "어서 오세요.", en: "Welcome.", rom: "eo-seo o-se-yo" },
        { ko: "들어오세요.", en: "Please come in.", rom: "deul-eo-o-se-yo" },
        { ko: "좋은 하루야!", en: "Have a good day! (informal)", rom: "jo-eun ha-ru-ya" },
        { ko: "좋은 저녁 보내세요.", en: "Have a good evening.", rom: "jo-eun jeo-nyeok bo-nae-se-yo" },
        { ko: "잘 지내길 바라요.", en: "I hope you're doing well.", rom: "jal ji-nae-gil ba-ra-yo" }
    ]
};

let phrases = [];
let shuffledPhrases = [];
let currentPhrase = {};
let buffer = [];

let isSynthReady = false;
let synth = window.speechSynthesis;
let voices = [];
let koreanVoice = null;
let lastUserInteraction = 0;

let recognition = null;
let isRecognizing = false;

// ===== Initialization & Setup =====
function initSpeechSynthesis() {
    if (!synth) {
        console.error("Speech Synthesis API not supported on this browser.");
        return;
    }
    synth.onvoiceschanged = () => {
        voices = synth.getVoices();
        koreanVoice = getKoreanVoice();
        isSynthReady = !!koreanVoice;
        if (!isSynthReady) {
            console.warn("Korean voice not found. Speech functionality may not work.");
        } else {
            console.log("Speech synthesis engine ready.");
        }
    };
    voices = synth.getVoices();
    if (voices.length > 0) {
        synth.onvoiceschanged();
    }
}

function getKoreanVoice() {
    const preferredVoices = ["Google 한국의", "Samsung Korean"];
    for (const name of preferredVoices) {
        const voice = voices.find(v => v.name.includes(name) && v.lang.startsWith("ko"));
        if (voice) return voice;
    }
    const fallbackVoice = voices.find(v => v.lang.startsWith("ko"));
    return fallbackVoice || null;
}

function safeSpeak(text) {
    if (!isSynthReady) {
        console.warn("Speech synthesis engine not ready. Skipping playback.");
        return;
    }
    const now = new Date().getTime();
    if (now - lastUserInteraction > 5000) {
        console.warn("User interaction timed out. Audio might be blocked.");
        return;
    }
    try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "ko-KR";
        if (koreanVoice) u.voice = koreanVoice;
        u.rate = 0.7;
        u.pitch = 1.0;
        u.onend = () => console.log("Speech finished:", text);
        u.onerror = (e) => console.error(`Speech synthesis error:`, e);
        synth.speak(u);
    } catch(e) {
        console.error("Unexpected speech synthesis failure:", e);
    }
}

function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        console.warn("Speech Recognition API not supported. Voice input disabled.");
        document.querySelector('button[onclick="startRecognition()"]').style.display = 'none';
        return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'ko-KR';
    recognition.interimResults = false;

    recognition.onstart = () => {
        isRecognizing = true;
        document.getElementById('message').innerText = "🎤 Speaking...";
        document.getElementById('message').style.color = 'blue';
    };

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.trim();
        console.log('Recognized:', transcript);
        document.getElementById('input').value = transcript;
        checkAnswer(transcript);
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        document.getElementById('message').innerText = `❌ Recognition failed: ${event.error}`;
        document.getElementById('message').style.color = 'red';
        isRecognizing = false;
    };

    recognition.onend = () => {
        isRecognizing = false;
        if (document.getElementById('message').innerText.includes("Speaking")) {
            document.getElementById('message').innerText = "Recognition ended. Try again.";
        }
    };
}

function startRecognition() {
    lastUserInteraction = new Date().getTime();
    if (isRecognizing) {
        recognition.stop();
        return;
    }
    if (recognition) {
        recognition.start();
    }
}

// ===== Game Logic =====
function startGame(category) {
    phrases = [...phraseCategories[category]];
    shufflePhrases();
    document.getElementById("word").innerText = "Game started!";
    setTimeout(nextWord, 500);
}

function shufflePhrases() {
    shuffledPhrases = [...phrases].sort(() => Math.random() - 0.5);
    updateCounter();
}

function updateCounter(){
    document.getElementById("counter").textContent = `Phrases remaining: ${shuffledPhrases.length}`;
}

function nextWord() {
    lastUserInteraction = new Date().getTime();
    if (!shuffledPhrases.length) {
        document.getElementById("word").innerText = "Category complete! Shuffling...";
        shufflePhrases();
        if (!shuffledPhrases.length) {
            document.getElementById("word").innerText = "No phrases available in this category.";
            document.getElementById("translation").innerText = "";
            document.getElementById("romanization").innerText = "";
            return;
        }
    }

    currentPhrase = shuffledPhrases.pop();
    document.getElementById("word").innerText = currentPhrase.ko;
    document.getElementById("translation").innerText = `(${currentPhrase.en})`;
    document.getElementById("romanization").innerText = currentPhrase.rom || "";
    document.getElementById("input").value = "";
    document.getElementById("message").innerText = "";
    document.getElementById("message").style.color = "";
    buffer = [];
    updateCounter();
    setTimeout(() => safeSpeak(currentPhrase.ko), 120);
}

function checkAnswer(userAnswer) {
    lastUserInteraction = new Date().getTime();
    if (!userAnswer) {
        userAnswer = document.getElementById("input").value.trim();
    }

    const messageEl = document.getElementById("message");
    if (!currentPhrase.ko || !userAnswer) return;

    const cleanString = (str) => {
        return str.replace(/[^\uAC00-\uD7AF\u3131-\u318E\s]/g, '');
    };

    const cleanedUserAnswer = cleanString(userAnswer);
    const cleanedCorrectAnswer = cleanString(currentPhrase.ko);

    if (cleanedUserAnswer === cleanedCorrectAnswer) {
        messageEl.innerText = "✅ Correct!";
        messageEl.style.color = "green";
        safeSpeak(currentPhrase.ko);
        setTimeout(nextWord, 1400);
    } else {
        messageEl.innerText = `❌ Wrong! The correct answer is: ${currentPhrase.ko}`;
        messageEl.style.color = "red";
        safeSpeak("Try again.");
    }
}

function press(key) {
    lastUserInteraction = new Date().getTime();
    buffer.push(key);
    updateInput();
}

function backspace(){
    lastUserInteraction = new Date().getTime();
    buffer.pop();
    updateInput();
}
function space(){
    lastUserInteraction = new Date().getTime();
    buffer.push(" ");
    updateInput();
}
function enter(){
    lastUserInteraction = new Date().getTime();
    checkAnswer();
}
function updateInput(){
    document.getElementById("input").value = Hangul.assemble(buffer);
}
function speakWord(){
    lastUserInteraction = new Date().getTime();
    if (currentPhrase.ko) safeSpeak(currentPhrase.ko);
}

// ===== Keyboard Rendering =====
function renderKeyboard(){
    const consonants = { "ㄱ":"g", "ㄲ":"kk", "ㄴ":"n", "ㄷ":"d", "ㄸ":"tt", "ㄹ":"r/l", "ㅁ":"m", "ㅂ":"b", "ㅃ":"pp", "ㅅ":"s", "ㅆ":"ss", "ㅇ":"ng", "ㅈ":"j", "ㅉ":"jj", "ㅊ":"ch", "ㅋ":"k", "ㅌ":"t", "ㅍ":"p", "ㅎ":"h" };
    const vowels = { "ㅏ":"a", "ㅐ":"ae", "ㅑ":"ya", "ㅒ":"yae", "ㅓ":"eo", "ㅔ":"e", "ㅕ":"yeo", "ㅖ":"ye", "ㅗ":"o", "ㅛ":"yo", "ㅜ":"u", "ㅠ":"yu", "ㅡ":"eu", "ㅣ":"i" };

    const cDiv = document.getElementById("consonants");
    const vDiv = document.getElementById("vowels");

    for (const [ko, rom] of Object.entries(consonants)) {
        const btn = document.createElement("button");
        btn.innerHTML = `<span>${ko}</span><span class="roman">${rom}</span>`;
        btn.onclick = () => press(ko);
        cDiv.appendChild(btn);
    }
    for (const [ko, rom] of Object.entries(vowels)) {
        const btn = document.createElement("button");
        btn.innerHTML = `<span>${ko}</span><span class="roman">${rom}</span>`;
        btn.onclick = () => press(ko);
        vDiv.appendChild(btn);
    }
}

// ===== Initialization =====
window.addEventListener("load", () => {
    initSpeechSynthesis();
    initSpeechRecognition();
    renderKeyboard();
    updateCounter();
});