// Global Variables
let currentUser = "";
let classList = [];

// Helper functions
function setScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
}

function getText(id) {
  const el = document.getElementById(id);
  return el.value !== undefined ? el.value : el.innerText;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el.tagName === "INPUT" || el.tagName === "SELECT") {
    el.value = text;
  } else {
    el.innerText = text;
  }
}

function getRecords(key) {
  return JSON.parse(localStorage.getItem(key) || "[]");
}

function saveRecord(key, record) {
  const records = getRecords(key);
  records.push(record);
  localStorage.setItem(key, JSON.stringify(records));
}

// ==========================================
// SCREEN 1 & 2: AUTHENTICATION
// ==========================================
document.getElementById("buttonSignUpScreen").addEventListener("click", () => {
  setText("signUpError", "");
  setScreen("screenSignUp2");
});

document.getElementById("buttonLoginScreen").addEventListener("click", () => {
  setText("loginError", "");
  setScreen("screenLogin1");
});

document.getElementById("buttonCreateAccount").addEventListener("click", () => {
  const username = getText("signUpUsernameInfo").trim();
  const password = getText("signUpPasswordInfo").trim();

  if (username === "" || password === "") {
    setText("signUpError", "Username and Password cannot be left blank, please try again!");
    return;
  }

  saveRecord("Users", { username, password });
  currentUser = username;

  setText("signUpUsernameInfo", "");
  setText("signUpPasswordInfo", "");
  setText("signUpError", "");
  setScreen("screenWelcome3");
});

document.getElementById("buttonLoginWelcome").addEventListener("click", () => {
  const usersUsername = getText("username").trim();
  const usersPassword = getText("password").trim();

  if (usersUsername === "" || usersPassword === "") {
    setText("loginError", "Username and password cannot be left blank, please try again!");
    return;
  }

  const users = getRecords("Users");
  const userVerified = users.find(u => u.username === usersUsername);

  if (userVerified) {
    if (usersPassword === userVerified.password) {
      currentUser = userVerified.username;
      setText("username", "");
      setText("password", "");
      setText("loginError", "");
      setScreen("screenWelcome3");
    } else {
      setText("loginError", "Login failed, please try again!");
    }
  } else {
    setText("loginError", "Username not found, Please try again!");
  }
});

// ==========================================
// SCREEN 3: DASHBOARD NAVIGATION
// ==========================================
document.getElementById("buttonScheduleScreen").addEventListener("click", () => setScreen("screenSchedule4"));
document.getElementById("buttonStudyScreen").addEventListener("click", () => setScreen("screenStudyBreaks5"));
document.getElementById("buttonSelfCareScreen").addEventListener("click", () => {
  showMenu();
  setScreen("screenSelfCareSleep6");
});
document.getElementById("buttonProgressScreen").addEventListener("click", loadProgressScreen);
document.getElementById("buttonLogout").addEventListener("click", () => setScreen("screenLogin1"));

// ==========================================
// SCREEN 4: CLASS SCHEDULE
// ==========================================
document.getElementById("addClass").addEventListener("click", () => {
  const className = getText("classInput").trim();
  const day = getText("dayDropdown");
  const time = getText("timeDropdown");
  const classAlreadyScheduled = classList.some(c => c.day === day && c.time === time);

  if (className === "") {
    setText("scheduleMessage", "Please enter a class.");
  } else if (classAlreadyScheduled) {
    setText("scheduleMessage", "You already have a class scheduled at this day and time.");
  } else {
    classList.push({ name: className, day, time });
    displaySchedule();
    setText("classInput", "");
    setText("scheduleMessage", "Class added!");
  }
});

function displaySchedule() {
  if (classList.length === 0) {
    setText("scheduleOutput", "No classes scheduled.");
  } else {
    const scheduleText = classList
      .map((c, i) => `${i + 1}. ${c.day} | ${c.time} | ${c.name}`)
      .join("\n");
    setText("scheduleOutput", scheduleText);
  }
  updateDeleteDropdown();
}

function updateDeleteDropdown() {
  const dropdown = document.getElementById("deleteDropdown");
  dropdown.innerHTML = '<option value="Select class">Select class</option>';
  classList.forEach((c, i) => {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = `${i + 1}. ${c.name}`;
    dropdown.appendChild(opt);
  });
}

document.getElementById("deleteClass").addEventListener("click", () => {
  const selectedClass = getText("deleteDropdown");
  if (selectedClass === "Select class") {
    setText("scheduleMessage", "Please select a class to delete.");
  } else {
    classList.splice(parseInt(selectedClass), 1);
    displaySchedule();
    setText("scheduleMessage", "Class deleted.");
  }
});

document.getElementById("buttonBack4").addEventListener("click", () => setScreen("screenWelcome3"));
document.getElementById("buttonLogout4").addEventListener("click", () => setScreen("screenLogin1"));
document.getElementById("buttonNext4").addEventListener("click", () => setScreen("screenStudyBreaks5"));

// ==========================================
// SCREEN 5: STUDY TIMER
// ==========================================
let secondsLeft = 0;
let breakSeconds = 0;
let completedStudyMins = 0;
let timerRunning = false;
let timerPaused = false;
let onBreak = false;
let timerInterval = null;

