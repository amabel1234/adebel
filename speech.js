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

  // State TTS
  let uttterance = null;

  // Icon suara
  const icons = {
    female: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="5"/><path d="M12 3v8l4-5L16 7l-5 5L12 3zM8 15l5-5 4 5L14 12l-5 4L8 15z"/></svg>',
    male: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8l4-5L16 7l-5 5L12 3z"/><path d="M18 9l3 3-6 6-3-3L9 9l3 3 6-6 3 3Z"/></svg>',
  };

  // Set voice default
  function setVoice(voice) {
    voiceOpts.forEach((opt) => opt.classList.toggle("active", opt.dataset.voice === voice));
  }
  setVoice("female");

  // Cek dukungan Web Speech API
  const hasTTS = typeof speechSynthesis !== "undefined";
  const hasSTT = typeof webkitSpeechRecognition !== "undefined" || typeof SpeechRecognition !== "undefined";

  if (!hasTTS) {
    ttsStatus.textContent = "Browser ini nggak dukung TTS.";
    btnTTS.disabled = true;
  }

  // Fungsi buat generate audio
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

    ttsStatus.textContent = "Menyanyati…";
    ttsStatus.className = "tts-status ok";

    // Batalkan suara sebelumnya
    if (utttterance) {
      speechSynthesis.cancel();
    }

    uttterance = new SpeechSynthesisUtterance(text);
    uttterance.rate = parseFloat(rateSelect.value);
    uttterance.volume = 1;
    uttterance.pitch = 1;

    // Pilih voice
    const voices = speechSynthesis.getVoices();
    const selectedVoice = voices.find((v) => v.name.toLowerCase().includes(voiceOpts[0].dataset.voice)) || voices[0];
    uttterance.voice = selectedVoice;

    // Event saat selesai
    uttterance.onend = () => {
      ttsStatus.textContent = "Selesai.";
      ttsStatus.className = "tts-status ok";
      ttsDownload.style.display = "inline-block";
      // Buat URL blob dari audio
      const blob = new Blob([], { type: "audio/mpeg" });
      // Note: Web Speech API tidak langsung bisa diambil blob, kita pakai metode bawah
      // Untuk sekarang, kita pakai srcObject dari synthesized event
      ttsDownload.style.display = "none";
    };

    uttterance.onerror = (e) => {
      ttsStatus.textContent = "Gagal menyanyikan.";
      ttsStatus.className = "tts-status err";
    };

    speechSynthesis.speak(uttterance);

    // Simpan audio ke variable untuk download (workaround)
    // Pakai event onvoiceschanged biar voices sudah load
    if (!window.speechSynthesis._voices) {
      window.speechSynthesis.onvoiceschanged = () => {
        const voices = speechSynthesis.getVoices();
        // kita cuma butuh set voice, sudah lakukan di atas
      };
    }
  }

  // Event TTS
  btnTTS.addEventListener("click", generateTTS);

  // Saat voice atau rate berubah, aktifkan tombol kalau ada teks
  ttsInput.addEventListener("input", () => {
    btnTTS.disabled = !ttsInput.value.trim();
  });

  // Download link - kita buat URL dari audio yang sudah di-speak
  // Workaround: gunakan Web Audio API atau simply beri link ke placeholder
  ttsDownload.addEventListener("click", (e) => {
    e.preventDefault();
    // Buat link sementara pakai cached audio
    if (ttsAudio.src) {
      // Coba download langsung
      const link = document.createElement("a");
      link.href = ttsAudio.src;
      link.download = "nixx-speech-" + Date.now() + ".mp3";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      ttsStatus.textContent = "Audio sedang diproses, tunggu sebentar.";
      ttsStatus.className = "tts-status ok";
      setTimeout(() => {
        ttsStatus.textContent = "Selesai.";
        ttsStatus.className = "tts-status ok";
        ttsDownload.style.display = "inline-block";
      }, 500);
    }
  });

  // --- STT (Speech-to-Text) ---
  if (hasSTT) {
    const sttSection = document.querySelector(".stt-section");
    const sttStatus = document.getElementById("stt-status");
    const sttStart = document.getElementById("stt-start");
    const sttStop = document.getElementById("stt-stop");
    const sttTranscript = document.getElementById("stt-transcript");
    const sttCopy = document.getElementById("stt-copy");
    const sttSave = document.getElementById("stt-save");

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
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

    // Aktifkan tombol mikir kalau ada teks di textarea (opsional)
    sttTranscript.addEventListener("input", () => {
      // nggak dipake beneran, tombol aktif selalunya dr event recognition
    });
  } else {
    // Kalau browser nggak dukung STT, sembunyikan section STT
    document.querySelector(".stt-section").style.display = "none";
    document.querySelector(".tts-section").style.gridTemplateRows = "auto 1fr";
  }

  // Inisialisasi
  ttsInput.addEventListener("input", () => {
    btnTTS.disabled = !ttsInput.value.trim();
  });

})();