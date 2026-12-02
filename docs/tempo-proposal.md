Proposal 1: Tempo

Plan. Focus. Breathe. A deadline planner that also keeps an eye on how
the workload feels.

  -------------------- --------------------------------------------------
  Project type         Full-stack web application (frontend + backend +
                       database)

  Target users         University students managing several courses at
                       once

  Core idea            Organise assignments, quizzes and projects, show
                       what to do first, and track daily stress alongside
                       the workload

  Tech stack           React, Bootstrap 5, HTML, CSS and JavaScript on
                       the frontend; Node.js with Express and an SQLite
                       database on the backend
  -------------------- --------------------------------------------------

1. Introduction

Tempo is a web app for university students who are juggling many
deadlines at once. It brings every assignment, quiz, project and
presentation into one place, tells the student which three tasks matter
most today, and gives them a simple daily check-in to record how heavy
the day feels. Over time, the app shows how stress rises and falls with
the workload, so the student can plan ahead instead of reacting at the
last minute.

2. The Real-Life Problem

A typical university semester means five or six courses, each with its
own assignments, quizzes and group work. Deadlines are announced in
different places: the learning portal, WhatsApp groups, class
announcements and email. Students often end up with three common
problems:

-   Scattered deadlines. There is no single list, so tasks are forgotten
    until the night before.

-   Not knowing where to start. A long to-do list causes overwhelm, and
    the student ends up doing nothing or the wrong thing first.

-   Hidden crunch weeks. Several deadlines land in the same few days,
    and students only notice when it is too late to spread the work out.

These problems feed into stress. Stress then makes planning harder,
which creates a cycle of cramming, missed deadlines and burnout. Most
planners only store tasks; they do not help the student see the link
between their workload and how they feel.

3. Objectives

-   Give students one organised place for all deadlines across their
    courses.

-   Reduce decision fatigue by highlighting the most urgent tasks for
    today.

-   Make busy days visible in advance through a weekly workload view.

-   Encourage self-reflection through a short daily stress check-in and
    a trend chart.

-   Build a complete, working full-stack app with a clear, responsive
    interface.

4. What Tempo Will Offer

Core features (minimum viable product)

-   Task management: add, edit, complete and delete tasks with a course,
    type (assignment, quiz or project), due date, priority and estimated
    hours.

-   Course organisation: group tasks by subject so each course has its
    own view.

-   Today's Top 3: the dashboard automatically shows the three most
    urgent tasks, ranked by due date and priority.

-   Calendar and upcoming deadlines: a monthly calendar with deadline
    markers and a "days left" countdown list.

-   Filters: view tasks by type (assignments, quizzes, projects) and by
    time period (this week, this month).

-   Daily stress check-in: a quick 1 to 5 rating of how heavy the day
    feels, with an optional short note.

-   User accounts: sign up and log in so each student sees only their
    own data.

Extended features (if time allows)

-   Progress and analytics: tasks completed, study hours, average stress
    level, a stress trend line and progress per subject.

-   Weekly workload chart: estimated hours per day for the coming week,
    so crunch days stand out.

-   Pomodoro focus timer: a built-in 25-minute timer for focused study
    sessions.

-   Study streak: a count of consecutive days with completed work, to
    build momentum.

5. How Tempo Addresses the Problem

Scattered deadlines → one central list. Every task is entered once and
appears on the dashboard, the planner and the calendar, so nothing
depends on memory or group chats.

Overwhelm → a short, clear starting point. Instead of a long list, the
student opens the app and sees just three tasks. This lowers the effort
it takes to begin, which is often the hardest part.

Hidden crunch weeks → visible workload. Estimated hours and the calendar
make heavy days obvious a week ahead, giving the student time to start
early or ask for help.

Stress without context → stress with context. The daily check-in turns
"I feel overwhelmed" into data. When the trend chart shows stress rising
alongside a cluster of deadlines, the student can see the cause and plan
differently next time.

Note on scope: Tempo is a planning and self-reflection tool. It does not
diagnose or give medical or mental-health advice. The study tips it
shows are general productivity suggestions, such as taking regular
breaks.

6. UI/UX Design

Tempo uses a calm lavender and deep-indigo palette with soft rounded
cards, generous spacing and friendly wording ("Plan. Focus. Breathe.").
The goal is an interface that feels reassuring rather than demanding. A
fixed sidebar keeps navigation consistent across Dashboard, Planner,
Stress Check-in, Analytics and Settings. The layout uses a responsive
Bootstrap 5 grid, so the sidebar collapses and the cards stack on
phones.

[]

Figure 1.1: Tempo Dashboard

The home screen greets the student and shows the current stress level at
a glance. "Today's Overview" lists the most urgent tasks with
checkboxes, the calendar marks upcoming deadlines, and two cards invite
a quick stress check-in and show the current study streak. Everything
needed to start the day is on one screen.

[]

Figure 1.2: Tempo Study Planner

The planner is where tasks are added and managed. Filter tabs switch
between assignments, quizzes and projects, and coloured priority badges
(High, Medium, Done) make importance clear. A Pomodoro timer sits beside
the list for focused sessions, and an "Upcoming Deadlines" panel shows
how many days are left for each task.

[]

Figure 1.3: Tempo Progress and Analytics

The analytics screen summarises tasks completed, study hours and average
stress over a chosen period. The stress trend chart and the subject
progress ring help the student connect how they felt with what they
achieved, and a study tip card offers a gentle, general suggestion.

7. Expected Outcome

By the end of the project, Tempo will be a working, deployed web app
where a student can register, add their courses and tasks, see their top
priorities each day and record daily check-ins. For the course, it
demonstrates a relational database (users, courses, tasks and
check-ins), a REST API, a React frontend with forms, validation and
error handling, and a responsive Bootstrap 5 design. For the student, it
is a tool they can actually use during the semester.

