const form = document.getElementById("uploadForm");
const input = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const statusText = document.getElementById("status");
const button = document.getElementById("submitButton");
const resultBox = document.getElementById("result");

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

  const formData = new FormData();
  formData.append("file", file);

  button.disabled = true;
  statusText.textContent = "Sedang memproses gambar...";
  resultBox.hidden = true;

  try {
    const response = await fetch("/api/predict", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Terjadi kesalahan saat prediksi.");
    }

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
    statusText.textContent = "Prediksi selesai.";
  } catch (error) {
    statusText.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
