#!/usr/bin/env bash
# curl tests for every endpoint. Start the app first (npm run dev), then run:
#   bash scripts/test-api.sh
# Use a local database: the script creates throwaway accounts.
set -u
B=${BASE_URL:-http://localhost:3001}/api
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
A="$TMP/a.jar"
O="$TMP/other.jar"
PASS=0
FAIL=0

# Local dates, offset in days from today
day() { node -e "const d=new Date();d.setDate(d.getDate()+($1));console.log(d.toLocaleDateString('en-CA'))"; }
TODAY=$(day 0)
RUN="$(date +%s)$RANDOM"
EMAIL="test-$RUN@tempo.test"
PW="testpass123"

# req "label" expected_status [curl args...]
req() {
  local label=$1 want=$2
  shift 2
  local got
  got=$(curl -s -o "$TMP/body" -w '%{http_code}' -H 'Content-Type: application/json' "$@")
  if [ "$got" = "$want" ]; then
    PASS=$((PASS + 1)); echo "ok   $want  $label"
  else
    FAIL=$((FAIL + 1)); echo "FAIL $label (wanted $want, got $got): $(cat "$TMP/body")"
  fi
}

# body "expression using b" : evaluates against the last JSON response
body() { node -e "const b=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log($1)" < "$TMP/body"; }

# expect "label" "javascript condition using b"
expect() {
  if [ "$(body "!!($2)")" = "true" ]; then
    PASS=$((PASS + 1)); echo "ok        $1"
  else
    FAIL=$((FAIL + 1)); echo "FAIL $1: $(cat "$TMP/body")"
  fi
}

echo '== health and unknown routes'
req 'GET /health' 200 "$B/health"
req 'unknown route' 404 "$B/nope"

echo '== auth'
req 'signup' 201 -c "$A" -d "{\"name\":\"Tester\",\"email\":\"$EMAIL\",\"password\":\"$PW\"}" "$B/auth/signup"
expect 'password hash is never returned' '!("password_hash" in b.user)'
req 'signup duplicate email' 409 -d "{\"name\":\"Tester\",\"email\":\"$EMAIL\",\"password\":\"$PW\"}" "$B/auth/signup"
req 'signup short password' 400 -d '{"name":"x","email":"x@tempo.test","password":"short"}' "$B/auth/signup"
req 'signup bad email' 400 -d '{"name":"x","email":"nope","password":"longenough1"}' "$B/auth/signup"
req 'signup wrong types' 400 -d '{"name":5,"email":[],"password":{}}' "$B/auth/signup"
req 'login' 200 -c "$A" -d "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}" "$B/auth/login"
req 'login wrong password' 401 -d "{\"email\":\"$EMAIL\",\"password\":\"wrongwrong\"}" "$B/auth/login"
req 'login empty body' 400 -X POST "$B/auth/login"
req 'broken JSON' 400 -d '{oops' "$B/auth/login"
req 'me' 200 -b "$A" "$B/auth/me"
req 'me without cookie' 401 "$B/auth/me"
req 'me with forged cookie' 401 -H 'Cookie: tempo_token=abc.def.ghi' "$B/auth/me"
req 'update name' 200 -b "$A" -X PUT -d '{"name":"Renamed"}' "$B/auth/me"
req 'update name empty' 400 -b "$A" -X PUT -d '{"name":"  "}' "$B/auth/me"
req 'change password, wrong current' 400 -b "$A" -X PUT -d '{"current_password":"bad","new_password":"newpass1234"}' "$B/auth/password"
req 'change password' 200 -b "$A" -X PUT -d "{\"current_password\":\"$PW\",\"new_password\":\"newpass1234\"}" "$B/auth/password"
req 'login with new password' 200 -d "{\"email\":\"$EMAIL\",\"password\":\"newpass1234\"}" "$B/auth/login"
req 'second user signup' 201 -c "$O" -d "{\"name\":\"Other\",\"email\":\"other-$RUN@tempo.test\",\"password\":\"$PW\"}" "$B/auth/signup"

echo '== protected routes need login'
for path in courses tasks "dashboard?today=$TODAY" checkins; do
  req "GET /$path without cookie" 401 "$B/$path"
done

echo '== courses'
req 'create course' 201 -b "$A" -d '{"name":"Web Dev","color":"#3b3478"}' "$B/courses"
COURSE=$(body b.course.id)
req 'create course without name' 400 -b "$A" -d '{"name":""}' "$B/courses"
req 'create course bad color' 400 -b "$A" -d '{"name":"x","color":"red"}' "$B/courses"
req 'list courses' 200 -b "$A" "$B/courses"
expect 'one course listed' 'b.courses.length === 1'
req 'update course' 200 -b "$A" -X PUT -d '{"name":"Web Development","color":"#6c5ce7"}' "$B/courses/$COURSE"
req 'update missing course' 404 -b "$A" -X PUT -d '{"name":"x"}' "$B/courses/999999"

echo '== tasks'
mk() { echo "{\"title\":\"$1\",\"type\":\"$2\",\"due_date\":\"$3\",\"priority\":\"$4\",\"est_hours\":2,\"course_id\":$COURSE}"; }
req 'create task (later)' 201 -b "$A" -d "$(mk Later project "$(day 9)" high)" "$B/tasks"
req 'create task (today low)' 201 -b "$A" -d "$(mk TodayLow quiz "$TODAY" low)" "$B/tasks"
req 'create task (today high)' 201 -b "$A" -d "$(mk TodayHigh assignment "$TODAY" high)" "$B/tasks"
TASK=$(body b.task.id)
req 'create task (tomorrow)' 201 -b "$A" -d "$(mk Tomorrow assignment "$(day 1)" medium)" "$B/tasks"
req 'task without title' 400 -b "$A" -d "$(mk '' quiz "$TODAY" low)" "$B/tasks"
req 'task bad type' 400 -b "$A" -d "$(mk x exam "$TODAY" low)" "$B/tasks"
req 'task impossible date' 400 -b "$A" -d "$(mk x quiz 2026-02-30 low)" "$B/tasks"
req 'task bad priority' 400 -b "$A" -d "$(mk x quiz "$TODAY" urgent)" "$B/tasks"
req 'task negative hours' 400 -b "$A" -d "{\"title\":\"x\",\"type\":\"quiz\",\"due_date\":\"$TODAY\",\"est_hours\":-1}" "$B/tasks"
req 'task unknown course' 400 -b "$A" -d "{\"title\":\"x\",\"type\":\"quiz\",\"due_date\":\"$TODAY\",\"course_id\":999999}" "$B/tasks"
req 'list tasks' 200 -b "$A" "$B/tasks"
expect 'four tasks, soonest and highest first' 'b.tasks.map(t=>t.title).join() === "TodayHigh,TodayLow,Tomorrow,Later"'
req 'filter by type' 200 -b "$A" "$B/tasks?type=quiz"
expect 'only quizzes' 'b.tasks.length === 1 && b.tasks[0].type === "quiz"'
req 'filter by range' 200 -b "$A" "$B/tasks?from=$TODAY&to=$(day 1)"
expect 'three tasks in range' 'b.tasks.length === 3'
req 'search' 200 -b "$A" "$B/tasks?q=tomorr"
expect 'search finds one' 'b.tasks.length === 1'
req 'search treats % literally' 200 -b "$A" "$B/tasks?q=%25"
expect 'no title contains %' 'b.tasks.length === 0'
req 'SQL injection attempt is just text' 200 -b "$A" "$B/tasks?q=%27%20OR%201%3D1--"
expect 'injection finds nothing' 'b.tasks.length === 0'
req 'bad filter' 400 -b "$A" "$B/tasks?type=exam"
req 'repeated filter' 400 -b "$A" "$B/tasks?from=a&from=b"
req 'get task' 200 -b "$A" "$B/tasks/$TASK"
req 'get task bad id' 404 -b "$A" "$B/tasks/abc"
req 'edit task' 200 -b "$A" -X PUT -d "$(mk TodayHigh assignment "$TODAY" high)" "$B/tasks/$TASK"
req 'edit missing task' 404 -b "$A" -X PUT -d "$(mk x quiz "$TODAY" low)" "$B/tasks/999999"

echo '== dashboard'
req 'dashboard' 200 -b "$A" "$B/dashboard?today=$TODAY"
expect 'top 3 ranked by date then priority' 'b.top3.map(t=>t.title).join() === "TodayHigh,TodayLow,Tomorrow"'
req 'dashboard without today' 400 -b "$A" "$B/dashboard"
req 'dashboard with a far-off date' 400 -b "$A" "$B/dashboard?today=2001-01-01"
req 'mark done' 200 -b "$A" -X PATCH -d "{\"status\":\"done\",\"today\":\"$TODAY\"}" "$B/tasks/$TASK/status"
expect 'completed_at recorded' "b.task.completed_at === '$TODAY'"
req 'dashboard after done' 200 -b "$A" "$B/dashboard?today=$TODAY"
expect 'done task leaves top 3' 'b.top3.map(t=>t.title).join() === "TodayLow,Tomorrow,Later" && b.doneToday.length === 1'
req 'mark pending again' 200 -b "$A" -X PATCH -d '{"status":"pending"}' "$B/tasks/$TASK/status"
expect 'completed_at cleared' 'b.task.completed_at === null'
req 'bad status' 400 -b "$A" -X PATCH -d '{"status":"maybe"}' "$B/tasks/$TASK/status"

echo '== check-ins'
req 'no check-in yet' 200 -b "$A" "$B/checkins/$TODAY"
expect 'empty result' 'b.checkin === null'
req 'create check-in' 200 -b "$A" -X PUT -d '{"level":4,"note":"busy"}' "$B/checkins/$TODAY"
req 'update same day' 200 -b "$A" -X PUT -d '{"level":2,"note":"better"}' "$B/checkins/$TODAY"
req 'list check-ins' 200 -b "$A" "$B/checkins?from=$(day -7)&to=$TODAY"
expect 'only one per day, updated' 'b.checkins.length === 1 && b.checkins[0].level === 2'
req 'level too high' 400 -b "$A" -X PUT -d '{"level":6}' "$B/checkins/$TODAY"
req 'level not a number' 400 -b "$A" -X PUT -d '{"level":"3"}' "$B/checkins/$TODAY"
req 'note too long' 400 -b "$A" -X PUT -d "{\"level\":3,\"note\":\"$(printf 'a%.0s' $(seq 501))\"}" "$B/checkins/$TODAY"
req 'future day' 400 -b "$A" -X PUT -d '{"level":3}' "$B/checkins/$(day 5)"
req 'bad date' 400 -b "$A" "$B/checkins/yesterday"

echo '== analytics and streak'
req 'tick for analytics' 200 -b "$A" -X PATCH -d "{\"status\":\"done\",\"today\":\"$TODAY\"}" "$B/tasks/$TASK/status"
req 'analytics' 200 -b "$A" "$B/analytics?today=$TODAY&days=30"
expect 'totals add up' 'b.current.completed === 1 && b.current.studyHours === 2 && b.current.avgStress === 2'
expect 'seven workload days' 'b.workload.length === 7 && b.workload[0].hours === 2'
expect 'streak of one day' 'b.streak === 1'
req 'dashboard streak' 200 -b "$A" "$B/dashboard?today=$TODAY"
expect 'streak and week bars' 'b.streak === 1 && b.week.length === 7 && b.week[6].count === 1'
req 'analytics bad period' 400 -b "$A" "$B/analytics?today=$TODAY&days=12"
req 'analytics without cookie' 401 "$B/analytics?today=$TODAY"
req 'their analytics' 200 -b "$O" "$B/analytics?today=$TODAY"
expect 'are empty' 'b.current.completed === 0 && b.subjects.length === 0 && b.stressTrend.length === 0'

echo '== another user cannot touch my data'
req 'read my task' 404 -b "$O" "$B/tasks/$TASK"
req 'edit my task' 404 -b "$O" -X PUT -d "{\"title\":\"hack\",\"type\":\"quiz\",\"due_date\":\"$TODAY\"}" "$B/tasks/$TASK"
req 'tick my task' 404 -b "$O" -X PATCH -d "{\"status\":\"done\",\"today\":\"$TODAY\"}" "$B/tasks/$TASK/status"
req 'delete my task' 404 -b "$O" -X DELETE "$B/tasks/$TASK"
req 'edit my course' 404 -b "$O" -X PUT -d '{"name":"hack"}' "$B/courses/$COURSE"
req 'delete my course' 404 -b "$O" -X DELETE "$B/courses/$COURSE"
req 'use my course' 400 -b "$O" -d "$(mk x quiz "$TODAY" low)" "$B/tasks"
req 'delete my check-in' 404 -b "$O" -X DELETE "$B/checkins/$TODAY"
req 'their task list' 200 -b "$O" "$B/tasks"
expect 'is empty' 'b.tasks.length === 0'

echo '== deletes and logout'
req 'delete course' 200 -b "$A" -X DELETE "$B/courses/$COURSE"
req 'task survives' 200 -b "$A" "$B/tasks/$TASK"
expect 'without a course' 'b.task.course_id === null'
req 'delete task' 200 -b "$A" -X DELETE "$B/tasks/$TASK"
req 'task is gone' 404 -b "$A" "$B/tasks/$TASK"
req 'delete check-in' 200 -b "$A" -X DELETE "$B/checkins/$TODAY"
req 'logout' 200 -b "$A" -c "$A" -X POST "$B/auth/logout"
req 'me after logout' 401 -b "$A" "$B/auth/me"

echo
echo "$PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
