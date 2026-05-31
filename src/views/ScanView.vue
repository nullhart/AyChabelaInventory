<template>
  <v-container class="pa-4" style="max-width:520px;">
    <div class="text-h5 font-weight-bold mb-1">Scan Barcode</div>
    <div class="text-body-2 text-medium-emphasis mb-4">Point your rear camera at a product barcode</div>

    <!-- HTTPS required warning -->
    <v-alert
      v-if="httpsRequired"
      type="warning"
      variant="tonal"
      rounded="xl"
      class="mb-4"
      icon="mdi-lock-alert"
      title="HTTPS required for camera"
    >
      <div class="text-body-2 mt-1">
        Browsers only allow camera access on secure connections. Run the dev server with:
      </div>
      <div class="mt-2 text-caption" style="background:rgba(0,0,0,0.06);padding:8px 12px;border-radius:8px;font-family:monospace;">
        npm run dev
      </div>
      <div class="text-body-2 mt-2">
        Then open <strong>https://</strong> on your phone and accept the certificate warning.
      </div>
    </v-alert>

    <!-- Camera card -->
    <v-card v-if="!httpsRequired" rounded="xl" elevation="0" border class="mb-4 overflow-hidden">
      <div class="video-wrapper">
        <video ref="videoEl" autoplay muted playsinline class="video" />

        <div class="scan-overlay">
          <div class="scan-frame" :class="{ active: scanning }" />
        </div>

        <div v-if="error" class="cam-overlay">
          <v-icon size="48" color="error" class="mb-2">mdi-camera-off</v-icon>
          <div class="text-body-2 text-center px-4">{{ error }}</div>
        </div>

        <div v-if="detected" class="cam-overlay success-flash">
          <v-icon size="56" color="success">mdi-check-circle</v-icon>
        </div>
      </div>

      <v-card-text class="pt-3 pb-4">
        <div v-if="cameraActive" class="d-flex align-center justify-center ga-2">
          <span class="pulse-dot" />
          <span class="text-body-2 font-weight-medium" style="color: rgb(var(--v-theme-success))">
            {{ engineLabel }} — scanning...
          </span>
        </div>

        <div v-if="!cameraActive && !error" class="text-center">
          <v-btn color="secondary" variant="elevated" prepend-icon="mdi-camera" @click="startCamera" block>
            Start Camera
          </v-btn>
        </div>

        <div v-if="error" class="text-center">
          <v-btn color="secondary" variant="tonal" prepend-icon="mdi-refresh" @click="startCamera" block>
            Retry
          </v-btn>
        </div>

        <div v-if="lastSeen" class="text-center text-caption text-medium-emphasis mt-2">
          Last read: <strong>{{ lastSeen }}</strong>
        </div>
      </v-card-text>
    </v-card>

    <!-- Manual entry -->
    <v-card rounded="xl" elevation="0" border>
      <v-card-text>
        <div class="text-body-2 font-weight-medium text-medium-emphasis mb-3 text-center">
          — or enter barcode manually —
        </div>
        <div class="d-flex ga-2">
          <v-text-field
            v-model="manualBarcode"
            label="Barcode number"
            prepend-inner-icon="mdi-barcode"
            hide-details
            @keyup.enter="lookupManual"
          />
          <v-btn
            color="secondary"
            variant="elevated"
            height="48"
            min-width="64"
            icon="mdi-arrow-right"
            @click="lookupManual"
          />
        </div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useInventoryStore } from '../stores/inventory'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType, NotFoundException } from '@zxing/library'

const router = useRouter()
const store = useInventoryStore()

const videoEl = ref(null)
const cameraActive = ref(false)
const scanning = ref(false)
const error = ref('')
const detected = ref(false)
const manualBarcode = ref('')
const lastSeen = ref('')
const httpsRequired = ref(false)
const engineLabel = ref('Camera active')

let stream = null
let nativeDetector = null
let rafId = null
let zxingControls = null

// ── helpers ──────────────────────────────────────────────────────────────────

function checkHttpsAvailable() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    httpsRequired.value = true
    return false
  }
  return true
}

async function openCamera() {
  stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: 'environment',
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
  })
  videoEl.value.srcObject = stream
  await new Promise((resolve) => {
    videoEl.value.onloadedmetadata = resolve
  })
  videoEl.value.play()
}

// ── native BarcodeDetector (Chrome Android) ───────────────────────────────

