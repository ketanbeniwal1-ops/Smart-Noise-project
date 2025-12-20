// ---------- CLASSES ----------
const classSelect = document.getElementById("classSelect");
const ttClass = document.getElementById("ttClass");

for (let i = 1; i <= 12; i++) {
  classSelect.innerHTML += `<option>Class ${i}</option>`;
  ttClass.innerHTML += `<option>Class ${i}</option>`;
}

// ---------- ADMIN ----------
let ADMIN_PASS = localStorage.getItem("adminPass") || "euroschool@13579";

// Timetable structure:
// timetable[class][day] = [ [startMin, endMin, subject], ... ]
let timetable = JSON.parse(localStorage.getItem("timetable") || "{}");

// ---------- ELEMENTS ----------
const noiseValue = document.getElementById("noiseValue");
const statusText = document.getElementById("status");
const currentPeriodText = document.getElementById("currentPeriod");
const todayText = document.getElementById("today");
const tableBody = document.getElementById("dataTable");
const lectureAvgText = document.getElementById("lectureAvg");
const peakText = document.getElementById("peak");

// ---------- AUDIO ----------
let audioContext, analyser, mic, dataArray;
let running = false;
let sum15 = 0, count15 = 0;
let lectureSum = 0, lectureCount = 0;
let peak = 0;

// ---------- TIME ----------
function isSchoolTime() {
  const h = new Date().getHours();
  return h >= 8 && h < 17;
}

function getDay() {
  return ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()];
}

todayText.innerText = getDay();

// ---------- PERIOD ----------
function getCurrentPeriod() {
  const cls = classSelect.value;
  const day = getDay();
  if (!timetable[cls] || !timetable[cls][day]) return "No Period";

  const now = new Date();
  const mins = now.getHours()*60 + now.getMinutes();

  for (let p of timetable[cls][day]) {
    if (mins >= p[0] && mins <= p[1]) return p[2];
  }
  return "Break / Free";
}

// ---------- START ----------
document.getElementById("startBtn").onclick = async () => {
  if (!isSchoolTime()) {
    alert("Works only between 8 AM – 5:00 PM");
    return;
  }

  audioContext = new AudioContext();
  const stream = await navigator.mediaDevices.getUserMedia({audio:true});
  mic = audioContext.createMediaStreamSource(stream);
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  dataArray = new Uint8Array(analyser.frequencyBinCount);
  mic.connect(analyser);

  running = true;
  setInterval(log60Sec, 60000);
  listen();
};

// ---------- STOP ----------
document.getElementById("stopBtn").onclick = () => running = false;

// ---------- LISTEN ----------
function listen() {
  if (!running) return;

  analyser.getByteFrequencyData(dataArray);
  const avg = dataArray.reduce((a,b)=>a+b,0)/dataArray.length;

  noiseValue.innerText = Math.round(avg);
  sum15 += avg; count15++;
  lectureSum += avg; lectureCount++;

  if (avg > peak) peak = Math.round(avg);
  peakText.innerText = peak;

  currentPeriodText.innerText = getCurrentPeriod();
  lectureAvgText.innerText = Math.round(lectureSum / lectureCount);

  statusText.innerText = avg > 40 ? "🔴 Noisy" : "🟢 Calm";
  requestAnimationFrame(listen);
}

// ---------- 15 SECOND LOG ----------
function log15Sec() {
  if (!count15) return;
  const avg = Math.round(sum15 / count15);
  tableBody.innerHTML += `<tr><td>${new Date().toLocaleTimeString()}</td><td>${avg}</td></tr>`;
  sum15 = count15 = 0;
}

// ---------- ADMIN LOGIN ----------
document.getElementById("adminLogin").onclick = () => {
  const p = prompt("Enter Admin Password");
  if (p === ADMIN_PASS)
    document.getElementById("adminPanel").style.display = "block";
  else alert("Wrong password");
};

document.getElementById("changePass").onclick = () => {
  ADMIN_PASS = document.getElementById("newPass").value;
  localStorage.setItem("adminPass", ADMIN_PASS);
  alert("Password Updated");
};

// ---------- SAVE TIMETABLE ----------
document.getElementById("saveTT").onclick = () => {
  const cls = ttClass.value;
  const day = document.getElementById("ttDay").value;
  const lines = document.getElementById("timetableInput").value.split("\n");

  timetable[cls] = timetable[cls] || {};
  timetable[cls][day] = lines.map(l => {
    const [time, subject] = l.split(" ");
    const [s,e] = time.split("-");
    return [toMin(s), toMin(e), subject || "Period"];
  });

  localStorage.setItem("timetable", JSON.stringify(timetable));
  alert(`Timetable saved for ${cls} (${day})`);
};

function toMin(t){
  const [h,m]=t.split(":");
  return (+h*60 + +m);
}

// ---------- DOWNLOAD ----------
document.getElementById("download").onclick = () => {
  let csv = "Time,Avg dB\n";
  document.querySelectorAll("#dataTable tr").forEach(r=>{
    csv += r.children[0].innerText+","+r.children[1].innerText+"\n";
  });

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv]));
  a.download = "noise_report.csv";
  a.click();
};

// ---------- MODE ----------
document.getElementById("modeBtn").onclick =
()=>document.body.classList.toggle("dark");

// ---------- MOUSE EFFECT ----------
const bg = document.getElementById("mouse-bg");
document.addEventListener("mousemove",e=>{
  bg.style.left=e.clientX+"px";
  bg.style.top=e.clientY+"px";
});

