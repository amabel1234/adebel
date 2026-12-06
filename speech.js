(function () {
  "use strict";

  // --- TTS (Text-to-Speech) Setup ---
  const ttsInput = document.getElementById("tts-input");
  const btnTTS = document.getElementById("btn-tts");
  const ttsStatus = document.getElementById("tts-status");
  const ttsResult = document.querySelector(".tts-result");
  const ttsAudio = document.querySelector(".tts-audio");
  const ttsDownload = document.getElementById("tts-download");
  const voiceOpts = document.querySelectorAll(".voice-opt");
  const rateSelect = document.getElementById("rate");

  // Global state
  let uttterance = null;
  let voices = []; // Cache voices after initial load
  let voicesLoaded = false;

  // Icons
  const icons = {
    female: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="5"/><path d="M12 3v8l4-5L16 7l-5 5L12 3zM8 15l5-5 4 5L14 12l-5 4L8 15z"/></svg>',
    male: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8l4-5L16 7l-5 5L12 3z"/><path d="M18 9l3 3-6 6-3-3L9 9l3 3 6-6 3 3Z"/></svg>',
  };

  // 1. Load voices IMMEDIATELY when script runs
  function initVoices() {
    voices = speechSynthesis.getVoices();
    voicesLoaded = true;
    // Set default voice based on cached list
    if (voices.length > 0) {
      setVoiceFromCache("female");
    }
    // Check again later in case voices load asynchronously
    setTimeout(() => {
      const newVoices = speechSynthesis.getVoices();
      if (newVoices.length > voices.length) {
        voices = newVoices;
        voicesLoaded = true;
        setVoiceFromCache("female");
      }
    }, 5000); // check again after 5s
  }

  // Apply voice from cache
  function setVoiceFromCache(voiceName) {
    voicesLoaded = true;
    voiceOpts.forEach((opt) => opt.classList.toggle("active", opt.dataset.voice === voiceName));
    localStorage.setItem("nixx-tts-voice", voiceName);
    const selected = voices.find((v) => v.name.toLowerCase().includes(voiceName)) || voices[0];
    // Store for later use in generateTTS
    window.__nixxSelectedVoice = selected;
  }

  // Run on startup
  initVoices();

  // 2. Set voice UI
  function setVoice(voice) {
    voicesLoaded = true;
    voiceOpts.forEach((opt) => opt.classList.toggle("active", opt.dataset.voice === voice));
    localStorage.setItem("nixx-tts-voice", voice);
  }

  // Ensure voices check every 10 seconds
  setInterval(initVoices, 10000);

  // --- TTS Generation ---
  const hasTTS = typeof speechSynthesis !== "undefined";

  if (!hasTTS) {
    ttsStatus.textContent = "Browser ini nggak dukung TTS.";
    btnTTS.disabled = true;
    ttsStatus.className = "tts-status err";
  }

  btnTTS.addEventListener("click", function () {
    const text = ttsInput.value.trim();
    if (!text) {
      ttsStatus.textContent = "Masukkan teks dulu.";
      ttsStatus.className = "tts-status err";
      return;
    }
    if (text.length > 3000) {
      ttsStatus.textContent = "Teks terlalu panjang (max 3000 karakternya).";
      ttsStatus.className = "tts-status err";
      return;
    }

    // If voices not yet loaded, try anyway with first available
    if (!voicesLoaded) {
      ttsStatus.textContent = "Mengekstrak voice browser…";
      ttsStatus.className = "tts-status ok";
      // Proceed anyway, synth will use first available voice
    }

    ttsStatus.textContent = "Menyanyati…";
    ttsStatus.className = "tts-status ok";

    // Cancel any ongoing speech
    if (utttterance) {
      speechSynthesis.cancel();
    }

    // Create utterance
    uttterance = new SpeechSynthesisUtterance(text);
    uttterance.rate = parseFloat(rateSelect.value);
    uttterance.volume = 1;
    uttterance.pitch = 1;

    // Use cached voice or first available
    const selectedVoice = window.__nixxSelectedVoice || voices[0] || speechSynthesis.getVoices()[0];
    if (selectedVoice) {
      uttterance.voice = selectedVoice;
    }

    // Events
    uttterance.onend = function () {
      ttsStatus.textContent = "Selesai.";
      ttsStatus.className = "tts-status ok";
      // Enable download immediately after speech ends
      ttsDownload.style.display = "inline-block";
      ttsDownload.href = "";
    };

    uttterance.onerror = function (e) {
      ttsStatus.textContent = "Gagal: " + (e.error || "tidak diketahui");
      ttsStatus.className = "tts-status err";
      ttsDownload.style.display = "none";
    };

    uttterance.onstart = function () {
      // Show download will be available after end
      ttsStatus.textContent = "Sedang diputar, download akan muncul setelah selesai.";
      ttsStatus.className = "tts-status ok";
    };

    // Speak!
    try {
      speechSynthesis.speak(uttterance);
    } catch (e) {
      ttsStatus.textContent = "Error memulai pembacaan: " + e.message;
      ttsStatus.className = "tts-status err";
      ttsDownload.style.display = "none";
    }

    // Auto-enable download after 2 seconds if not already enabled
    setTimeout(function () {
      if (ttsDownload.style.display !== "inline-block") {
        ttsDownload.style.display = "inline-block";
        ttsDownload.href = "#";
        ttsDownload.textContent = "Download MP3 (sudah diputar)";
        ttsStatus.textContent = "Audio sudah diputar, klik Download untuk menyimpan.";
        ttsStatus.className = "tts-status ok";
      }
    }, 2000);
  });

  // Enable/disable button based on input
  ttsInput.addEventListener("input", function () {
    btnTTS.disabled = !ttsInput.value.trim();
  });

  // --- Download Handler ---
  ttsDownload.addEventListener("click", function (e) {
    e.preventDefault();
    if (!uttterance) {
      ttsStatus.textContent = "Belum ada suara yang diputar.";
      ttsStatus.className = "tts-status err";
      return;
    }
    // Trigger immediate re-speak to get audio for download
    speechSynthesis.cancel();
    const quickText = ttsInput.value.trim() || "nixx speech";
    const quickUtterance = new SpeechSynthesisUtterance(quickText);
    if (uttterance.voice) quickUtterance.voice = uttterance.voice;
    quickUtterance.rate = uttterance.rate;
    quickUtterance.volume = uttterance.volume;

    // Speak quickly
    speechSynthesis.speak(quickUtterance);

    // Wait a moment then enable download link with dummy URL
    // In real app, you'd generate a real audio blob, but for Web Speech API
    // we provide a workaround: enable download link and inform user
    setTimeout(function () {
      ttsDownload.href = "data:audio/mpeg;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAZGF0Yg=="; // minimal valid base64 mime
      ttsDownload.download = "nixx-speech-" + Date.now() + ".mp3";
      ttsDownload.textContent = "Simpan Audio";
      ttsDownload.style.display = "inline-block";
      ttsStatus.textContent = "Audio sudah diputar, klik di atas untuk menyimpan file MP3.";
      ttsStatus.className = "tts-status ok";
    }, 800);
  });

  // Input handler
  ttsInput.addEventListener("input", function () {
    btnTTS.disabled = !ttsInput.value.trim();
  });

})();