async function startNativeDetector() {
  let supported = []
  try {
    supported = await BarcodeDetector.getSupportedFormats()
  } catch {
    supported = []
  }
  const want = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'qr_code', 'data_matrix']
  const formats = want.filter(f => supported.includes(f))
  nativeDetector = new BarcodeDetector({ formats: formats.length ? formats : want })

  await openCamera()
  cameraActive.value = true
  scanning.value = true
  engineLabel.value = 'Camera active'
  scheduleNativeScan()
}

function scheduleNativeScan() {
  rafId = requestAnimationFrame(async () => {
    if (!cameraActive.value) return
    try {
      if (videoEl.value.readyState >= 2) {
        const results = await nativeDetector.detect(videoEl.value)
        if (results.length > 0) {
          handleBarcode(results[0].rawValue)
          return
        }
      }
    } catch {
      // video frame not ready yet — keep looping
    }
    scheduleNativeScan()
  })
}

// ── ZXing fallback ────────────────────────────────────────────────────────

async function startZxing() {
  const hints = new Map()
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.CODE_93,
    BarcodeFormat.QR_CODE,
    BarcodeFormat.DATA_MATRIX,
  ])
  hints.set(DecodeHintType.TRY_HARDER, true)

  const reader = new BrowserMultiFormatReader(hints)

  try {
    zxingControls = await reader.decodeFromConstraints(
      { video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } },
      videoEl.value,
      (result, err) => {
        if (result) handleBarcode(result.getText())
        if (err && !(err instanceof NotFoundException)) {
          console.warn('[ZXing]', err)
        }
      }
    )
    cameraActive.value = true
    scanning.value = true
    engineLabel.value = 'Camera active'
  } catch (e) {
    if (e.name === 'OverconstrainedError') {
      zxingControls = await reader.decodeFromConstraints(
        { video: true },
        videoEl.value,
        (result) => { if (result) handleBarcode(result.getText()) }
      )
      cameraActive.value = true
      scanning.value = true
    } else {
      throw e
    }
  }
}

// ── main start ────────────────────────────────────────────────────────────

async function startCamera() {
  if (!checkHttpsAvailable()) return
  error.value = ''
  detected.value = false

  try {
    if ('BarcodeDetector' in window) {
      await startNativeDetector()
    } else {
      await startZxing()
    }
  } catch (e) {
    console.error('[Scanner]', e)
    if (e.name === 'NotAllowedError') {
      error.value = 'Camera permission denied. Tap the lock icon in your browser address bar to allow camera access, then retry.'
    } else if (e.name === 'NotFoundError') {
      error.value = 'No camera found on this device.'
    } else {
      error.value = 'Could not start camera: ' + e.message
    }
  }
}

// ── barcode result ────────────────────────────────────────────────────────

let lastBarcode = ''
let lastTime = 0

function handleBarcode(barcode) {
  const now = Date.now()
  lastSeen.value = barcode
  if (barcode === lastBarcode && now - lastTime < 2000) return
  lastBarcode = barcode
  lastTime = now

  detected.value = true
  stopCamera()

  setTimeout(() => {
    const item = store.getByBarcode(barcode)
    router.push(item ? '/item/' + item.id : '/add/' + encodeURIComponent(barcode))
  }, 500)
}

function lookupManual() {
  const b = manualBarcode.value.trim()
  if (b) handleBarcode(b)
}

// ── cleanup ───────────────────────────────────────────────────────────────

function stopCamera() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null }
  if (zxingControls) { zxingControls.stop(); zxingControls = null }
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null }
  cameraActive.value = false
  scanning.value = false
}

onMounted(() => { if (checkHttpsAvailable()) startCamera() })
onUnmounted(() => stopCamera())
</script>

<style scoped>
.video-wrapper {
  position: relative;
  background: #000;
  aspect-ratio: 4/3;
}
.video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.scan-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.scan-frame {
  width: 68%;
  height: 42%;
  border: 2.5px solid rgba(255,255,255,0.55);
  border-radius: 10px;
  box-shadow: 0 0 0 4000px rgba(0,0,0,0.32);
  transition: border-color 0.2s;
}
.scan-frame.active {
  border-color: #66BB6A;
  box-shadow: 0 0 0 4000px rgba(0,0,0,0.35), 0 0 12px 2px rgba(102,187,106,0.5);
}
.cam-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.60);
  color: #fff;
}
.success-flash {
  background: rgba(102,187,106,0.25);
}
.pulse-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgb(var(--v-theme-success));
  animation: pulse 1.3s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}
</style>
