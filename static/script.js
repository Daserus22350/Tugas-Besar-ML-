// ===== Elemen umum =====
const statusText = document.getElementById("status");
const resultBox = document.getElementById("result");

// ===== Elemen mode unggah =====
const form = document.getElementById("uploadForm");
const input = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const button = document.getElementById("submitButton");

// ===== Elemen mode kamera =====
const tabUpload = document.getElementById("tabUpload");
const tabCamera = document.getElementById("tabCamera");
const uploadPanel = document.getElementById("uploadPanel");
const cameraPanel = document.getElementById("cameraPanel");
const video = document.getElementById("video");
const videoPlaceholder = document.getElementById("videoPlaceholder");
const canvas = document.getElementById("canvas");
const startCameraBtn = document.getElementById("startCamera");
const switchCameraBtn = document.getElementById("switchCamera");
const captureBtn = document.getElementById("captureButton");
const liveToggle = document.getElementById("liveToggle");

let stream = null;
let facingMode = "environment"; // kamera belakang (HP); laptop otomatis memakai webcam
let busy = false;               // mencegah request menumpuk
let liveTimer = null;

// ===== Kirim gambar ke API & tampilkan hasil =====
async function classify(blob, filename, { quiet = false } = {}) {
  if (busy) return;
  busy = true;
  if (!quiet) statusText.textContent = "Sedang memproses gambar...";

  try {
    const formData = new FormData();
    formData.append("file", blob, filename);

    const response = await fetch("/api/predict", { method: "POST", body: formData });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Terjadi kesalahan saat prediksi.");
    }
    showResult(data);
    statusText.textContent = quiet ? "Mode live aktif..." : "Prediksi selesai.";
  } catch (error) {
    statusText.textContent = error.message;
  } finally {
    busy = false;
  }
}

function showResult(data) {
  document.getElementById("prediction").textContent = data.prediction;
  document.getElementById("confidence").textContent =
    `Confidence: ${data.confidence.toFixed(2)}%`;
  document.getElementById("note").textContent = data.note;

  const probabilities = document.getElementById("probabilities");
  probabilities.replaceChildren();

  data.all_probabilities.forEach((item) => {
    const row = document.createElement("div");
    row.className = "bar-row";

    const head = document.createElement("div");
    head.className = "bar-head";

    const name = document.createElement("span");
    name.textContent = item.class_name;

    const value = document.createElement("strong");
    value.textContent = `${item.confidence.toFixed(2)}%`;

    head.append(name, value);

    const bg = document.createElement("div");
    bg.className = "bar-bg";

    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${Math.max(0, Math.min(100, item.confidence))}%`;

    bg.appendChild(fill);
    row.append(head, bg);
    probabilities.appendChild(row);
  });

  resultBox.hidden = false;
}

// ===== Mode unggah =====
input.addEventListener("change", () => {
  const file = input.files[0];
  resultBox.hidden = true;
  statusText.textContent = "";

  if (!file) {
    preview.hidden = true;
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    statusText.textContent = "Pilih file JPG, PNG, atau WEBP.";
    input.value = "";
    preview.hidden = true;
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    statusText.textContent = "Ukuran gambar maksimal 8 MB.";
    input.value = "";
    preview.hidden = true;
    return;
  }

  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = input.files[0];
  if (!file) {
    statusText.textContent = "Pilih gambar terlebih dahulu.";
    return;
  }
  button.disabled = true;
  resultBox.hidden = true;
  await classify(file, file.name);
  button.disabled = false;
});

// ===== Mode kamera =====
async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    statusText.textContent =
      "Kamera tidak didukung. Gunakan HTTPS atau localhost, dan browser terbaru.";
    return;
  }

  stopCamera();
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    video.srcObject = stream;
    await video.play();

    videoPlaceholder.hidden = true;
    startCameraBtn.textContent = "Matikan kamera";
    switchCameraBtn.disabled = false;
    captureBtn.disabled = false;
    liveToggle.disabled = false;
    statusText.textContent = "Kamera aktif.";
  } catch (err) {
    const msg = {
      NotAllowedError: "Izin kamera ditolak. Izinkan akses kamera di browser.",
      NotFoundError: "Kamera tidak ditemukan pada perangkat ini.",
      NotReadableError: "Kamera sedang dipakai aplikasi lain."
    }[err.name] || `Gagal membuka kamera (${err.name}).`;
    statusText.textContent = msg;
  }
}

function stopCamera() {
  stopLive();
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  video.srcObject = null;
  videoPlaceholder.hidden = false;
  startCameraBtn.textContent = "Nyalakan kamera";
  switchCameraBtn.disabled = true;
  captureBtn.disabled = true;
  liveToggle.checked = false;
  liveToggle.disabled = true;
}

function grabFrame() {
  return new Promise((resolve) => {
    if (!video.videoWidth) return resolve(null);
    const maxW = 640; // perkecil agar upload cepat; model tetap di-resize ke 224x224 di server
    const scale = Math.min(1, maxW / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.85);
  });
}

async function captureAndClassify(quiet = false) {
  const blob = await grabFrame();
  if (!blob) {
    statusText.textContent = "Kamera belum siap.";
    return;
  }
  await classify(blob, "camera.jpg", { quiet });
}

function startLive() {
  stopLive();
  const loop = async () => {
    await captureAndClassify(true);
    if (liveToggle.checked) liveTimer = setTimeout(loop, 1500);
  };
  loop();
}

function stopLive() {
  clearTimeout(liveTimer);
  liveTimer = null;
}

startCameraBtn.addEventListener("click", () => {
  if (stream) {
    stopCamera();
    statusText.textContent = "Kamera dimatikan.";
  } else {
    startCamera();
  }
});

switchCameraBtn.addEventListener("click", () => {
  facingMode = facingMode === "environment" ? "user" : "environment";
  startCamera();
});

captureBtn.addEventListener("click", async () => {
  captureBtn.disabled = true;
  await captureAndClassify(false);
  captureBtn.disabled = !stream;
});

liveToggle.addEventListener("change", () => {
  if (liveToggle.checked) startLive();
  else {
    stopLive();
    statusText.textContent = "Mode live dihentikan.";
  }
});

// ===== Pindah tab =====
function setMode(mode) {
  const isCamera = mode === "camera";
  tabCamera.classList.toggle("active", isCamera);
  tabUpload.classList.toggle("active", !isCamera);
  cameraPanel.hidden = !isCamera;
  uploadPanel.hidden = isCamera;
  resultBox.hidden = true;
  statusText.textContent = "";
  if (!isCamera) stopCamera();
}

tabUpload.addEventListener("click", () => setMode("upload"));
tabCamera.addEventListener("click", () => setMode("camera"));

// Matikan kamera saat halaman ditutup/disembunyikan
document.addEventListener("visibilitychange", () => {
  if (document.hidden && stream) stopCamera();
});
window.addEventListener("beforeunload", stopCamera);