function resetTimerState() {
  timerRunning = false;
  timerPaused = false;
  onBreak = false;
  secondsLeft = 0;
  clearInterval(timerInterval);
  setText("timerOutput", "00:00");
  setText("startSession", "Start Session");
  setText("pauseSession", "Pause");
}

function updateTimer() {
  const minutes = Math.floor(secondsLeft / 60);
  let seconds = secondsLeft % 60;
  if (seconds < 10) seconds = "0" + seconds;
  setText("timerOutput", `${minutes}:${seconds}`);
}

document.getElementById("startSession").addEventListener("click", () => {
  const task = getText("studyTask").trim();
  const studyChoice = parseInt(getText("studyTime"));
  const breakChoice = parseInt(getText("breakTime"));

  if (task === "") {
    setText("timerOutput", "Enter a goal");
    return;
  }

  if (!timerRunning) {
    completedStudyMins = studyChoice;
    secondsLeft = studyChoice * 60;
    breakSeconds = breakChoice * 60;
    timerRunning = true;
    timerPaused = false;
    onBreak = false;

    setText("startSession", "Studying...");
    setText("pauseSession", "Pause");
    updateTimer();

    timerInterval = setInterval(() => {
      if (timerRunning && !timerPaused) {
        secondsLeft--;
        updateTimer();

        if (secondsLeft <= 0) {
          if (!onBreak) {
            onBreak = true;
            secondsLeft = breakSeconds;
            saveRecord("StudyProgress", { username: currentUser, minutes: completedStudyMins });
            setText("startSession", "Break Time");
            updateTimer();
          } else {
            resetTimerState();
            setText("timerOutput", "Done!");
          }
        }
      }
    }, 1000);
  }
});

document.getElementById("pauseSession").addEventListener("click", () => {
  if (timerRunning) {
    timerPaused = !timerPaused;
    setText("pauseSession", timerPaused ? "Resume" : "Pause");
  }
});

document.getElementById("resetSession").addEventListener("click", resetTimerState);
document.getElementById("buttonBack5").addEventListener("click", () => { resetTimerState(); setScreen("screenSchedule4"); });
document.getElementById("buttonLogout5").addEventListener("click", () => { resetTimerState(); setScreen("screenLogin1"); });
document.getElementById("buttonNext5").addEventListener("click", () => { resetTimerState(); showMenu(); setScreen("screenSelfCareSleep6"); });

// ==========================================
// SCREEN 6: SELF-CARE
// ==========================================
const tips = {
  drinkingWaterButton: {
    icon: "💧",
    text: "Water Tips:\n- Drink a glass in the morning\n- Carry a water bottle\n- Add fruit for flavor"
  },
  sleepingButton: {
    icon: "😴",
    text: "Sleep Tips:\n- Keep a consistent bedtime\n- Avoid screens before bed\n- Try a calming routine"
  },
  exerciseButton: {
    icon: "🏃",
    text: "Exercise Tips:\n- Stretch daily\n- Take short walks\n- Try quick home workouts"
  },
  dayoffButton: {
    icon: "☀️",
    text: "Day Off Tips:\n- Do something relaxing\n- Avoid schoolwork\n- Spend time outside"
  }
};

function showMenu() {
  document.getElementById("selfcareMenu").classList.remove("hidden");
  document.getElementById("TextBox2Selfcare").classList.remove("hidden");
  document.getElementById("selfcareDetail").classList.add("hidden");
}

function showContent(buttonId) {
  document.getElementById("selfcareMenu").classList.add("hidden");
  document.getElementById("TextBox2Selfcare").classList.add("hidden");
  document.getElementById("selfcareDetail").classList.remove("hidden");

  setText("selfcareIcon", tips[buttonId].icon);
  setText("textBox1Selfcare", tips[buttonId].text);
}

function addWellnessPoints(points) {
  saveRecord("WellnessProgress", { username: currentUser, points });
}

Object.keys(tips).forEach(btnId => {
  document.getElementById(btnId).addEventListener("click", () => {
    addWellnessPoints(5);
    showContent(btnId);
  });
});

document.getElementById("buttonBack6").addEventListener("click", showMenu);
document.getElementById("buttonLogout6").addEventListener("click", () => setScreen("screenLogin1"));
document.getElementById("buttonNext6").addEventListener("click", loadProgressScreen);

    <!-- SCREEN 7: MY PROGRESS -->
    <section id="screenMyProgress7" class="screen">
      <h2>My Progress</h2>
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-label">Study Minutes</span>
          <span id="labelStudyMinutes" class="stat-value">0</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Wellness Points</span>
          <span id="labelWellnessPoints" class="stat-value">0</span>
        </div>
      </div>

      <div class="output-box status-box">
        <h3 id="labelStatusTitle">Keep Going!</h3>
        <p id="labelStatusMessage">Every study session and self-care activity counts.</p>
      </div>

      <div class="nav-bar">
        <button id="buttonBack7" class="btn-secondary">← Self-Care</button>
        <button id="buttonLogout7" class="btn-danger">Log Out</button>
      </div>
    </section>
