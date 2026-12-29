function onEvent(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
}
function setScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const target = document.getElementById(screenId);
  if (target) target.classList.add("active");
}
function getText(id) {
  const el = document.getElementById(id);
  if (!el) return "";
  return el.value !== undefined ? el.value : el.innerText;
}
function setText(id, text) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.tagName === "INPUT" || el.tagName === "SELECT") el.value = text;
  else el.innerText = text;
}
function appendItem(list, item) { list.push(item); }
function removeItem(list, index) { list.splice(index, 1); }

let _activeLoop = null;
function timedLoop(ms, fn) { _activeLoop = setInterval(fn, ms); }
function stopTimedLoop() { clearInterval(_activeLoop); }

function createRecord(table, record, callback) {
  const records = JSON.parse(localStorage.getItem(table) || "[]");
  records.push(record);
  localStorage.setItem(table, JSON.stringify(records));
  if (callback) callback(record);
}
function readRecords(table, query, callback) {
  const records = JSON.parse(localStorage.getItem(table) || "[]");
  const filtered = records.filter(r => Object.keys(query).every(k => r[k] === query[k]));
  if (callback) callback(filtered);
}

var currentUser = "";

// Initial login screen
onEvent("buttonSignUpScreen", "click", function() {
  setText("signUpError", "");
  setScreen("screenSignUp2");
});

// Sign up screen
onEvent("buttonLoginScreen", "click", function() {
  setText("loginError", "");
  setScreen("screenLogin1");
});

// Storing users data and then goes to welcome screen
onEvent("buttonCreateAccount", "click", function() {
  var newUser = {};
  newUser.username = getText("signUpUsernameInfo");
  newUser.password = getText("signUpPasswordInfo");

  if (newUser.username === "" || newUser.password === "") {
    setText("signUpError", "Username and Password cannot be left blank, please try again!");
    return;
  }

  createRecord("Users", newUser, function(record) {
    currentUser = record.username;
    setText("signUpUsernameInfo", "");
    setText("signUpPasswordInfo", "");
    setText("signUpError", "");
    setScreen("screenWelcome3");
  });
});

