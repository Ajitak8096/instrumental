// ==========================
// Authentication Check
// ==========================
if (window.location.pathname.endsWith("app.html")) {
  fetch('/check-auth', { credentials: 'include' })
    .then(res => res.json())
    .then(data => {
      if (!data.authenticated) {
        window.location.href = '/';
      }
    });
}

// ==========================
// Logout Button
// ==========================
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.onclick = async () => {
    await fetch('/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/';
  };
}

// ==========================
// API Base URL
// ==========================
const API_BASE_URL = 'http://localhost:8000';
let wavesurfer;
let selectedStemUrl = null;
let recordingBlob = null;

// ==========================
// Initialize WaveSurfer
// ==========================
wavesurfer = WaveSurfer.create({
  container: '#waveform',
  waveColor: '#ffffff',
  progressColor: '#4f46e5',
  cursorColor: '#ffffff',
  height: 100,
  normalize: true
});

function loadWaveform(url) {
  wavesurfer.load(url);
}

// ==========================
// Device Selection
// ==========================
const micSelect = document.getElementById('micSelect');
const speakerSelect = document.getElementById('speakerSelect');

async function populateDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  micSelect.innerHTML = '';
  speakerSelect.innerHTML = '';

  devices.forEach(device => {
    const option = document.createElement('option');
    option.value = device.deviceId || '';
    option.text = device.label || `${device.kind} ${micSelect.length + 1}`;

    if (device.kind === 'audioinput') {
      micSelect.appendChild(option);
    } else if (device.kind === 'audiooutput') {
      speakerSelect.appendChild(option);
    }
  });
}

navigator.mediaDevices.getUserMedia({ audio: true }).then(populateDevices);

// ==========================
// Upload
// ==========================
const uploadBtn = document.getElementById('uploadBtn');
const songFileInput = document.getElementById('songFile');

uploadBtn.onclick = async () => {
  const file = songFileInput.files[0];
  if (!file) return alert('Choose a file first');
  const fd = new FormData();
  fd.append('file', file);
  try {
    const res = await fetch(API_BASE_URL + '/upload', { method: 'POST', body: fd });
    alert(res.ok ? 'Upload complete — call Separate' : 'Upload failed');
  } catch (err) {
    alert('Error uploading: ' + err.message);
  }
};

// ==========================
// Separate
// ==========================
const separateBtn = document.getElementById('separateBtn');
separateBtn.onclick = async () => {
  try {
    const res = await fetch(API_BASE_URL + '/separate', { method: 'POST' });
    if (!res.ok) return alert('Separation failed');
    const data = await res.json();
    const stems = data.stems || [];
    const stemsListDiv = document.getElementById('stemsList');
    stemsListDiv.innerHTML = '';
    stems.forEach(stem => {
      const div = document.createElement('div');
      div.textContent = stem.name;

      const selectBtn = document.createElement('button');
      selectBtn.textContent = 'Select';
      selectBtn.onclick = () => { selectedStemUrl = stem.url; loadWaveform(stem.url); };

      const previewBtn = document.createElement('button');
      previewBtn.textContent = 'Preview';
      previewBtn.onclick = () => loadWaveform(stem.url);

      div.appendChild(selectBtn);
      div.appendChild(previewBtn);
      stemsListDiv.appendChild(div);
    });
  } catch (err) {
    alert('Error separating: ' + err.message);
  }
};

// ==========================
// Recording
// ==========================
const recordBtn = document.getElementById('recordBtn');
const recordingAudio = document.getElementById('recordingAudio');
let isRecording = false;
let mediaRecorder;
let chunks = [];

recordBtn.onclick = async () => {
  try {
    if (!isRecording) {
      const constraints = { audio: { deviceId: micSelect.value ? { exact: micSelect.value } : undefined } };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      mediaRecorder = new MediaRecorder(stream);
      chunks = [];
      mediaRecorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.onstop = () => {
        recordingBlob = new Blob(chunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(recordingBlob);
        recordingAudio.src = url;

        // Set selected speaker
        if (speakerSelect.value && typeof recordingAudio.setSinkId === 'function') {
          recordingAudio.setSinkId(speakerSelect.value).catch(err => {
            console.warn('Error setting output device:', err);
          });
        }

        loadWaveform(url);
      };

      mediaRecorder.start();
      recordBtn.textContent = 'Stop Recording';
      isRecording = true;
    } else {
      mediaRecorder.stop();
      recordBtn.textContent = 'Start Recording';
      isRecording = false;
    }
  } catch (err) {
    alert('Error accessing microphone: ' + err.message);
  }
};

// ==========================
// Waveform Controls
// ==========================
document.getElementById('playPauseBtn').onclick = () => {
  if (wavesurfer) wavesurfer.playPause();
};

document.getElementById('stopBtn').onclick = () => {
  if (wavesurfer) wavesurfer.stop();
};

document.getElementById('resetZoomBtn').onclick = () => {
  if (wavesurfer) wavesurfer.zoom(0);
};

// ==========================
// Apply Tone
// ==========================
const applyToneBtn = document.getElementById('applyToneBtn');
const downloadLink = document.getElementById('downloadLink');

applyToneBtn.onclick = async () => {
  if (!selectedStemUrl) return alert('Select a stem first');
  if (!recordingBlob) return alert('Record audio first');
  const fd = new FormData();
  fd.append('source_stem_url', selectedStemUrl);
  fd.append('user_audio', recordingBlob, 'recording.webm');
  try {
    const res = await fetch(API_BASE_URL + '/apply_tone', { method: 'POST', body: fd });
    if (!res.ok) return alert('Apply tone failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    loadWaveform(url);
    downloadLink.href = url;
    downloadLink.style.display = 'inline-block';
  } catch (err) {
    alert('Error applying tone: ' + err.message);
  }
};
