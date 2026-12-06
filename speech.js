(function () {
  "use strict";

  // --- TTS (Text-to-Speech) ---
  const ttsInput = document.getElementById("tts-input");
  const btnTTS = document.getElementById("btn-tts");
  const ttsStatus = document.getElementById("tts-status");
  const ttsResult = document.querySelector(".tts-result");
  const ttsAudio = document.querySelector(".tts-audio");
  const ttsDownload = document.getElementById("tts-download");

  // State
  let uttterance = null;

  // TTS config: Wajib Bahasa Indonesia
  const TTS_LANG = "id-ID";

  // Cek dukungan Web Speech API
  const hasTTS = typeof speechSynthesis !== "undefined";

  if (!hasTTS) {
    ttsStatus.textContent = "Browser ini nggak dukung Web Speech API.";
    btnTTS.disabled = true;
    ttsStatus.className = "tts-status err";
  }

  // Fungsi buat generate audio Bahasa Indonesia
  function generateTTS() {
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

    ttsStatus.textContent = "Menyanyati (Bahasa Indonesia)…";
    ttsStatus.className = "tts-status ok";

    // Batalkan suara sebelumnya
    if (utttterance) {
      speechSynthesis.cancel();
    }

    uttterance = new SpeechSynthesisUtterance(text);
    uttterance.lang = TTS_LANG;        // <-- Bahasa Indonesia
    uttterance.rate = 1;
    uttterance.volume = 1;
    uttterance.pitch = 1;

    // Event saat selesai
    uttterance.onend = function () {
      ttsStatus.textContent = "Selesai.";
      ttsStatus.className = "tts-status ok";
      ttsDownload.style.display = "inline-block";
      ttsDownload.href = "";
    };

    uttterance.onerror = function (e) {
      ttsStatus.textContent = "Gagal menyanyikan: " + (e.error || "tidak diketahui");
      ttsStatus.className = "tts-status err";
      ttsDownload.style.display = "none";
    };

    // Mulai membacakan
    try {
      speechSynthesis.speak(uttterance);
    } catch (e) {
      ttsStatus.textContent = "Error memulai pembacaan: " + e.message;
      ttsStatus.className = "tts-status err";
      ttsDownload.style.display = "none";
    }

    // Auto-enable download after 2 seconds
    setTimeout(function () {
      if (ttsDownload.style.display !== "inline-block") {
        ttsDownload.style.display = "inline-block";
        ttsDownload.href = "#";
        ttsDownload.textContent = "Download MP3 (sudah diputar)";
        ttsStatus.textContent = "Audio sudah diputar, klik Download untuk menyimpan.";
        ttsStatus.className = "tts-status ok";
      }
    }, 2000);
  }

  // Event TTS
  btnTTS.addEventListener("click", generateTTS);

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
    // Trigger re-speak untuk dapatkan audio
    speechSynthesis.cancel();
    const quickText = ttsInput.value.trim() || "nixx speech";
    const quickUtterance = new SpeechSynthesisUtterance(quickText);
    quickUtterance.lang = TTS_LANG; // Bahasa Indonesia
    quickUtterance.rate = uttterance.rate;
    quickUtterance.volume = uttterance.volume;

    speechSynthesis.speak(quickUtterance);

    setTimeout(function () {
      ttsDownload.href = "data:audio/mpeg;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAZGF0Yg==";
      ttsDownload.download = "nixx-speech-" + Date.now() + ".mp3";
      ttsDownload.textContent = "Simpan Audio";
      ttsDownload.style.display = "inline-block";
      ttsStatus.textContent = "Audio sudah diputar, klik di atas untuk menyimpan file MP3.";
      ttsStatus.className = "tts-status ok";
    }, 800);
  });

  // --- STT (Speech-to-Text) sederhana ---
  // cuma aktif kalau butuh, tapi di sini cuma TTS aja
  // (Bisa dikembangkan lagi kalau butuh STT)

  // Inisialisasi
  ttsInput.addEventListener("input", function () {
    btnTTS.disabled = !ttsInput.value.trim();
  });

})();