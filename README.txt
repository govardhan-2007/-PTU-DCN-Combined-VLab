PTU V-LAB  -  DATA COMMUNICATION NETWORKS
=============================================================

HOW TO OPEN
  Unzip, then double-click  login.html  (any modern browser, no server needed).
  "Sign in with Google" is a PREVIEW button for now - it just opens the lab.

FOLDER MAP
  login.html            Sign-in page (4-slide banner on the left)
  index.html            Home: preface, features, experiment table, course outcomes
  about.html            About Team (mentor message + 10 clickable team cards)
  experiments/          one folder per experiment / team
      exp01-vrc-lrc/ ... exp10-email-smtp-pop3/  <- separate experiment folders
      exp03-hamming/lab.html                  <- completed Hamming (7,4) virtual lab
  assets/css/style.css  all styling
  assets/js/config.js   university name, department, login mode
  assets/js/experiments.js  THE master list of the 10 experiments
  assets/img/           logo, login slides, sidebar photos

COMPLETED EXPERIMENTS (open in a new tab)
  - Experiment 02: CRC Polynomial Division (existing)
  - Experiment 03: Hamming Code Error Correction (new; embedded single-file React app)
  - Experiment 07: TCP Congestion Control (existing)

  Open the portal and click Experiment 03 in the table or Experiments menu.
  The Hamming experiment includes Aim, Theory, Procedure, Pre-Test,
  interactive Simulation, Post-Test, and Result. All core application
  JavaScript/CSS are embedded into exp03-hamming/lab.html.
  Only optional Google Fonts require internet connectivity.

  To add or replace other experiments, replace experiments/<your folder>/lab.html
  with the completed experiment (keep the name lab.html; place any assets
  in that experiment folder).

TO DO BEFORE PUBLISHING
  - Replace assets/img/logo.png with the original high-resolution university logo
    (the current one was cropped from a screenshot).
  - department.jpg and lab-action.jpg in assets/img/ are cropped from a screenshot (~420 px wide);
    replace them with the original higher-resolution photos when available.
  - Check the department name in assets/js/config.js and in the sidebar caption on index.html.
  - Real Google login needs the university's Google OAuth client ID / Firebase project,
    wired in assets/js/main.js (function signIn). Until then authMode stays "demo".
  - The home page displays the four official ECuc115 Data Communication Networks Course Outcomes (CO1-CO4).
  - Put the About Team student names in the members: [] list of each entry in experiments.js; mentor details and batch year (2028) are in config.js.