// Logging in and verifying before going into welcome screen
onEvent("buttonLoginWelcome", "click", function() {
  var usersUsername = getText("username");
  var usersPassword = getText("password");

  if (usersUsername === "" || usersPassword == "") {
    setText("loginError", "Username and password cannot be left blank, please try again!");
    return;
  }
  readRecords("Users", {username: usersUsername}, function(records) {
    if (records.length > 0) {
      var userVerified = records[0];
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
});

// Dashboard navigation
onEvent("buttonScheduleScreen", "click", function() { setScreen("screenSchedule4"); });
onEvent("buttonStudyScreen", "click", function() { setScreen("screenStudyBreaks5"); });
onEvent("buttonSelfCareScreen", "click", function() { showMenu(); setScreen("screenSelfCareSleep6"); });
onEvent("buttonLogout", "click", function() { setScreen("screenLogin1"); });

// Screen 4 - CLASS SCHEDULE
var classList = [];

onEvent("addClass", "click", function() {
  var className = getText("classInput");
  var day = getText("dayDropdown");
  var time = getText("timeDropdown");
  var classAlreadyScheduled = false;

  for (var i = 0; i < classList.length; i++) {
    if (classList[i].day == day && classList[i].time == time) {
      classAlreadyScheduled = true;
    }
  }

  if (className == "") {
    setText("scheduleMessage", "Please enter a class.");
  } else if (classAlreadyScheduled == true) {
    setText("scheduleMessage", "You already have a class scheduled at this day and time.");
  } else {
    var newClass = { name: className, day: day, time: time };
    appendItem(classList, newClass);
    displaySchedule();
    setText("classInput", "");
    setText("scheduleMessage", "Class added!");
  }
});

function displaySchedule() {
  var scheduleText = "";
  for (var i = 0; i < classList.length; i++) {
    scheduleText = scheduleText + (i + 1) + ". " + classList[i].day + " | " + classList[i].time + " | " + classList[i].name + "\n";
  }
  if (classList.length == 0) {
    scheduleText = "No classes scheduled.";
  }
  setText("scheduleOutput", scheduleText);
  updateDeleteDropdown();
}

function updateDeleteDropdown() {
  var dropdown = document.getElementById("deleteDropdown");
  if (!dropdown) return;
  dropdown.innerHTML = '<option value="Select class">Select class</option>';
  for (var i = 0; i < classList.length; i++) {
    var opt = document.createElement("option");
    opt.value = (i + 1) + ". " + classList[i].name;
    opt.innerText = (i + 1) + ". " + classList[i].name;
    dropdown.appendChild(opt);
  }
}

onEvent("deleteClass", "click", function() {
  var selectedClass = getText("deleteDropdown");
  if (selectedClass == "Select class") {
    setText("scheduleMessage", "Please select a class to delete.");
  } else {
    var classNumber = parseInt(selectedClass) - 1;
    removeItem(classList, classNumber);
    displaySchedule();
    setText("scheduleMessage", "Class deleted.");
  }
});

onEvent("buttonBack4", "click", function() { setScreen("screenWelcome3"); });
onEvent("buttonLogout4", "click", function() { setScreen("screenLogin1"); });
onEvent("buttonNext4", "click", function() { setScreen("screenStudyBreaks5"); });

// Screen 5 - STUDY TIMER
var secondsLeft = 0;
var breakSeconds = 0;
var completedMins = 0;
var timerRunning = false;
var timerPaused = false;
var onBreak = false;

onEvent("startSession", "click", function() {
  var task = getText("studyTask");
  var studyChoice = getText("studyTime");
  var breakChoice = getText("breakTime");

  if (task == "") {
    setText("timerOutput", "Enter a goal");
  } else if (timerRunning == false) {
    completedMins = getMinutes(studyChoice);
    secondsLeft = completedMins * 60;
    breakSeconds = getMinutes(breakChoice) * 60;
    timerRunning = true;
    timerPaused = false;
    onBreak = false;

    setText("startSession", "Studying");
    setText("pauseSession", "Pause");
    updateTimer();

    timedLoop(1000, function() {
      if (timerRunning == true && timerPaused == false) {
        secondsLeft = secondsLeft - 1;
        updateTimer();
        if (secondsLeft <= 0) {
          if (onBreak == false) {
            onBreak = true;
            secondsLeft = breakSeconds;
            createRecord("StudyProgress", { username: currentUser, minutes: completedMins });
            setText("startSession", "Break Time");
            updateTimer();
          } else {
            timerRunning = false;
            timerPaused = false;
            stopTimedLoop();
            setText("timerOutput", "Done!");
            setText("startSession", "Start Session");
            setText("pauseSession", "Pause");
          }
        }
      }
    });
  }
});

onEvent("pauseSession", "click", function() {
  if (timerRunning == true) {
    if (timerPaused == false) {
      timerPaused = true;
      setText("pauseSession", "Resume");
    } else {
      timerPaused = false;
      setText("pauseSession", "Pause");
    }
  }
});

onEvent("resetSession", "click", function() {
  timerRunning = false;
  timerPaused = false;
  onBreak = false;
  secondsLeft = 0;
  stopTimedLoop();
  setText("timerOutput", "00:00");
  setText("startSession", "Start Session");
  setText("pauseSession", "Pause");
});

function getMinutes(timeText) { return parseInt(timeText); }

function updateTimer() {
  var minutes = Math.floor(secondsLeft / 60);
  var seconds = secondsLeft % 60;
  if (seconds < 10) seconds = "0" + seconds;
  setText("timerOutput", minutes + ":" + seconds);
}

onEvent("buttonBack5", "click", function() {
  timerRunning = false; timerPaused = false; onBreak = false; secondsLeft = 0; stopTimedLoop();
  setText("timerOutput", "00:00"); setText("startSession", "Start Session"); setText("pauseSession", "Pause");
  setScreen("screenSchedule4");
});
onEvent("buttonLogout5", "click", function() {
  timerRunning = false; timerPaused = false; onBreak = false; secondsLeft = 0; stopTimedLoop();
  setText("timerOutput", "00:00"); setText("startSession", "Start Session"); setText("pauseSession", "Pause");
  setScreen("screenLogin1");
});
onEvent("buttonNext5", "click", function() {
  timerRunning = false; timerPaused = false; onBreak = false; secondsLeft = 0; stopTimedLoop();
  setText("timerOutput", "00:00"); setText("startSession", "Start Session"); setText("pauseSession", "Pause");
  showMenu(); setScreen("screenSelfCareSleep6");
});

// Screen 6 - SELFCARE
var icons = {
  drinkingWaterButton: "💧",
  sleepingButton: "😴",
  exerciseButton: "🏃",
  dayoffButton: "☀️"
};

var tips = {
  drinkingWaterButton: "Water Tips:\n- Drink a glass in the morning\n- Carry a water bottle\n- Add fruit for flavor",
  sleepingButton: "Sleep Tips:\n- Keep a consistent bedtime\n- Avoid screens before bed\n- Try a calming routine",
  exerciseButton: "Exercise Tips:\n- Stretch daily\n- Take short walks\n- Try quick home workouts",
  dayoffButton: "Day Off Tips:\n- Do something relaxing\n- Avoid schoolwork\n- Spend time outside"
};

function showMenu() {
  document.getElementById("selfcareMenu").classList.remove("hidden");
  document.getElementById("TextBox2Selfcare").classList.remove("hidden");
  document.getElementById("selfcareDetail").classList.add("hidden");
}

function showContent(buttonID) {
  document.getElementById("selfcareMenu").classList.add("hidden");
  document.getElementById("TextBox2Selfcare").classList.add("hidden");
  document.getElementById("selfcareDetail").classList.remove("hidden");
  setText("selfcareIcon", icons[buttonID]);
  setText("textBox1Selfcare", tips[buttonID]);
}

function addWellnessPoints(points) {
  createRecord("WellnessProgress", { username: currentUser, points: points });
}

onEvent("buttonBack6", "click", function() { showMenu(); });
onEvent("drinkingWaterButton", "click", function() { addWellnessPoints(5); showContent("drinkingWaterButton"); });
onEvent("sleepingButton", "click", function() { addWellnessPoints(5); showContent("sleepingButton"); });
onEvent("exerciseButton", "click", function() { addWellnessPoints(5); showContent("exerciseButton"); });
onEvent("dayoffButton", "click", function() { addWellnessPoints(5); showContent("dayoffButton"); });
onEvent("buttonLogout6", "click", function() { setScreen("screenLogin1"); });
onEvent("buttonNext6", "click", function() { loadProgress(); });

// Screen 7 - PROGRESS
function loadProgress() {
  readRecords("StudyProgress", { username: currentUser }, function(studyRecords) {
    var totalStudyMinutes = 0;
    for (var i = 0; i < studyRecords.length; i++) {
      totalStudyMinutes += Number(studyRecords[i].minutes);
    }

    readRecords("WellnessProgress", { username: currentUser }, function(wellnessRecords) {
      var wellnessPoints = 0;
      for (var j = 0; j < wellnessRecords.length; j++) {
        wellnessPoints += Number(wellnessRecords[j].points);
      }

      setText("labelStudyMinutes", totalStudyMinutes);
      setText("labelWellnessPoints", wellnessPoints);

      if (totalStudyMinutes >= 120 && wellnessPoints >= 35) {
        setText("labelStatusTitle", "Excellent Work!");
        setText("labelStatusMessage", "Keep balancing your study time and self-care.");
      } else if (totalStudyMinutes >= 60) {
        setText("labelStatusTitle", "Good Progress!");
        setText("labelStatusMessage", "You're building healthy habits. Keep it up!");
      } else {
        setText("labelStatusTitle", "Keep Going!");
        setText("labelStatusMessage", "Every study session and self-care activity counts.");
      }

      setScreen("screenMyProgress7");
    });
  });
}

onEvent("buttonProgressScreen", "click", function() { loadProgress(); });
onEvent("buttonBack7", "click", function() { showMenu(); setScreen("screenSelfCareSleep6"); });
onEvent("buttonLogout7", "click", function() { setScreen("screenLogin1"); });
