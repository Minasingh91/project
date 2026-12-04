const startBtn = document.getElementById("start-btn");
const stopBtn = document.getElementById("stop-btn");
const statusText = document.getElementById("scan-status");
const resultBox = document.getElementById("result-box");
const resultText = document.getElementById("scan-result");
const copyBtn = document.getElementById("copy-btn");

let scanner = null;
let isStarting = false;
let isStopping = false;
let lastScannedCode = "";

function setStatus(message) {
  statusText.textContent = message;
}

function createScanner() {
  if (scanner) return scanner;

  const formats = [
    Html5QrcodeSupportedFormats.QR_CODE,
    Html5QrcodeSupportedFormats.EAN_13,
    Html5QrcodeSupportedFormats.EAN_8,
    Html5QrcodeSupportedFormats.CODE_128,
    Html5QrcodeSupportedFormats.CODE_39,
    Html5QrcodeSupportedFormats.UPC_A,
    Html5QrcodeSupportedFormats.UPC_E
  ];

  scanner = new Html5Qrcode("reader", {
    formatsToSupport: formats,
    verbose: false
  });

  return scanner;
}

async function stopCamera() {
  if (!scanner || isStopping) return;

  isStopping = true;
  stopBtn.disabled = true;

  try {
    if (scanner.isScanning) {
      await scanner.stop();
    }
    setStatus("Camera stopped.");
  } catch (error) {
    console.error("Camera stop error:", error);
    setStatus("Camera could not be stopped properly. Please try again.");
  } finally {
    isStopping = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
  }
}

async function startCamera() {
  if (isStarting || isStopping || scanner?.isScanning) return;

  if (typeof Html5Qrcode === "undefined") {
    setStatus("Scanner library could not load. Check your internet connection.");
    return;
  }

  isStarting = true;
  startBtn.disabled = true;
  resultBox.hidden = true;
  setStatus("Requesting camera permission...");

  try {
    const cameraScanner = createScanner();

    await cameraScanner.start(
      { facingMode: "environment" },
      {
        fps: 10,
        qrbox: { width: 250, height: 180 },
        aspectRatio: 1.0
      },
      async (decodedText) => {
        if (lastScannedCode || isStopping) return;

        lastScannedCode = decodedText;
        resultText.textContent = decodedText;
        resultBox.hidden = false;
        setStatus("Code scanned successfully!");

        await stopCamera();
        setStatus("Code scanned successfully. Camera stopped.");
      },
      () => {
        // Ignore normal frame-by-frame scan misses.
      }
    );

    stopBtn.disabled = false;
    setStatus("Camera active. Point it at the medicine code.");
  } catch (error) {
    console.error("Camera error:", error);

    setStatus(
      "Camera could not start. Allow camera permission and use HTTPS or localhost."
    );
    startBtn.disabled = false;
    stopBtn.disabled = true;
  } finally {
    isStarting = false;
  }
}

startBtn.addEventListener("click", startCamera);

stopBtn.addEventListener("click", stopCamera);

copyBtn.addEventListener("click", async () => {
  if (!lastScannedCode) return;

  try {
    await navigator.clipboard.writeText(lastScannedCode);
    setStatus("Scanned code copied.");
  } catch (error) {
    setStatus("Copy failed. Please select and copy the code manually.");
  }
});