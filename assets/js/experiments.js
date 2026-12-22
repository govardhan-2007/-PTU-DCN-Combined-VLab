/* ------------------------------------------------------------------
   Master list of the 10 DCN experiments (single source of truth).
   The home-page table, the Experiments menu, the About Team page and
   every experiment page read from this file.

   Each entry holds the experiment's name and its content:
     aim       : "text"
     theory    : ["paragraph", "paragraph", ...]
     procedure : ["step", "step", ...]
     quiz      : [ { q: "question", o: ["a", "b", "c", "d"], a: index_of_correct_option }, ... ]
   Team card (About Team page): teamName, tagline, contribution, members: [ { name: "Student", reg: "Reg. No." } x6 ].
   Empty values show a "will be published soon" note on the experiment page.
   ------------------------------------------------------------------ */
window.VLAB_EXPERIMENTS = [
  { no: 1, team: 1,
    teamName: "VRC & LRC Team", tagline: "Vertical & Longitudinal Redundancy Check",
    contribution: "Simulation of parity-based error detection (VRC and LRC).",
    members: [],
    slug: "exp01-vrc-lrc", domain: "Data Link Layer",
    name: "VRC & LRC Simulation",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 2, team: 2,
    teamName: "CRC Team", tagline: "Cyclic Redundancy Check",
    contribution: "Polynomial division based error detection.",
    members: [],
    slug: "exp02-crc", domain: "Data Link Layer",
    name: "CRC Polynomial Division",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 3, team: 3,
    teamName: "Hamming Code Team", tagline: "Error Correction Group",
    contribution: "Single-bit error detection and correction.",
    members: [],
    slug: "exp03-hamming", domain: "Data Link Layer",
    name: "Hamming Code Error Correction",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 4, team: 4,
    teamName: "IP Fragmentation Team", tagline: "Fragmentation & Reassembly",
    contribution: "Datagram fragmentation and reassembly over MTU limits.",
    members: [],
    slug: "exp04-ip-fragmentation", domain: "Network Layer",
    name: "IP Fragmentation & Reassembly",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 5, team: 5,
    teamName: "Distance Vector Team", tagline: "Routing Table Updates",
    contribution: "Distance Vector routing table convergence.",
    members: [],
    slug: "exp05-distance-vector", domain: "Network Layer",
    name: "Routing Table Updates (Distance Vector)",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 6, team: 6,
    teamName: "Sliding Window Team", tagline: "Go-Back-N & Selective Repeat",
    contribution: "Reliable data transfer using sliding window protocols.",
    members: [],
    slug: "exp06-sliding-window", domain: "Transport Layer",
    name: "Sliding Window Protocols (GBN & SR)",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 7, team: 7,
    teamName: "TCP Congestion Team", tagline: "Congestion Control Group",
    contribution: "TCP congestion window behaviour under packet loss.",
    members: [],
    slug: "exp07-tcp-congestion", domain: "Transport Layer",
    name: "TCP Congestion Control",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 8, team: 8,
    teamName: "Mobile Handoff Team", tagline: "Mobile Node Handoff",
    contribution: "Mobile-IP handoff between home and foreign networks.",
    members: [],
    slug: "exp08-mobile-handoff", domain: "Mobile-IP",
    name: "Mobile Node Handoff",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 9, team: 9,
    teamName: "HA & FA Tunneling Team", tagline: "Home & Foreign Agent",
    contribution: "Home Agent / Foreign Agent tunneling in Mobile-IP.",
    members: [],
    slug: "exp09-ha-fa-tunneling", domain: "Mobile-IP",
    name: "Home Agent & Foreign Agent Tunneling",
    aim: "", theory: [], procedure: [], quiz: [] },
  { no: 10, team: 10,
    teamName: "Email Protocol Team", tagline: "SMTP / POP3 Simulation",
    contribution: "Application layer mail transfer using SMTP and POP3.",
    members: [],
    slug: "exp10-email-smtp-pop3", domain: "Application Layer",
    name: "Email Protocol Simulation (SMTP / POP3)",
    aim: "", theory: [], procedure: [], quiz: [] }
];

/* Short "focus" tags for the Course Outcomes panel (home page). */
window.VLAB_OUTCOMES = [
  { co: "CO1", text: "Demonstrate understanding of the data transmission concepts and the need for layered network architecture.", focus: "DATA COMMUNICATION, NETWORK MODELS, TCP/IP, OSI MODEL" },
  { co: "CO2", text: "Analyse the issues and solutions related to subnet communication.", focus: "ERROR CONTROL, FRAGMENTATION, ADDRESSING, ROUTING" },
  { co: "CO3", text: "Analyse the issues and solutions related to end-to-end host-based communication.", focus: "FLOW CONTROL, TCP, UDP, CONGESTION CONTROL" },
  { co: "CO4", text: "Analyse the requirements for a given organizational structure and select appropriate network protocol and architecture.", focus: "NETWORK DESIGN, PROTOCOLS, MOBILE-IP, APPLICATIONS" }
];
