/* ------------------------------------------------------------------
   V-Lab site configuration  (edit this file only)
   ------------------------------------------------------------------ */
window.VLAB_CONFIG = {
  university:  "Puducherry Technological University",
  department:  "Department of Electronics and Communication Engineering",
  labTitle:    "Virtual Laboratory for Data Communication Networks",
  labShort:    "Data Communication Networks",

  /* About Team page */
  batch:       "2028",
  mentor: {
    name:        "Dr. K. Jayanthi",
    designation: "Professor",
    department:  "Department of ECE, PTU",
    photo:       "assets/img/mentor.jpg",   // put the mentor's photo here (placeholder is shown until then)
    message:     "The evolution of engineering education lies in the transition from theoretical abstractions to interactive, simulation-based learning. This Virtual Laboratory project is a significant step toward providing our students with a robust platform to visualize and analyze complex data communication networks. I commend the dedication of the ECE Batch of 2028 in bringing this academic vision to life."
  },

  /* Login.
     "demo"   -> the "Sign in with Google" button simply opens the lab (for preview only).
     "google" -> reserved for the real Google sign-in. Needs the university's Google
                 OAuth Client ID (or Firebase config) and has to be wired in
                 assets/js/main.js -> signIn().  Not active in this sample.            */
  authMode: "demo",
  googleClientId: "PASTE-CLIENT-ID-HERE.apps.googleusercontent.com",

  /* Set to false to open the lab pages without logging in. */
  requireLogin: true
};
