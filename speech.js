(function () {
  "use strict";

  const ttsInput = document.getElementById("tts-input");
  const btnTTS = document.getElementById("btn-tts");
  const ttsStatus = document.getElementById("tts-status");
  const ttsAudio = document.querySelector(".tts-audio");
  const ttsDownload = document.getElementById("tts-download");
  const rateSelect = document.getElementById("rate");

  let currentAudioUrl = "";
  let busy = false;

  function setStatus(text, kind) {
    ttsStatus.textContent = text;
    ttsStatus.className = "tts-status" + (kind ? " " + kind : "");
  }

  function revokeAudio() {
    if (currentAudioUrl) {
      URL.revokeObjectURL(currentAudioUrl);
      currentAudioUrl = "";
    }
  }

  async function generateTTS() {
    const text = ttsInput.value.trim();
    if (!text) {
      setStatus("Masukkan teks dulu.", "err");
      return;
    }
    if (text.length > 1200) {
      setStatus("Teks terlalu panjang (maks 1200 karakter).", "err");
      return;
    }
    if (busy) return;

    busy = true;
    btnTTS.disabled = true;
    ttsDownload.style.display = "none";
    setStatus("Membuat suara...", "");

    try {
      revokeAudio();
      const res = await fetch("/api/tts?lang=id&text=" + encodeURIComponent(text), {
        method: "GET",
        headers: { "Accept": "audio/mpeg" },
      });

      if (!res.ok) {
        let msg = "Gagal membuat suara.";
        try {
          const j = await res.json();
          msg = j.message || msg;
        } catch {
          const t = await res.text().catch(() => "");
          if (t) msg = t.slice(0, 160);
        }
        throw new Error(msg);
      }

      const blob = await res.blob();
      if (!blob || blob.size < 100) throw new Error("Audio kosong. Coba lagi.");

      currentAudioUrl = URL.createObjectURL(blob);
      ttsAudio.src = currentAudioUrl;
      ttsAudio.playbackRate = parseFloat(rateSelect.value || "1") || 1;
      ttsAudio.load();

      ttsDownload.href = currentAudioUrl;
      ttsDownload.download = "nixx-speech-" + Date.now() + ".mp3";
      ttsDownload.style.display = "inline-block";
      ttsDownload.textContent = "Download MP3";

      setStatus("Selesai. Audio siap diputar / diunduh.", "ok");

      // Try to play
      try {
        await ttsAudio.play();
      } catch (playErr) {
        // Autoplay blocked; user can press play manually
        setStatus("Audio siap. Klik tombol play untuk mendengar, atau download MP3.", "ok");
      }
    } catch (e) {
      console.error("TTS error:", e);
      setStatus("Gagal: " + (e.message || "tidak diketahui"), "err");
    } finally {
      busy = false;
      btnTTS.disabled = !ttsInput.value.trim();
    }
  }

  btnTTS.addEventListener("click", generateTTS);

  ttsInput.addEventListener("input", function () {
    btnTTS.disabled = !ttsInput.value.trim();
  });

  rateSelect.addEventListener("change", function () {
    const r = parseFloat(rateSelect.value || "1") || 1;
    ttsAudio.playbackRate = r;
  });

  // --- STT (Speech-to-Text) ---
  const sttSection = document.querySelector(".stt-section");
  const sttStatus = document.getElementById("stt-status");
  const sttStart = document.getElementById("stt-start");
  const sttStop = document.getElementById("stt-stop");
  const sttTranscript = document.getElementById("stt-transcript");
  const sttCopy = document.getElementById("stt-copy");
  const sttSave = document.getElementById("stt-save");

  function setSttStatus(text, kind) {
    sttStatus.textContent = text;
    sttStatus.className = "stt-status" + (kind ? " " + kind : "");
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const sttSupported = typeof SpeechRecognition !== "undefined";

  if (sttSupported && sttSection) {
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "id-ID";

    let finalText = "";

    sttStart.addEventListener("click", function () {
      finalText = sttTranscript.value ? sttTranscript.value + " " : "";
      try {
        recognition.start();
        setSttStatus("Mendengarkan...", "listening");
        sttStart.disabled = true;
        sttStop.disabled = false;
      } catch (e) {
        setSttStatus("Gagal mulai rekam: " + (e.message || "unknown"), "err");
      }
    });

    sttStop.addEventListener("click", function () {
      try { recognition.stop(); } catch {}
      sttStart.disabled = false;
      sttStop.disabled = true;
      setSttStatus("Dihentikan.", "ready");
    });

    recognition.onresult = function (event) {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += t + " ";
        else interim += t;
      }
      sttTranscript.value = (finalText + interim).trim();
      sttCopy.disabled = !sttTranscript.value.trim();
      sttSave.disabled = !sttTranscript.value.trim();
    };

    recognition.onend = function () {
      sttStart.disabled = false;
      sttStop.disabled = true;
      if (sttTranscript.value.trim()) setSttStatus("Selesai.", "ready");
      else setSttStatus("Tidak ada suara terdeteksi.", "err");
    };

    recognition.onerror = function (event) {
      sttStart.disabled = false;
      sttStop.disabled = true;
      const err = event.error || "unknown";
      if (err === "not-allowed" || err === "service-not-allowed") {
        setSttStatus("Izin mikrofon ditolak. Izinkan mikrofon di browser lalu coba lagi.", "err");
      } else if (err === "no-speech") {
        setSttStatus("Tidak ada suara terdeteksi. Coba lagi.", "err");
      } else if (err === "network") {
        setSttStatus("Error jaringan. Cek koneksi internet / izin mikrofon, lalu coba lagi.", "err");
      } else {
        setSttStatus("Error: " + err, "err");
      }
    };

    sttCopy.addEventListener("click", async function () {
      const text = sttTranscript.value.trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        setSttStatus("Teks disalin.", "ready");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setSttStatus("Teks disalin.", "ready");
      }
    });

    sttSave.addEventListener("click", function () {
      const text = sttTranscript.value.trim();
      if (!text) return;
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nixx-stt-" + Date.now() + ".txt";
      a.click();
      URL.revokeObjectURL(url);
    });
  } else if (sttSection) {
    setSttStatus("Browser ini tidak mendukung Speech-to-Text.", "err");
    if (sttStart) sttStart.disabled = true;
  }
})();
