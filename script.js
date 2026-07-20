/* ================= LOGIN ================= */

function protectPage(){
    if(localStorage.getItem("loggedIn") !== "true"){
        window.location.href="index.html";
    }
}

function navigateTo(page){
    window.location.href = page;
}

/* ================= REAL AI ANALYZE ================= */

async function analyzePosture(){

    const fileInput = document.getElementById("imageInput");
    const file = fileInput.files[0];

    if(!file){
        alert("⚠ Upload image first");
        return;
    }

    const btn = document.getElementById("analyzeBtn");
    const scanContainer = document.getElementById("scanContainer");
    const resultBox = document.getElementById("result");
    const progressBar = document.getElementById("progressBar");

    btn.innerText = "🤖  Analyzing...";
    btn.disabled = true;

    const imageURL = URL.createObjectURL(file);

    scanContainer.innerHTML = `
        <div class="scan-box">
            <img src="${imageURL}" class="scan-img">
            <div class="scan-overlay">
                <div class="scan-line"></div>
            </div>
        </div>
    `;

    progressBar.style.width = "0%";

    const img = new Image();
    img.src = imageURL;

    img.onload = async function(){

        const pose = new Pose({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
            }
        });

        pose.setOptions({
            modelComplexity: 1,
            smoothLandmarks: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        pose.onResults(results => {

            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");

            canvas.width = img.width;
            canvas.height = img.height;

            scanContainer.innerHTML = "";
            scanContainer.appendChild(canvas);

            ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

            if(!results.poseLandmarks){
                alert("❌ No body detected");
                btn.disabled = false;
                return;
            }

            const lm = results.poseLandmarks;

            function drawLine(a, b){
                ctx.beginPath();
                ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
                ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
                ctx.strokeStyle = "#00f5d4";
                ctx.lineWidth = 3;
                ctx.shadowBlur = 10;
                ctx.shadowColor = "#4cc9f0";
                ctx.stroke();
            }

            function drawPoint(p){
                ctx.beginPath();
                ctx.arc(p.x * canvas.width, p.y * canvas.height, 5, 0, 2*Math.PI);
                ctx.fillStyle = "#c77dff";
                ctx.fill();
            }

            const pairs = [
                [11,12],[11,13],[13,15],
                [12,14],[14,16],
                [11,23],[12,24],[23,24],
                [23,25],[25,27],[24,26],[26,28]
            ];

            pairs.forEach(([a,b]) => drawLine(lm[a], lm[b]));
            lm.forEach(p => drawPoint(p));

            /* ===== SCORE ===== */
            const leftShoulder = lm[11];
            const rightShoulder = lm[12];
            const leftHip = lm[23];
            const rightHip = lm[24];
            const nose = lm[0];

            let shoulderTilt = Math.abs(leftShoulder.y - rightShoulder.y) * 100;
            let hipTilt = Math.abs(leftHip.y - rightHip.y) * 100;
            let centerX = (leftShoulder.x + rightShoulder.x)/2;
            let neckOffset = Math.abs(nose.x - centerX) * 150;

            let penalty = shoulderTilt + hipTilt + neckOffset;
            let score = 100 - penalty;

            score = Math.max(60, Math.min(score, 100));
            score = Number(score.toFixed(2));

            /* ===== FEEDBACK ===== */
            let feedback = "";
            if(score > 95) feedback = "🔥 Perfect posture! Elite level!";
            else if(score > 90) feedback = "💪 Strong posture.";
            else if(score > 80) feedback = "⚠ Slight imbalance.";
            else feedback = "❌ Poor posture.";

            /* ===== SAVE ===== */
            localStorage.setItem("currentScore", score);
            localStorage.setItem("lastAnalysis", new Date());

            const exercises = generateExercises(score);
            localStorage.setItem("exercises", JSON.stringify(exercises));

            saveHistory(score);

            /* ===== UI ===== */
            resultBox.innerHTML = `
    <div class="completion fade-in result-card">

        <h2 class="gradient-score">${score}%</h2>
        <p>${feedback}</p>

        <!-- 🔥 CTA BUTTON -->
        <button onclick="navigateTo('exercise.html')" class="exercise-btn glow-btn">
            🚀 Start Exercises
        </button>

    </div>
`;

            progressBar.style.width = score + "%";

            btn.innerText = "⚡ Analyze Again";
            btn.disabled = false;
        });

        await pose.send({image: img});
    };
}

/* ================= EXERCISES ================= */
function generateExercises(score){

    function ex(name, reps, img, video){
        return {name, reps, img, video, done:false};
    }

    /* 🟣 ELITE (95+) */
    if(score >= 95){
        return [
            ex("Advanced Plank","60 sec","images/plank.jpg","https://youtu.be/pSHjTRCQxIw"),
            ex("Diamond Push-ups","15 reps","images/pushup.jpg","https://youtu.be/J0DnG1_S92I"),
            ex("Superman Hold","45 sec","images/superman.jpg","https://youtu.be/z6PJMT2y8GQ"),
            ex("Hollow Body Hold","40 sec","images/core.jpg","https://youtu.be/4xRpGgttca8"),
            ex("Pike Push-ups","12 reps","images/pike.jpg","https://youtu.be/qHQ_E-f5278")
        ];
    }

    /* 🔵 ADVANCED (90–94) */
    else if(score >= 90){
        return [
            ex("Plank","40 sec","images/plank.jpg","https://youtu.be/pSHjTRCQxIw"),
            ex("Push-ups","15 reps","images/pushup.jpg","https://youtu.be/IODxDxX7oi4"),
            ex("Superman Hold","30 sec","images/superman.jpg","https://youtu.be/z6PJMT2y8GQ"),
            ex("Wall Sit","40 sec","images/wallsit.jpg","https://youtu.be/-cdph8hv0O0"),
            ex("Bird Dog","12 reps","images/birddog.jpg","https://youtu.be/v7AYKMP6rOE")
        ];
    }

    /* 🟢 INTERMEDIATE (80–89) */
    else if(score >= 80){
        return [
            ex("Plank","30 sec","images/plank.jpg","https://youtu.be/pSHjTRCQxIw"),
            ex("Knee Push-ups","10 reps","images/pushup.jpg","https://youtu.be/jWxvty2KROs"),
            ex("Back Stretch","15 reps","images/back.jpg","https://youtu.be/v7AYKMP6rOE"),
            ex("Glute Bridge","12 reps","images/bridge.jpg","https://youtu.be/m2Zx-57cSok"),
            ex("Cat-Cow Stretch","10 reps","images/catcow.jpg","https://youtu.be/kqnua4rHVVA")
        ];
    }

    /* 🟡 BEGINNER (70–79) */
    else if(score >= 70){
        return [
            ex("Wall Plank","20 sec","images/plank.jpg","https://youtu.be/yv0r9n9L2J4"),
            ex("Arm Raises","15 reps","images/shoulder.jpg","https://youtu.be/9j2R7g7p9vA"),
            ex("Neck Stretch","10 reps","images/neck.jpg","https://youtu.be/2NOsE-VPpkE"),
            ex("Seated Twist","10 reps","images/twist.jpg","https://youtu.be/8bcPHWGQO44"),
            ex("Chest Opener","12 reps","images/chest.jpg","https://youtu.be/Fq4s7lW0V1A")
        ];
    }

    /* 🔴 LOW / RECOVERY (<70) */
    else{
        return [
            ex("Neck Stretch","10 reps","images/neck.jpg","https://youtu.be/2NOsE-VPpkE"),
            ex("Shoulder Rolls","15 reps","images/shoulder.jpg","https://youtu.be/9j2R7g7p9vA"),
            ex("Deep Breathing","5 min","images/breath.jpg","https://youtu.be/odADwWzHR24"),
            ex("Wall Posture Hold","20 sec","images/wall.jpg","https://youtu.be/RqcOCBb4arc"),
            ex("Chin Tucks","10 reps","images/chin.jpg","https://youtu.be/6C-wfV27bzI")
        ];
    }
}
/* ================= HISTORY ================= */

function saveHistory(score){
    let user = localStorage.getItem("currentUser") || "guest";
    let history = JSON.parse(localStorage.getItem("history_"+user)) || [];

    history.push({score:score, date:new Date().toLocaleDateString()});

    localStorage.setItem("history_"+user, JSON.stringify(history));
}

/* ================= EXERCISES LOAD ================= */

function loadExercises(){

    const container = document.getElementById("exerciseContainer");
    const message = document.getElementById("completionMessage");
    const scoreText = document.getElementById("currentScoreText");
    const levelText = document.getElementById("levelText");
    const tracker = document.getElementById("exerciseTracker");

    let exercises = JSON.parse(localStorage.getItem("exercises")) || [];
    let lastAnalysis = localStorage.getItem("lastAnalysis");
    let lastCompleted = localStorage.getItem("lastCompleted");
    let score = parseInt(localStorage.getItem("currentScore")) || 0;

    container.innerHTML = "";
    message.innerHTML = "";

    if(scoreText){
        scoreText.innerText = "🔥 Your Current Score: " + score + "%";
    }

    if(levelText){
        levelText.innerText = "🏆 Level: " + getLevel(score);
    }

    /* ===== START SCREEN ===== */
    if(!lastAnalysis || !score || score === 0){
        message.innerHTML = `
            <div class="start-journey fade-in">
                <div class="glass-card">
                    <h2 class="glow-text">🚀 Start Your Journey</h2>
                    <p class="sub-text">
                        Analyze your posture and unlock your personalized exercises
                    </p>
                    <button onclick="navigateTo('analyze.html')" class="start-btn">
                        ▶ Begin Analysis
                    </button>
                </div>
            </div>
        `;
        return;
    }

    /* ===== EXERCISES ===== */
    if(exercises.length > 0){

        let completed = 0;

        exercises.forEach((ex, index)=>{

            if(ex.done) completed++;

            container.innerHTML += `
            <div class="card glass-card fade-in">

                <!-- IMAGE -->
                <img src="${ex.img}" class="exercise-img">

                <h3>${ex.name}</h3>
                <p>${ex.reps}</p>

                <!-- BUTTON GROUP -->
                <div class="btn-group">

                    <!-- VIDEO BUTTON -->
                    ${ex.video ? `
                        <a href="${ex.video}" target="_blank">
                            <button class="btn neon-btn">▶ Watch</button>
                        </a>
                    ` : ""}

                    <!-- COMPLETE BUTTON -->
                    <button onclick="completeExercise(${index})" 
                            class="btn done-btn">
                        ${ex.done ? "✔ Exercise Completed" : "✅ Done"}
                    </button>

                </div>

            </div>`;
        });

        /* TRACKER */
        if(tracker){
            tracker.innerHTML = `🔥 ${completed}/${exercises.length} completed`;
        }

        /* ALL DONE */
        if(completed === exercises.length){
            let today = new Date().toDateString();
            let last = lastCompleted ? new Date(lastCompleted).toDateString() : null;

            if(today === last){
                message.innerHTML = `
                    <div class="completion glow-text">
                        🎉 Done for today!
                        Come back stronger Tomorrow!!
                    </div>
                `;
            } else {
                localStorage.setItem("lastCompleted", new Date());
            }
        }

        return;
    }

    message.innerHTML = `<h2>No exercises found</h2>`;
}
function completeExercise(index){

    let exercises = JSON.parse(localStorage.getItem("exercises")) || [];

    exercises[index].done = true;

    localStorage.setItem("exercises", JSON.stringify(exercises));

    loadExercises();
}

/* ================= SETTINGS ================= */

function toggleSettings(){
    const panel = document.getElementById("settingsPanel");
    panel.style.display = (panel.style.display === "block") ? "none" : "block";
}

function clearAllData(){

    localStorage.removeItem("history_" + (localStorage.getItem("currentUser") || "guest"));
    localStorage.removeItem("exercises");
    localStorage.removeItem("currentScore");
    localStorage.removeItem("lastAnalysis");
    localStorage.removeItem("lastCompleted");

    alert("History cleared!");
}

function logout(){
    localStorage.setItem("loggedIn","false");

    // 🔥 Prevent accidental auto-login state
    sessionStorage.clear();

    window.location.href = "index.html";
}
/* ================= LEVEL ================= */

function getLevel(score){
    if(score > 95) return "👑 Elite";
    if(score > 90) return "🔥 Pro";
    if(score > 80) return "💪 Intermediate";
    return "⚠ Beginner";
}
document.querySelectorAll(".nav-btn").forEach(btn=>{
    btn.addEventListener("click",function(e){

        // ❌ IGNORE logout button
        if(this.id === "logoutBtn") return;

        document.querySelectorAll(".nav-btn")
            .forEach(b=>b.classList.remove("active"));

        this.classList.add("active");
    });
});

let stream;

async function startCamera(){

    const video = document.getElementById("cameraPreview");

    try{
        stream = await navigator.mediaDevices.getUserMedia({ video: true });

        video.srcObject = stream;
        video.style.display = "block";

        startCountdown();

    }catch(err){
        alert("Camera access denied ❌");
    }
}

function startCountdown(){

    const countdownEl = document.getElementById("countdown");
    const overlay = document.getElementById("cameraOverlay");

    let time = 10;

    overlay.style.display = "block";
    countdownEl.innerText = time;

    const interval = setInterval(()=>{
        time--;
        countdownEl.innerText = time;

        if(time <= 0){
            clearInterval(interval);
            capturePhoto();
        }
    },1000);
}

function capturePhoto(){

    const video = document.getElementById("cameraPreview");

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL("image/png");

    stream.getTracks().forEach(track => track.stop());

    video.style.display = "none";
    document.getElementById("cameraOverlay").style.display = "none";

    fetch(imageData)
        .then(res => res.blob())
        .then(blob => {

            const file = new File([blob], "camera.png", { type: "image/png" });

            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);

            document.getElementById("imageInput").files = dataTransfer.files;

            document.getElementById("previewImage").src = imageData;
            document.getElementById("previewImage").style.display = "block";

            analyzePosture();
        });
}
function loadProgressChart(){

    let user = localStorage.getItem("currentUser") || "guest";
    let history = JSON.parse(localStorage.getItem("history_"+user)) || [];

    const container = document.getElementById("progressContainer");

    if(!container) return;

    if(history.length === 0){
    container.innerHTML = `
        <div style="text-align:center; color:white; padding:40px;">

            <h2 style="margin-bottom:10px;">
                📊 No Progress Yet
            </h2>

            <p style="margin-bottom:20px; opacity:0.8;">
                Please analyze your posture to start tracking your progress
            </p>

            <button 
                onclick="navigateTo('analyze.html')" 
                style="
                    padding:12px 25px;
                    border:none;
                    border-radius:25px;
                    background:linear-gradient(135deg,#00f5d4,#7209b7);
                    color:white;
                    font-size:15px;
                    cursor:pointer;
                "
            >
                ▶ Start Analysis
            </button>

        </div>
    `;
    return;
}

    let scores = history.map(h => Number(h.score));
    let labels = history.map((h,i)=> "Attempt " + (i+1));

    const width = 900;   // 🔥 BIGGER WIDTH
    const height = 400;  // 🔥 BIGGER HEIGHT
    const max = 100;

    const stepX = width / (scores.length - 1 || 1);

    let points = scores.map((s,i)=>{
        let x = i * stepX;
        let y = height - (s / max) * height;
        return `${x},${y}`;
    }).join(" ");

    /* ===== 📊 STATS ===== */
    let latest = scores[scores.length-1];
    let first = scores[0];
    let best = Math.max(...scores);
    let avg = (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1);

    let change = scores.length > 1 ? latest - scores[scores.length-2] : 0;
    let overall = latest - first;

    /* ===== 🔥 STREAK CALCULATION ===== */
    let streak = 1;
    for(let i = scores.length - 1; i > 0; i--){
        if(scores[i] > scores[i-1]){
            streak++;
        } else {
            break;
        }
    }

    /* ===== TREND ===== */
    let trendText = "";
    let trendColor = "";

    if(overall > 0){
        trendText = ` `;
        trendColor = " ";
    }
    else if(overall < 0){
        trendText = ` `;
        trendColor = "";
    }
    else{
        trendText = ` `;
        trendColor = "#ccc";
    }

    /* ===== LAST CHANGE ===== */
    let changeText = "";
    if(change > 0){
        changeText = `⬆ +${change}% from last`;
    }
    else if(change < 0){
        changeText = `⬇ ${change}% from last`;
    }
    else{
        changeText = `➖ No change from last`;
    }

    container.innerHTML = `
        <div style="width:100%; margin:auto; color:white; padding:20px;">

            <h1 style="text-align:center; margin-bottom:10px;">📈 Progress Graph</h1>

            <!-- 🔥 STATS -->
            <div style="
                display:flex; 
                justify-content:space-around; 
                margin-bottom:15px; 
                font-size:16px;
                flex-wrap:wrap;
                gap:10px;
            ">
                <span>🔥 Best: <b>${best}%</b></span>
                <span>📊 Avg: <b>${avg}%</b></span>
                <span>🎯 Latest: <b>${latest}%</b></span>
                <span style="color:#ffd60a;">⚡ Streak: <b>${streak}</b></span>
            </div>

            <!-- 📊 GRAPH -->
            <svg viewBox="0 0 ${width} ${height}" 
     style="width:100%; height:450px; background:rgba(255,255,255,0.05); border-radius:15px;">

    <!-- 🌈 GRADIENT -->
    <defs>
        <linearGradient id="barGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#00f5d4"/>
            <stop offset="100%" stop-color="#7209b7"/>
        </linearGradient>
    </defs>

    <!-- GRID -->
    ${[0,20,40,60,80,100].map(val=>{
        let y = height - (val/max)*height;
        return `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="rgba(255,255,255,0.15)" />`;
    }).join("")}

    <!-- 🔥 ANIMATED BARS -->
    ${scores.map((s,i)=>{
        let x = i * stepX;
        let y = height - (s / max) * height;

        let barWidth = 30;

        return `
            <rect 
                x="${x - barWidth/2}" 
                y="${height}" 
                width="${barWidth}" 
                height="0"
                fill="url(#barGradient)" 
                rx="6"
            >
                <animate 
                    attributeName="y" 
                    from="${height}" 
                    to="${y}" 
                    dur="0.6s" 
                    begin="${i * 0.1}s"
                    fill="freeze"
                />
                <animate 
                    attributeName="height" 
                    from="0" 
                    to="${height - y}" 
                    dur="0.6s" 
                    begin="${i * 0.1}s"
                    fill="freeze"
                />
            </rect>
        `;
    }).join("")}

    <!-- 🔥 LINE -->
    <polyline 
        points="${points}" 
        fill="none" 
        stroke="#ffffff" 
        stroke-width="3"
    />

    <!-- 🔥 POINTS + VALUES -->
    ${scores.map((s,i)=>{
        let x = i * stepX;
        let y = height - (s / max) * height;

        return `
            <circle cx="${x}" cy="${y}" r="7" fill="#fff" />

            <text 
                x="${x}" 
                y="${y - 14}" 
                text-anchor="middle" 
                fill="white" 
                font-size="13"
            >
                ${s}%
            </text>
        `;
    }).join("")}

</svg>

            <!-- X AXIS -->
            <div style="
                display:flex; 
                justify-content:space-between; 
                font-size:14px; 
                margin-top:8px;
            ">
                ${labels.map(l=>`<span>${l}</span>`).join("")}
            </div>

            <!-- CHANGE -->
            <div style="margin-top:18px; text-align:center; font-size:16px;">
                ${changeText}
            </div>

            <!-- TREND -->
            <div style="margin-top:10px; text-align:center; color:${trendColor}; font-size:18px; font-weight:bold;">
                ${trendText}
            </div>

        </div>
    `;
}