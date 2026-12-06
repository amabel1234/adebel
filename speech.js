(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // Tabs
  const tabTts = $("tab-tts");
  const tabStt = $("tab-stt");
  const panelTts = $("panel-tts");
  const panelStt = $("panel-stt");
  function showTab(which) {
    const tts = which === "tts";
    tabTts.classList.toggle("active", tts);
    tabStt.classList.toggle("active", !tts);
    tabTts.setAttribute("aria-selected", tts ? "true" : "false");
    tabStt.setAttribute("aria-selected", !tts ? "true" : "false");
    panelTts.classList.toggle("hidden", !tts);
    panelStt.classList.toggle("hidden", tts);
  }
  tabTts.addEventListener("click", () => showTab("tts"));
  tabStt.addEventListener("click", () => showTab("stt"));

  // TTS
  const ttsInput = $("tts-input");
  const btnTTS = $("btn-tts");
  const btnStop = $("btn-stop");
  const ttsStatus = $("tts-status");
  const ttsAudio = $("tts-audio");
  const ttsDownload = $("tts-download");
  const ttsLang = $("tts-lang");
  const ttsStyle = $("tts-style");
  const ttsCount = $("tts-count");
  const ttsMeta = $("tts-meta");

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

  function styleConfig(style) {
    switch (style) {
      case "male": return { rate: 0.92, pitch: 0.82, label: "Laki-laki (berat)" };
      case "soft": return { rate: 0.95, pitch: 1.08, label: "Perempuan lembut" };
      case "cheerful": return { rate: 1.12, pitch: 1.12, label: "Ceria / energik" };
      case "narrator": return { rate: 0.88, pitch: 0.78, label: "Narator / dalam" };
      case "kid": return { rate: 1.18, pitch: 1.28, label: "Anak-anak / imut" };
      case "robot": return { rate: 1.0, pitch: 0.65, label: "Robot" };
      case "slow": return { rate: 0.8, pitch: 0.95, label: "Lambat / tenang" };
      case "fast": return { rate: 1.25, pitch: 1.05, label: "Cepat" };
      default: return { rate: 1.0, pitch: 1.0, label: "Perempuan (natural)" };
    }
  }

  function applyStyle() {
    const cfg = styleConfig(ttsStyle.value);
    ttsAudio.playbackRate = cfg.rate;
    // preservesPitch=false makes rate affect pitch/character feel
    try { ttsAudio.preservesPitch = false; } catch {}
    try { ttsAudio.mozPreservesPitch = false; } catch {}
    try { ttsAudio.webkitPreservesPitch = false; } catch {}
    return cfg;
  }

  function updateCount() {
    const n = ttsInput.value.length;
    ttsCount.textContent = n + " / 1200 karakter";
    btnTTS.disabled = !ttsInput.value.trim() || busy;
  }

  async function generateTTS() {
    const text = ttsInput.value.trim();
    const lang = ttsLang.value || "id";
    const style = ttsStyle.value || "normal";
    if (!text) { setStatus("Masukkan teks dulu.", "err"); return; }
    if (text.length > 1200) { setStatus("Teks terlalu panjang (maks 1200 karakter).", "err"); return; }
    if (busy) return;

    busy = true;
    updateCount();
    ttsDownload.style.display = "none";
    setStatus("Membuat suara MP3...", "");

    try {
      revokeAudio();
      const res = await fetch("/api/tts?lang=" + encodeURIComponent(lang) + "&text=" + encodeURIComponent(text), {
        method: "GET",
        headers: { "Accept": "audio/mpeg" },
      });

      if (!res.ok) {
        let msg = "Gagal membuat suara.";
        try { const j = await res.json(); msg = j.message || msg; } catch {
          const t = await res.text().catch(() => ""); if (t) msg = t.slice(0, 160);
        }
        throw new Error(msg);
      }

      const blob = await res.blob();
      if (!blob || blob.size < 100) throw new Error("Audio kosong. Coba bahasa/teks lain.");

      currentAudioUrl = URL.createObjectURL(blob);
      ttsAudio.src = currentAudioUrl;
      ttsAudio.load();
      const cfg = applyStyle();

      ttsDownload.href = currentAudioUrl;
      ttsDownload.download = "nixx-speech-" + lang + "-" + Date.now() + ".mp3";
      ttsDownload.style.display = "inline-flex";
      ttsDownload.textContent = "Download MP3";

      const kb = Math.max(1, Math.round(blob.size / 1024));
      ttsMeta.textContent = kb + " KB • " + lang + " • " + cfg.label;
      setStatus("Selesai. Audio siap diputar (gaya " + cfg.label + ") / diunduh.", "ok");

      try { await ttsAudio.play(); } catch {
        setStatus("Audio siap. Klik play untuk dengar, atau Download MP3.", "ok");
      }
    } catch (e) {
      console.error("TTS error:", e);
      setStatus("Gagal: " + (e.message || "tidak diketahui"), "err");
      ttsMeta.textContent = "Gagal membuat audio";
    } finally {
      busy = false;
      updateCount();
    }
  }

  btnTTS.addEventListener("click", generateTTS);
  btnStop.addEventListener("click", function () {
    ttsAudio.pause();
    ttsAudio.currentTime = 0;
    setStatus("Dihentikan.", "");
  });
  ttsInput.addEventListener("input", updateCount);
  ttsStyle.addEventListener("change", function () {
    applyStyle();
    if (currentAudioUrl) setStatus("Gaya diubah ke " + styleConfig(ttsStyle.value).label + ". Klik play untuk dengar.", "ok");
  });
  updateCount();

  // STT
  const sttStatus = $("stt-status");
  const sttStart = $("stt-start");
  const sttStop = $("stt-stop");
  const sttTranscript = $("stt-transcript");
  const sttCopy = $("stt-copy");
  const sttSave = $("stt-save");
  const sttLang = $("stt-lang");
  const sttState = $("stt-state");
  const micDot = $("mic-dot");

  function setSttStatus(text, kind) {
    sttStatus.textContent = text;
    sttStatus.className = "tts-status stt-status" + (kind ? " " + kind : "");
  }
  function setMic(on, label) {
    micDot.classList.toggle("on", !!on);
    sttState.textContent = label;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const sttSupported = typeof SpeechRecognition !== "undefined";

  if (sttSupported) {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalText = "";
    let manualStop = false;

    sttStart.addEventListener("click", async function () {
      finalText = sttTranscript.textContent ? sttTranscript.textContent + " " : "";
      manualStop = false;
      recognition.lang = sttLang.value || "id-ID";
      try {
        // Ask mic permission explicitly first for clearer errors
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach(t => t.stop());
        }
        recognition.start();
        setSttStatus("Mendengarkan... bicara sekarang.", "listening");
        setMic(true, "Merekam");
        sttStart.disabled = true;
        sttStop.disabled = false;
      } catch (e) {
        console.error("Mic/STT start error:", e);
        const name = e && e.name ? e.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setSttStatus("Izin mikrofon ditolak. Klik ikon gembok di browser lalu izinkan Microphone.", "err");
        } else if (name === "NotFoundError") {
          setSttStatus("Mikrofon tidak ditemukan di perangkat ini.", "err");
        } else {
          setSttStatus("Gagal mulai rekam: " + (e.message || name || "unknown"), "err");
        }
        setMic(false, "Error");
      }
    });

    sttStop.addEventListener("click", function () {
      manualStop = true;
      try { recognition.stop(); } catch {}
      sttStart.disabled = false;
      sttStop.disabled = true;
      setMic(false, "Siap");
      setSttStatus("Dihentikan.", "ready");
    });

    recognition.onresult = function (event) {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += t + " ";
        else interim += t;
      }
      sttTranscript.textContent = (finalText + interim).trim();
      const has = !!sttTranscript.textContent.trim();
      sttCopy.disabled = !has;
      sttSave.disabled = !has;
    };

    recognition.onend = function () {
      if (!manualStop && !sttStop.disabled) {
        // ended unexpectedly while recording
        setMic(false, "Siap");
        sttStart.disabled = false;
        sttStop.disabled = true;
      }
      if (sttTranscript.textContent.trim()) setSttStatus("Selesai. Kamu bisa edit/copy teks.", "ready");
      else if (!manualStop) setSttStatus("Rekaman berhenti. Coba lagi dan bicara lebih jelas.", "err");
    };

    recognition.onerror = function (event) {
      sttStart.disabled = false;
      sttStop.disabled = true;
      setMic(false, "Error");
      const err = event.error || "unknown";
      if (err === "not-allowed" || err === "service-not-allowed") {
        setSttStatus("Izin mikrofon ditolak. Izinkan Microphone untuk nixx.lol lalu coba lagi.", "err");
      } else if (err === "no-speech") {
        setSttStatus("Tidak ada suara terdeteksi. Coba bicara lebih dekat ke mic.", "err");
      } else if (err === "network") {
        setSttStatus("Error network STT. Pastikan internet aktif, pakai Chrome/Edge, dan buka lewat https://www.nixx.lol/speech lalu izinkan mic.", "err");
      } else if (err === "audio-capture") {
        setSttStatus("Mikrofon tidak bisa dipakai. Cek device mic.", "err");
      } else {
        setSttStatus("Error STT: " + err, "err");
      }
    };

    sttCopy.addEventListener("click", async function () {
      const text = sttTranscript.textContent.trim();
      if (!text) return;
      try { await navigator.clipboard.writeText(text); setSttStatus("Teks disalin.", "ready"); }
      catch {
        const ta = document.createElement("textarea"); ta.value = text;
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
        setSttStatus("Teks disalin.", "ready");
      }
    });

    sttSave.addEventListener("click", function () {
      const text = sttTranscript.textContent.trim();
      if (!text) return;
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "nixx-stt-" + Date.now() + ".txt"; a.click();
      URL.revokeObjectURL(url);
    });
  } else {
    setSttStatus("Browser ini tidak mendukung Speech-to-Text. Pakai Chrome/Edge.", "err");
    sttStart.disabled = true;
  }
})();
