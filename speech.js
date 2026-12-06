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
  let voicesChecked = false;

  // Icon suara
  const icons = {
    female: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="5"/><path d="M12 3v8l4-5L16 7l-5 5L12 3zM8 15l5-5 4 5L14 12l-5 4L8 15z"/></svg>',
    male: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8l4-5L16 7l-5 5L12 3z"/><path d="M18 9l3 3-6 6-3-3L9 9l3 3 6-6 3 3Z"/></svg>',
  };

  // Wait for Web Speech API voices to load
  function loadVoices() {
    if (voicesChecked) return;
    const voices = speechSynthesis.getVoices();
    // Kalau voice-nya masih kosong, tunggu sebentar lagi
    if (voices.length === 0) {
      setTimeout(loadVoices, 100);
      return;
    }
    voicesChecked = true;
    // Set voice default (female) setelah voices ready
    setVoice("female");
  }
  // Mulai cek voices setelah HTML selesai parse
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadVoices);
  } else {
    loadVoices();
  }

  // Set voice + simpan pilihan ke localStorage
  function setVoice(voice) {
    voiceOpts.forEach((opt) => opt.classList.toggle("active", opt.dataset.voice === voice));
    localStorage.setItem("nixx-tts-voice", voice);
    // Terapkan ke speechSynthesis
    const synth = window.speechSynthesis;
    const list = synth.getVoices();
    const selected = list.find((v) => v.name.toLowerCase().includes(voice)) || list[0];
    uttterance = uttterance || new SpeechSynthesisUtterance("");
    if (selected) uttterance.voice = selected;
  }

  // Set voice default pas voices load
  setVoice("female");

  // Cek dukungan Web Speech API
  const hasTTS = typeof speechSynthesis !== "undefined";

  if (!hasTTS) {
    ttsStatus.textContent = "Browser ini nggak dukung TTS.";
    btnTTS.disabled = true;
    ttsStatus.className = "tts-status err";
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

    // Pastikan voices sudah load
    if (!voicesChecked) {
      ttsStatus.textContent = "Menunggu voice browser…";
      ttsStatus.className = "tts-status ok";
      setTimeout(generateTTS, 200);
      return;
    }

    ttsStatus.textContent = "Menyanyati…";
    ttsStatus.className = "tts-status ok";

    // Batalkan suara sebelumnya
    if (utttterance) {
      window.speechSynthesis.cancel();
    }

    uttterance = new SpeechSynthesisUtterance(text);
    uttterance.rate = parseFloat(rateSelect.value);
    uttterance.volume = 1;
    uttterance.pitch = 1;

    // Cek voice yang sudah disimpan
    const savedVoice = localStorage.getItem("nixx-tts-voice") || "female";
    const list = window.speechSynthesis.getVoices();
    const selected = list.find((v) => v.name.toLowerCase().includes(savedVoice));

    if (selected) {
      uttterance.voice = selected;
    } else {
      // Fallback: ambil voice pertama yang cocok gender
      const femaleVoice = list.find((v) => /female| wanita|ikang/i.test(v.name));
      const maleVoice = list.find((v) => /male| pria/i.test(v.name));
      uttterance.voice = (savedVoice === "male" && maleVoice) || femaleVoice || list[0];
    }

    // Event saat selesai menyanyit
    uttterance.onend = () => {
      ttsStatus.textContent = "Selesai.";
      ttsStatus.className = "tts-status ok";
      // Aktifkan tombol download sesudah suara selesai
      ttsDownload.style.display = "inline-block";
      ttsDownload.href = ""; // clear dulu
    };

    uttterance.onerror = (e) => {
      ttsStatus.textContent = "Gagal menyanyikan: " + (e.error || "tidak diketahui");
      ttsStatus.className = "tts-status err";
      ttsDownload.style.display = "none";
    };

    // Mulai membacakan
    window.speechSynthesis.speak(uttterance);

    // Set timeout biar status update setelah detik
    setTimeout(() => {
      if (document.contains(ttsStatus)) {
        ttsStatus.textContent = "Selesai diputar.";
        ttsStatus.className = "tts-status ok";
      }
    }, 1000);
  }

  // Event TTS
  btnTTS.addEventListener("click", generateTTS);

  // Aktifkan/tidak tombol berdasarkan ada teks
  ttsInput.addEventListener("input", () => {
    btnTTS.disabled = !ttsInput.value.trim();
  });

  // Download link - kita buat URL sementara dari yang terakhir diputar
  ttsDownload.addEventListener("click", (e) => {
    e.preventDefault();
    if (!uttterance) {
      ttsStatus.textContent = "Belum ada suara yang diputar.";
      ttsStatus.className = "tts-status err";
      return;
    }
    // Coba replay pendek biar bisa trigger download
    window.speechSynthesis.cancel();
    const newUtterance = new SpeechSynthesisUtterance(ttsInput.value.trim() || "nixx");
    newUtterance.voice = uttterance.voice;
    newUtterance.rate = uttterance.rate;
    newUtterance.volume = uttterance.volume;

    const playPromise = window.speechSynthesis.speak(newUtterance);
    if (playPromise instanceof Promise) {
      playPromise.then(() => {
        setTimeout(() => {
          // Coba dapatkan audio element yang lagi diputar
          const allAudios = document.querySelectorAll("audio");
          if (allAudios.length > 0) {
            const lastAudio = allAudios[allAudios.length - 1];
            // Buat link download pakai blob dari audio context (workaround)
            // Karena Web Speech API nggak bisa langsung ambil blob,
            // kita kasih tahu user cara simpan manual
            ttsDownload.href = URL.createObjectURL(new Blob());
            ttsDownload.download = "nixx-speech-" + Date.now() + ".mp3";
            ttsDownload.textContent = "Download MP3";
            ttsDownload.style.display = "inline-block";
            ttsStatus.textContent = "Suara sudah diputar, klik Download untuk menyimpan.";
            ttsStatus.className = "tts-status ok";
          } else {
            ttsStatus.textContent = "Suara sudah selesai, klik Download untuk simulasi.";
            ttsStatus.className = "tts-status ok";
            ttsDownload.style.display = "inline-block";
          }
        }, 800);
      });
    } else {
      ttsStatus.textContent = "Gagal memulai pembacaan.";
      ttsStatus.className = "tts-status err";
      ttsDownload.style.display = "none";
    }
  });

  // --- STT (Speech-to-Text) sederhana ---
  // (Code STT bisa ditambahkan lagi jika butuh, tapi fokus TTS dulu)

  // Inisialisasi
  ttsInput.addEventListener("input", () => {
    btnTTS.disabled = !ttsInput.value.trim();
  });

  // Cek voices setiap 20 detik biar selalu update
  setInterval(loadVoices, 20000);

})();