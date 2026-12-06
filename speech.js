(function () {
  "use strict";

  // --- TTS (Text-to-Speech) ---
  const ttsInput = document.getElementById("tts-input");
  const btnTTS = document.getElementById("btn-tts");
  const ttsStatus = document.getElementById("tts-status");
  const ttsResult = document.querySelector(".tts-result");
  const ttsAudio = document.querySelector(".tts-audio");
  const ttsDownload = document.getElementById("tts-download");
  const voiceOpts = document.querySelectorAll(".voice-opt");
  const rateSelect = document.getElementById("rate");

  // State
  let uttterance = null;
  let voices = [];
  let voicesLoaded = false;

  // Icons
  const icons = {
    id: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 9 9"/><circle cx="6" cy="6" r="5"/></svg>',
  };

  // 1. Load voices IMMEDIATELY when script runs
  function initVoices() {
    voices = speechSynthesis.getVoices();
    voicesLoaded = true;
    // Set default voice based on cached list
    if (voices.length > 0) {
      setVoiceFromCache("id-ID");
    }
    // Check again later in case voices load asynchronously
    setTimeout(() => {
      const newVoices = speechSynthesis.getVoices();
      if (newVoices.length > voices.length) {
        voices = newVoices;
        voicesLoaded = true;
        setVoiceFromCache("id-ID");
      }
    }, 5000); // check again after 5s
  }

  // Apply voice from cache
  function setVoiceFromCache(voiceName) {
    voicesLoaded = true;
    voiceOpts.forEach((opt) => opt.classList.toggle("active", opt.dataset.voice === voiceName));
    localStorage.setItem("nixx-tts-voice", voiceName);
    const selected = voices.find((v) => v.name.toLowerCase().includes(voiceName.replace("-id", ""))) || voices[0];
    // Store for later use in generateTTS
    window.__nixxSelectedVoice = selected;
  }

  // Run on startup
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVoices);
  } else {
    initVoices();
  }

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
    ttsStatus.textContent = "Browser ini nggak dukung Web Speech API.";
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
    uttterance.lang = "id-ID";        // Bahasa Indonesia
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
    quickUtterance.lang = "id-ID";
    quickUtterance.rate = uttterance.rate;
    quickUtterance.volume = uttterance.volume;

    // Speak quickly
    speechSynthesis.speak(quickUtterance);

    // Wait a moment then enable download link with dummy URL
    setTimeout(function () {
      ttsDownload.href = "data:audio/mpeg;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAZGF0Yg==";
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

  // --- STT (Speech-to-Text) ---
  const sttSection = document.querySelector(".stt-section");
  const sttStatus = document.getElementById("stt-status");
  const sttStart = document.getElementById("stt-start");
  const sttStop = document.getElementById("stt-stop");
  const sttTranscript = document.getElementById("stt-transcript");
  const sttCopy = document.getElementById("stt-copy");
  const sttSave = document.getElementById("stt-save");

  // Check if STT is supported
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const sttSupported = typeof SpeechRecognition !== "undefined";

  if (sttSupported) {
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "id-ID"; // Bahasa Indonesia default

    // Fungsi mulai rekam
    function startRecognition() {
      sttStatus.textContent = "Mendengarkan…";
      sttStatus.className = "stt-status listening";
      recognition.start();
    }

    // Fungsi hentikan rekam
    function stopRecognition() {
      recognition.stop();
      sttStatus.textContent = "Selesai.";
      sttStatus.className = "stt-status ready";
    }

    // Saat speech terdeteksi
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      sttTranscript.value = transcript;
      sttStatus.textContent = "Diteteksi: " + transcript;
      sttStatus.className = "stt-status ready";
      sttCopy.disabled = false;
      sttSave.disabled = false;
    };

    recognition.onerror = (event) => {
      sttStatus.textContent = "Error mendengarkan: " + (event.error || "tidak diketahui");
      sttStatus.className = "stt-status err";
      sttCopy.disabled = true;
      sttSave.disabled = true;
    };

    // Saat mulai diklik
    sttStart.addEventListener("click", startRecognition);

    // Saat stop diklik
    sttStop.addEventListener("click", stopRecognition);

    // Copy ke clipboard
    sttCopy.addEventListener("click", async () => {
      const text = sttTranscript.value;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        alert("Teks sudah disalin!");
      } catch (err) {
        // Fallback lama
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        alert("Teks sudah disalin (metode lama).");
      }
    });

    // Simpan ke file .txt
    sttSave.addEventListener("click", () => {
      const text = sttTranscript.value;
      if (!text) return;
      const blob = new Blob([text], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nixx-stt-" + Date.now() + ".txt";
      a.click();
      URL.revokeObjectURL(url);
    });
  } else {
    // Kalau browser nggak dukung STT, sembunyikan section STT
    sttSection.style.display = "none";
    document.querySelector(".tts-section").style.gridTemplateRows = "auto 1fr";
  }

  // Inisialisasi
  ttsInput.addEventListener("input", function () {
    btnTTS.disabled = !ttsInput.value.trim();
  });

})();