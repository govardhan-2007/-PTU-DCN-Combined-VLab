const lessons = [
  {
    title: "Understanding Mobile Networks",
    time: "8 min",
    desc: "Meet the mobile node and understand why movement creates a networking challenge.",
    topics: [
      "Mobile node",
      "Network attachment",
      "Why handoff matters",
    ],
    path: [
      ["intro", "Introduction audio"],
      ["notes", "Basic notes"],
      ["video", "Mobile network basics"],
      ["video", "How a mobile node connects"],
      ["simulation", "Move through the coverage areas"],
      ["summary", "Lesson overview"],
      ["quiz", "Knowledge check"],
    ],
    body: "A mobile node is a device that can change its point of network attachment while an application session is active. The challenge is to keep communication useful while the device moves from one network to another. A handoff is the transition between those attachments.",
    callout:
      "Think of a live video call while you walk from one coverage area into another. The device moves; the application is expected to keep communicating.",
    quiz: {
      q: "What is the central challenge addressed by mobile node handoff?",
      opts: [
        "Increasing screen brightness",
        "Changing network attachment while maintaining communication",
        "Encrypting every packet twice",
        "Assigning a new username",
      ],
      correct: 1,
      why: "Handoff manages the transition to a new network attachment while attempting to preserve ongoing communication.",
      questions: [
        { q: "What is the central challenge addressed by mobile node handoff?", opts: ["Increasing screen brightness", "Changing network attachment while maintaining communication", "Encrypting every packet twice", "Assigning a new username"], correct: 1, why: "A handoff changes the attachment point while the communication session continues." },
        { q: "What can change when a mobile node moves?", opts: ["Its point of network attachment", "The laws of physics", "The packet alphabet", "The screen size"], correct: 0, why: "Movement can take the device from one access network to another." },
        { q: "Why does handoff matter to a live call?", opts: ["It keeps the call useful while coverage changes", "It makes the phone heavier", "It removes the need for packets", "It disables routing"], correct: 0, why: "The goal is continuity while the device moves between coverage areas." },
        { q: "Which measurement would best reveal a handoff interruption?", opts: ["Recovery time", "Font size", "Screen brightness", "Username length"], correct: 0, why: "Recovery time shows how long normal delivery takes to resume." }
      ],
    },
  },
  {
    title: "The Anatomy of a Handoff",
    time: "10 min",
    desc: "Explore the mobile node, Home Agent, Foreign Agent, and network roles.",
    topics: [
      "Home Network & Home Agent",
      "Foreign Network & Foreign Agent",
      "Handoff stages",
    ],
    path: [
      ["intro", "Introduction audio"],
      ["notes", "Network roles and terms"],
      ["video", "The anatomy of a handoff"],
      ["summary", "Lesson overview"],
      ["quiz", "Knowledge check"],
    ],
    body: "In the Mobile-IP model used in this lab, the Home Agent represents the home-side mobility function. A Foreign Agent represents a mobility function on the visited network in the classic Mobile IPv4 architecture. The mobile node detects a new attachment and mobility information is updated so traffic can be delivered to its new location.",
    callout:
      "The simulator uses a classic Mobile IPv4-style teaching model. Real deployments and modern mobility protocols may use different components and procedures.",
    quiz: {
      q: "In this teaching model, which component represents the home-side mobility function?",
      opts: [
        "Correspondent server",
        "Foreign Agent",
        "Home Agent",
        "Packet counter",
      ],
      correct: 2,
      why: "The Home Agent is the home-side mobility component in the classic Mobile-IP model used here.",
      questions: [
        { q: "Which component represents the home-side mobility function?", opts: ["Correspondent server", "Foreign Agent", "Home Agent", "Packet counter"], correct: 2, why: "The Home Agent is the home-side mobility component." },
        { q: "Where is the Foreign Agent located in this model?", opts: ["On the visited network", "Inside the battery", "Only at the server", "In the application UI"], correct: 0, why: "The Foreign Agent represents a mobility function on the visited network." },
        { q: "What does the mobile node detect before updating mobility information?", opts: ["A new network attachment", "A new font", "A finished quiz", "A chart colour"], correct: 0, why: "The node detects that it has attached to a different network." },
        { q: "Why separate Home Agent and Foreign Agent roles?", opts: ["To explain home and visited network responsibilities", "To increase the screen resolution", "To remove all delay", "To replace IP addresses with names"], correct: 0, why: "The roles make the responsibilities on each side of the handoff explicit." }
      ],
    },
  },
  {
    title: "Following the Packets",
    time: "12 min",
    desc: "Trace packet journeys, forwarding paths, and tunnelling in an animated topology.",
    topics: [
      "Packet forwarding",
      "Encapsulation & tunnelling",
      "Session continuity",
    ],
    path: [
      ["intro", "Introduction audio"],
      ["notes", "Packet journey notes"],
      ["video", "Following the packets"],
      ["simulation", "Trace a packet path"],
      ["summary", "Lesson overview"],
      ["quiz", "Knowledge check"],
    ],
    body: "After a mobile node changes networks, packets may need to be redirected towards its new location. In the classic Mobile-IP scenario, a Home Agent can tunnel packets toward a care-of address or foreign network. Tunnelling encapsulates an original packet inside another packet for transport across part of the network.",
    callout:
      "Session continuity does not guarantee that every packet arrives without delay or loss. Watch the packet counters as well as the session indicator.",
    quiz: {
      q: "What is the purpose of tunnelling in the illustrated Mobile-IP path?",
      opts: [
        "To physically move the device",
        "To carry an original packet inside another packet toward the new location",
        "To remove all network latency",
        "To convert packets into video frames",
      ],
      correct: 1,
      why: "Tunnelling encapsulates the original packet so it can be transported toward the mobile node’s current location.",
      questions: [
        { q: "What is the purpose of tunnelling?", opts: ["To physically move the device", "To carry an original packet inside another packet toward the new location", "To remove all network latency", "To convert packets into video frames"], correct: 1, why: "Tunnelling encapsulates an original packet for transport toward the current location." },
        { q: "What does encapsulation add?", opts: ["An outer packet header", "A new monitor", "A battery", "A quiz answer"], correct: 0, why: "The original packet is carried inside an outer packet." },
        { q: "What should you inspect in the tracing activity?", opts: ["Path, hops, and delivery", "Only the page title", "The browser theme", "The card border"], correct: 0, why: "Those measures connect the visible path to packet behaviour." },
        { q: "Does tunnelling guarantee zero packet loss?", opts: ["No", "Yes, always", "Only for video", "Only on Wi-Fi"], correct: 0, why: "Tunnelling changes the forwarding path; it does not eliminate every network problem." }
      ],
    },
  },
  {
    title: "When Handoffs Go Wrong",
    time: "9 min",
    desc: "Investigate interruption, packet loss, delay, and recovery.",
    topics: [
      "Handoff interruption",
      "Packet loss",
      "Recovery time",
    ],
    path: [
      ["intro", "Introduction audio"],
      ["notes", "Failure points and recovery"],
      ["summary", "Lesson overview"],
      ["quiz", "Knowledge check"],
    ],
    body: "A handoff takes time. During an interruption, packets may be delayed, queued, or lost depending on the network and the model. Recovery time describes how long it takes for normal delivery to resume after the transition. A session may remain logically active even when a few packets are lost.",
    callout:
      "In this lab, the values are modelled estimates driven by your settings—not measurements from a real carrier network.",
    quiz: {
      q: "Can an application session remain active even if some packets are lost during handoff?",
      opts: [
        "No, never",
        "Yes, session continuity and zero packet loss are different things",
        "Only when no network is present",
        "Yes, but only for email",
      ],
      correct: 1,
      why: "The application session may continue even though packets are delayed or lost during the transition.",
      questions: [
        { q: "Can a session remain active if some packets are lost?", opts: ["No, never", "Yes, session continuity and zero packet loss are different things", "Only when no network is present", "Yes, but only for email"], correct: 1, why: "A session can continue even when a small amount of data is delayed or lost." },
        { q: "What does recovery time describe?", opts: ["Time until normal delivery resumes", "The length of a username", "The number of screens", "The colour of a packet"], correct: 0, why: "Recovery time measures the return to normal delivery after a transition." },
        { q: "What may happen during an interruption?", opts: ["Packets may queue, delay, or be lost", "The device becomes a router", "All packets become encrypted twice", "The network disappears permanently"], correct: 0, why: "An interruption can affect delivery without ending the entire session." },
        { q: "What is a fair way to study a failure?", opts: ["Change one condition and observe the result", "Change every setting at once", "Ignore the metrics", "Use only the colour of the route"], correct: 0, why: "Changing one condition makes the cause of the result easier to interpret." }
      ],
    },
  },
  {
    title: "The Handoff Performance Lab",
    time: "12 min",
    desc: "Analyse handoff delivery, delay, packet loss, and recovery with live charts.",
    topics: [
      "Triangular vs direct routing",
      "Performance metrics",
      "Interpreting results",
    ],
    path: [
      ["intro", "Introduction audio"],
      ["notes", "Performance metrics"],
      ["simulation", "Run the handoff performance lab"],
      ["summary", "Compare the results"],
      ["quiz", "Knowledge check"],
    ],
    body: "A useful experiment changes one parameter at a time and compares the results. This lab records generated packets, delivered packets, loss, handoff duration, and recovery. Triangular routing may pass through the Home Agent, while a supported direct route can bypass that detour. Actual delay depends on the configured link costs and topology.",
    callout:
      "Fair comparison rule: keep the scenario and link parameters constant when comparing routing modes.",
    quiz: {
      q: "What is the fairest way to compare two routing modes?",
      opts: [
        "Change every setting between runs",
        "Keep scenario parameters consistent and change the routing mode",
        "Compare unrelated runs",
        "Use only the colour of the path",
      ],
      correct: 1,
      why: "Holding other settings constant makes it easier to attribute observed differences to the routing mode.",
      questions: [
        { q: "What is the fairest comparison?", opts: ["Change every setting", "Keep scenario parameters consistent and change the routing mode", "Compare unrelated runs", "Use only the colour of the path"], correct: 1, why: "Holding other settings constant isolates the routing mode." },
        { q: "Which metric describes successful delivery?", opts: ["Delivery rate", "Font weight", "Card width", "Lesson number"], correct: 0, why: "Delivery rate compares delivered packets with generated packets." },
        { q: "What can a graph help you compare?", opts: ["Delay, loss, and recovery", "Only the page background", "Student names", "Browser tabs"], correct: 0, why: "A graph turns the run metrics into a pattern that can be compared." },
        { q: "Why repeat a scenario?", opts: ["To check whether the pattern is consistent", "To make the title longer", "To avoid reading notes", "To remove the network"], correct: 0, why: "Repeatable runs make conclusions more trustworthy." }
      ],
    },
  },
];
const lessonOverviews = [
  {
    heading: "Introduction to this lesson",
    intro: "Welcome to your first adventure in mobile networking! In this lesson, you'll discover how mobile devices stay connected while moving between different network areas. We'll explore the basics of mobile networks and understand how devices communicate with the networks around them.",
    topics: ["Introduction to mobile networks", "Mobile nodes and their role in networking", "How mobile devices connect to networks", "Network cells and coverage areas", "Communication between mobile devices and networks", "Introduction to handoff"],
    explore: ["Understand how your phone stays connected while you're moving.", "Discover how mobile devices interact with different network areas.", "Build a foundation for understanding handoffs in mobile networks."],
  },
  {
    heading: "Introduction to this lesson",
    intro: "Now that you've understood the basics of mobile networks, it's time to go behind the scenes! In this lesson, you'll discover what happens when a mobile device moves from one network to another and learn about the components responsible for managing this process.",
    topics: ["Understanding the handoff process", "Home Network", "Home Agent (HA)", "Foreign Network", "Foreign Agent (FA)", "Roles and responsibilities of network components during a handoff"],
    explore: ["Understand the purpose of each network component.", "Discover how the Home Agent and Foreign Agent work.", "Explore an interactive network diagram.", "Identify the different components involved in a handoff."],
  },
  {
    heading: "Introduction to this lesson",
    intro: "You've discovered the components involved in a handoff. But how does the actual data travel through the network? In this lesson, you'll follow the journey of data packets and understand how information reaches a mobile device, even when it moves away from its home network.",
    topics: ["Data packets and packet forwarding", "Encapsulation", "Tunnelling", "Care-of Address (CoA)", "Delivering data to a mobile node outside its home network", "Maintaining communication during mobility"],
    explore: ["Follow how data packets travel through a mobile network.", "Understand the purpose of encapsulation and tunnelling.", "Discover how a Care-of Address helps deliver packets.", "Participate in an interactive packet-tracing activity."],
  },
  {
    heading: "Introduction to this lesson",
    intro: "Not every handoff happens perfectly! Sometimes, moving between networks can cause delays, interruptions, or even packet loss. In this lesson, you'll investigate what can go wrong during a handoff and understand how these problems affect network communication.",
    topics: ["Handoff interruption", "Packet loss", "Network delay", "Recovery time", "Communication disruptions during handoff", "Effects of handoff problems on real-world applications"],
    explore: ["Understand why interruptions occur during handoffs.", "Discover how packet loss and delay affect communication.", "Learn why recovery time matters.", "Connect handoff problems to experiences like video streaming and online calls."],
  },
  {
    heading: "Introduction to this lesson",
    intro: "Welcome to your final challenge! You've learned how mobile networks work, explored handoff components, followed data packets, and investigated handoff problems. Now it's time to become a network scientist and evaluate how well a handoff actually performs.",
    topics: ["Handoff performance evaluation", "Delivery rate", "Packet loss", "Handoff duration", "Recovery time", "Latency", "Network performance graphs"],
    explore: ["Understand the important measurements used to evaluate handoff performance.", "Discover how different performance metrics reveal network behaviour.", "Learn to interpret handoff performance graphs.", "Complete an interactive graph-identification activity."],
    journey: "You've reached the end of the five-lesson learning journey! From understanding mobile networks to analysing handoff performance, you've explored the important concepts behind mobile communication and network mobility. Congratulations on completing your Packetopia adventure!",
  },
];
const videoDetails = [
  { title: "Mobile Network Basics", overview: "This video introduces the basic idea of mobile networks and explains how mobile devices communicate wirelessly. It explores the role of base stations, network cells and coverage areas, helping learners understand the basic structure of a mobile network.", concepts: ["Mobile Network", "Base Station", "Network Cell", "Coverage Area", "Mobile Node"], understand: "Mobile networks allow devices to communicate without physical cables. Base stations provide connectivity, network cells organise coverage, and mobile nodes use these networks to communicate while moving." },
  { title: "How a Mobile Node Connects", overview: "This video explores how a mobile device establishes communication with a mobile network. It introduces the relationship between a mobile node, a base station and the network, explaining how wireless connectivity allows devices to access network services.", concepts: ["Mobile node and network attachment", "Wireless communication", "Base-station connectivity", "Network access", "Coverage-area movement"], understand: "A mobile device communicates with network infrastructure through a wireless connection. As the device moves, its network attachment may change depending on the coverage area it enters." },
  { title: "Understanding Handoff Roles", overview: "This video takes a closer look at the components involved when a device moves away from its home network. It introduces the Home Network, Home Agent, Foreign Network and Foreign Agent in the Mobile IPv4 handoff model.", concepts: ["Home Network", "Home Agent (HA)", "Foreign Network", "Foreign Agent (FA)", "Component relationships"], understand: "Each component has a specific responsibility in supporting mobile communication. The Home Agent and Foreign Agent help maintain communication when a mobile node moves away from its home network." },
  { title: "Packet Forwarding and Tunnelling", overview: "This video follows the journey of data packets when a mobile node is connected to a foreign network. It explains forwarding, encapsulation, tunnelling and the Care-of Address.", concepts: ["Data Packet", "Packet Forwarding", "Encapsulation", "Tunnelling", "Care-of Address (CoA)"], understand: "When a mobile node moves away from its home network, packets can be forwarded through a tunnel towards its current location. Encapsulation and the Care-of Address help support this delivery process." },
  { title: "Understanding Handoff Interruption", overview: "This video explores what happens when communication is interrupted during a handoff. It explains why switching between network attachment points can temporarily affect data delivery.", concepts: ["Temporary interruption", "Network attachment changes", "Communication disruption", "Packet delivery interruption", "Application effects"], understand: "During a handoff, a mobile node changes its network attachment. The transition may temporarily interrupt communication, affecting applications that depend on continuous connectivity." },
  { title: "Packet Loss, Delay and Recovery", overview: "This video investigates common performance problems during a handoff. It explains packet loss, network delay and recovery time, showing how these issues affect communication quality.", concepts: ["Packet Loss", "Network Delay", "Recovery Time", "Queued Packets", "Communication effects"], understand: "Handoff-related interruptions can cause packets to be delayed or lost. Recovery time indicates how quickly communication returns to normal after a disruption." },
  { title: "Measuring Handoff Performance", overview: "This video introduces the measurements used to evaluate how effectively a handoff performs. It explains network performance metrics and how they reveal the quality of mobile communication.", concepts: ["Delivery Rate", "Packet Loss", "Handoff Duration", "Recovery Time", "Latency", "Performance Graphs"], understand: "By examining delivery rate, packet loss, duration, recovery time and latency, we can identify how well a mobile network handles movement between network areas." },
];
const lessonNotes = [
  `<h3>Introduction to Mobile Networks</h3><p>A mobile network lets devices exchange information wirelessly through network infrastructure. It supports browsing, messages, voice and video calls, streaming, and online applications while a device moves between locations.</p><h3>How a mobile network works</h3><ol><li>A mobile device sends information using wireless signals.</li><li>A nearby base station receives the communication.</li><li>The base station connects the device to wider network infrastructure.</li><li>Data travels to its destination and the response returns to the device.</li></ol><h3>Key terms</h3><ul><li><b>Mobile node:</b> a device that can change its network attachment while communicating.</li><li><b>Base station:</b> provides wireless connectivity within its coverage area.</li><li><b>Network cell:</b> a smaller geographical region served by a base station.</li><li><b>Coverage area:</b> the region where wireless connectivity can be supported.</li><li><b>Handoff:</b> transfer of a connection between points of attachment.</li></ul><div class="stage-note"><b>Remember this</b><span>Base stations provide connectivity, cells organise coverage, and mobile nodes stay connected while moving.</span></div>`,
  `<h3>Introduction to Handoff</h3><p>Maintaining communication while a device moves requires the network to manage the mobile node's location. Mobile IPv4 allows a node to move between IP networks while retaining its permanent Home Address.</p><h3>Network components</h3><ul><li><b>Home Network:</b> the original network associated with the mobile node's Home Address.</li><li><b>Home Agent (HA):</b> tracks the current location and tunnels packets toward it.</li><li><b>Foreign Network:</b> the network visited when the node leaves home.</li><li><b>Foreign Agent (FA):</b> assists visiting nodes and delivers tunneled packets.</li></ul><h3>How the components work together</h3><ol><li>The node starts in its Home Network.</li><li>It moves into a Foreign Network and obtains a Care-of Address.</li><li>It registers that address with the Home Agent.</li><li>The Home Agent tunnels packets toward the current location.</li><li>The Foreign Agent delivers them to the mobile node.</li></ol><div class="stage-note"><b>Remember this</b><span>The Home Agent knows where the mobile node can be reached; the Foreign Agent helps it communicate while visiting another network.</span></div>`,
  `<h3>Introduction to Data Packets</h3><p>Networks divide information into smaller formatted units called data packets. Each packet includes part of the data, headers, and source and destination addressing information.</p><h3>Packet forwarding and the Care-of Address</h3><p>Routers inspect packet headers, choose a next hop, and forward packets toward their destination. In Mobile IPv4, the Care-of Address represents the mobile node's current location while the Home Address remains its permanent identity.</p><h3>Encapsulation and tunnelling</h3><p>Encapsulation places an original packet inside another packet with an outer header. Tunnelling carries that encapsulated packet through a logical forwarding path toward the Care-of Address. The receiving endpoint decapsulates the packet and the original data is delivered.</p><ol><li>A correspondent sends a packet to the Home Address.</li><li>The Home Agent intercepts it.</li><li>The Home Agent adds an outer header.</li><li>The packet travels through the tunnel.</li><li>The Foreign Agent receives, decapsulates, and delivers it.</li></ol><div class="stage-note"><b>Remember this</b><span>Encapsulation wraps the packet; tunnelling carries it toward the mobile node's current location.</span></div>`,
  `<h3>Introduction to Handoff Problems</h3><p>A handoff may temporarily interrupt communication while the device changes its network attachment. This can affect video streaming, voice calls, conferences, gaming, and file transfers.</p><h3>What can go wrong?</h3><ul><li><b>Handoff interruption:</b> a temporary disruption while the new attachment becomes available.</li><li><b>Packet loss:</b> packets that fail to reach their destination.</li><li><b>Network delay:</b> the time taken for data to travel through the network.</li><li><b>Queued packets:</b> packets waiting in a buffer before forwarding.</li><li><b>Recovery time:</b> the time required for communication to return to normal.</li></ul><h3>Useful formula</h3><p><b>Packet Loss (%) = (Lost Packets / Total Packets Sent) × 100</b></p><p>For example, 5 lost packets out of 100 transmitted packets equals 5% packet loss. Queuing and additional forwarding can increase delay, while a shorter recovery time makes the interruption less noticeable.</p><div class="stage-note"><b>Remember this</b><span>One interruption can create queues, packet loss, additional delay, and a longer recovery period.</span></div>`,
  `<h3>Introduction to Handoff Performance</h3><p>Handoff performance evaluation analyses how effectively a network transfers a mobile node between attachment points. We use measurements to compare scenarios and identify communication problems.</p><h3>Important metrics</h3><ul><li><b>Delivery rate:</b> successful packets delivered over a period.</li><li><b>Packet loss:</b> the number or percentage of packets that fail.</li><li><b>Handoff duration:</b> time taken to complete the transition.</li><li><b>Recovery time:</b> time needed to restore normal communication.</li><li><b>Latency:</b> time taken for data to travel from source to destination.</li></ul><h3>Reading performance graphs</h3><p>A higher delivery rate and lower packet loss, duration, recovery time, and latency generally indicate better performance. A sudden delivery drop or latency increase can reveal a handoff disruption.</p><h3>Example comparison</h3><p>Network A with 98% delivery, 2% loss, 0.4 seconds handoff duration, 0.3 seconds recovery, and 35 ms latency performs better than Network B with 90% delivery, 10% loss, 1.1 seconds, 1.5 seconds, and 80 ms.</p><div class="stage-note"><b>Remember this</b><span>A good handoff delivers reliably, minimises loss and delay, and restores communication quickly.</span></div>`,
];
const lessonSummaries = [
  `<h3>Overview</h3><p>Ever wondered how your smartphone stays connected to the internet while you're moving around? In this lesson, we'll explore the fundamentals of mobile networks and discover how mobile devices communicate wirelessly.</p><p>We'll understand the role of mobile nodes, base stations, network cells and coverage areas. We'll also get our first introduction to handoff and discover why it is important in mobile communication.</p><h3>By the end of this lesson, you'll understand:</h3><ul><li>What mobile networks are and how they work.</li><li>What mobile nodes are.</li><li>How base stations provide wireless connectivity.</li><li>What network cells and coverage areas mean.</li><li>Why handoff is important in mobile networking.</li></ul>`,
  `<h3>Overview</h3><p>Now that we've understood the basics of mobile networks, it's time to go behind the scenes! What actually happens when a mobile device moves away from its home network?</p><p>In this lesson, we'll explore the Mobile IPv4 architecture and meet the important components involved in mobility management, including the Home Network, Home Agent, Foreign Network and Foreign Agent.</p><h3>By the end of this lesson, you'll understand:</h3><ul><li>What Mobile IPv4 is.</li><li>The purpose of a Home Network.</li><li>The role of the Home Agent (HA).</li><li>The purpose of a Foreign Network.</li><li>The role of the Foreign Agent (FA).</li><li>How these components work together during mobility.</li></ul>`,
  `<h3>Overview</h3><p>We've met the components responsible for managing mobility. But how does actual data reach a mobile device when it moves away from its home network?</p><p>In this lesson, we'll follow the journey of data packets through a Mobile IPv4 network. We'll explore packet forwarding, encapsulation, tunnelling and the Care-of Address to understand how data reaches a mobile node in a foreign network.</p><h3>By the end of this lesson, you'll understand:</h3><ul><li>What data packets are.</li><li>How packet forwarding works.</li><li>What a Care-of Address (CoA) represents.</li><li>How encapsulation works.</li><li>How tunnelling helps deliver packets.</li><li>How packets reach a mobile node outside its home network.</li></ul>`,
  `<h3>Overview</h3><p>Does every handoff happen perfectly? Not always! Sometimes, moving between network attachment points can interrupt communication and affect the delivery of data.</p><p>In this lesson, we'll investigate what happens when handoffs don't go smoothly. We'll explore handoff interruption, packet loss, network delay, queued packets and recovery time to understand how these problems affect mobile communication.</p><h3>By the end of this lesson, you'll understand:</h3><ul><li>Why handoff interruptions occur.</li><li>What packet loss means.</li><li>How network delay affects communication.</li><li>Why packets may be temporarily queued.</li><li>What recovery time represents.</li><li>How handoff problems affect real-world applications.</li></ul>`,
  `<h3>Overview</h3><p>Welcome to the final challenge! We've explored mobile networks, understood handoff components, followed data packets and investigated what can go wrong during a handoff. Now it's time to evaluate how well a handoff actually performs.</p><p>In this lesson, we'll explore important performance metrics such as delivery rate, packet loss, handoff duration, recovery time and latency. We'll also learn how to interpret performance graphs and use them to analyse network behaviour.</p><h3>By the end of this lesson, you'll understand:</h3><ul><li>How handoff performance is evaluated.</li><li>What delivery rate and packet loss indicate.</li><li>How handoff duration is measured.</li><li>Why recovery time matters.</li><li>What latency tells us about network communication.</li><li>How to interpret network performance graphs.</li></ul>`,
];
const simulations = [
  {
    id: "movement",
    index: "EXPERIMENT 01",
    title: "Mobile Node Movement",
    desc: "Move a device across one or several networks and watch packet forwarding respond to each handoff.",
    tags: [
      "Single network",
      "Multi-network",
      "Live topology",
    ],
    icon: "move",
  },
  {
    id: "performance",
    index: "EXPERIMENT 02",
    title: "Handoff Performance Analysis",
    desc: "Run repeatable scenarios and compare delivery, delay, and recovery with live charts.",
    tags: ["Analytics", "Compare runs", "Report"],
    icon: "chart",
  },
  {
    id: "protocol",
    index: "EXPERIMENT 03",
    title: "Mobile IPv4 Handoff",
    desc: "Follow a packet from its permanent Home Address through encapsulation, tunnelling, and Care-of Address delivery.",
    tags: ["IPv4", "Encapsulation", "Care-of Address"],
    icon: "protocol",
  },
];
function readStoredValue(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value ?? fallback; }
  catch (_) { return fallback; }
}
function recordExperimentSnapshot(id, result) {
  const state = readStoredValue("packetopiaJourney", { sections: [], experiments: {} });
  state.experiments = state.experiments || {};
  const prior = state.experiments[id] || {};
  state.experiments[id] = { ...prior, latest: { ...result, updatedAt: new Date().toISOString() } };
  try { localStorage.setItem("packetopiaJourney", JSON.stringify(state)); } catch (_) {}
}
let route = "home",
  activeLesson = 0,
  activeStage = 0,
  simMode = "movement",
  performanceIntroStep = 0,
  routingIntroStep = 0,
  protocolGuideStep = 0,
  movementMode = "single",
  performanceTimer = null,
  simulationReturnRoute = "simulations",
  networkMode = "single",
  isRunning = false,
  moved = false,
  packetTimer = null,
  sent = 0,
  received = 0,
  lost = 0,
  handoffMs = 0,
  recoveryMs = 0,
  runCount = 0,
  eventLog = [],
  history = Array.isArray(readStoredValue("packetopiaRunHistory", [])) ? readStoredValue("packetopiaRunHistory", []) : [],
  fullLessonNotes = [],
  quizAnswers = readStoredValue("packetopiaQuizResults", {}),
  completedLessons = JSON.parse(
    localStorage.getItem("mobinetCompleted") || "[]",
  ),
  introTimer;
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
function notesInline(text) {
  return text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}
function notesMarkdownToHtml(source) {
  return source.split(/\n\s*\n/).map((block) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (!lines.length) return "";
    if (lines.length === 1 && /^---+$/.test(lines[0])) return "<hr>";
    if (/^###\s+/.test(lines[0])) return `<h3>${notesInline(lines[0].replace(/^###\s+/, ""))}</h3>`;
    if (/^##\s+/.test(lines[0])) return `<h3>${notesInline(lines[0].replace(/^##\s+/, ""))}</h3>`;
    if (/^#\s+/.test(lines[0])) return `<h2>${notesInline(lines[0].replace(/^#\s+/, ""))}</h2>`;
    if (lines.every((line) => /^\*\s+/.test(line))) return `<ul>${lines.map((line) => `<li>${notesInline(line.replace(/^\*\s+/, ""))}</li>`).join("")}</ul>`;
    if (lines.every((line) => /^\d+\.\s+/.test(line))) return `<ol>${lines.map((line) => `<li>${notesInline(line.replace(/^\d+\.\s+/, ""))}</li>`).join("")}</ol>`;
    if (lines.every((line) => line.startsWith("|"))) {
      const rows = lines.filter((line) => !/^\|\s*:?-{3,}/.test(line)).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
      if (!rows.length) return "";
      const head = `<thead><tr>${rows[0].map((cell) => `<th>${notesInline(cell)}</th>`).join("")}</tr></thead>`;
      const body = rows.slice(1).map((row) => `<tr>${row.map((cell) => `<td>${notesInline(cell)}</td>`).join("")}</tr>`).join("");
      return `<div class="notes-table-scroll"><table class="notes-table"><caption>Quick recap</caption>${head}<tbody>${body}</tbody></table></div>`;
    }
    return `<p>${lines.map((line) => notesInline(line)).join("<br>")}</p>`;
  }).join("");
}
async function loadFullLessonNotes() {
  try {
    const response = await fetch("assets/lesson-notes.md");
    if (!response.ok) return;
    const source = await response.text();
    fullLessonNotes = source.split(/(?=^# LESSON\s+\d+)/m).slice(0, 5).map(notesMarkdownToHtml);
    if (route === "player") render();
  } catch (error) {
    console.warn("Full lesson notes could not be loaded.", error);
  }
}
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(
    () => t.classList.remove("show"),
    2500,
  );
}
function go(next) {
  route = next;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
  $(".main-nav").classList.remove("open");
  $(".mobile-nav-panel")?.classList.remove("open");
  $(".mobile-nav-toggle")?.setAttribute("aria-expanded", "false");
}
function render() {
  try { sessionStorage.setItem('mobinet-view', JSON.stringify({route,simMode,activeLesson,activeStage,returnRoute:simulationReturnRoute,performanceIntroStep,routingIntroStep,protocolGuideStep})); } catch (_) {}
  document.body.classList.toggle("explore-route",route === "explore");
  const exploreSimulation = route === "explore" && document.body.classList.contains("explore-simulation-route");
  if ((route === "sim" || exploreSimulation) && simMode === "protocol") recordExperimentSnapshot("protocol", { label: "Guided handoff · step " + (protocolGuideStep + 1), step: protocolGuideStep + 1 });
  document.body.classList.toggle("illustrated-handoff-route",(route === "sim" || exploreSimulation) && simMode === "protocol");
  document.body.classList.toggle(
    "home-route",
    route === "home",
  );
  document.body.classList.toggle("about-route", route === "about");
  document.body.classList.toggle("inner-route", route !== "home");
  document.body.classList.toggle("credits-route", route === "credits");
  document.body.classList.toggle("simulation-route", route === "simulations" || route === "sim" || exploreSimulation);
  const main = $("#mainContent");
  if (route === "home") main.innerHTML = homePage();
  else if (route === "explore") main.innerHTML = explorePage();
  else if (route === "about") main.innerHTML = aboutPage();
  else if (route === "credits")
    main.innerHTML = creditsPage();
  else if (route === "learning")
    main.innerHTML = learningPage();
  else if (route === "player")
    main.innerHTML = playerPage();
  else if (route === "simulations")
    main.innerHTML = simulationsPage();
  else if (route === "sim")
    main.innerHTML = simulationPage();
  $$("[data-route]").forEach((b) => {
    if (b.classList.contains("nav-link"))
      b.classList.toggle(
        "active",
        b.dataset.route === route ||
          (route === "player" &&
            b.dataset.route === "learning"),
      );
    if (b.closest(".mobile-nav-panel")) {
      const active = b.dataset.route === route || (route === "player" && b.dataset.route === "learning");
      b.classList.toggle("active", active);
      b.setAttribute("aria-current", active ? "page" : "false");
    }
  });
  $("#year").textContent = new Date().getFullYear();
  bindDynamic();
  window.mountLessonVideo?.(main.querySelector('video[data-embedded-lesson]'));
  if (route === "sim") drawChart();
  window.syncMobinetNavigation?.(route, simMode);
}
function homePage() {
  return `
    <section class="cinema-hero" aria-labelledby="heroTitle">
      <video class="cinema-video" autoplay muted loop playsinline aria-hidden="true">
        <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260809_012548_ef22562c-c0ae-4816-ad9d-f8922af4e6a7.mp4" type="video/mp4">
      </video>
      <div class="cinema-shade" aria-hidden="true"></div>
      <div class="cinema-content">
        <h1 id="heroTitle">
          <span>DCN</span>
          <span class="vector-wordmark">VIRTUAL LAB</span>
        </h1>
        <p class="cinema-lede">
          TOPIC: MOBILE NODE HANDOFF
        </p>
        <p class="cinema-lede">
          Discover how a device changes network attachment while communication stays in motion. Learn it clearly, then make it visible in the lab.
        </p>
        <div class="cinema-actions"><button class="cinema-cta" data-route="explore">Explore <span aria-hidden="true">↗</span></button></div>
      </div>
    </section>`;
}
function aboutPage() {
  return `
    <section class="about-message-page">
      <section class="about-lab-intro" aria-labelledby="aboutLabTitle">
        <div class="about-lab-copy">
          <div class="about-kicker">ABOUT PACKETOPIA</div>
          <h1 id="aboutLabTitle">Making mobile networks<br><span>visible and understandable.</span></h1>
          <p>Packetopia is a Data Communication and Networks learning space built around mobile-node handoff. Our goal is to help students move beyond definitions and understand how network communication continues when a device changes its point of attachment.</p>
        </div>
        <div class="about-lab-features" aria-label="What the website includes">
          <article><b>01</b><h2>Learn</h2><p>A structured learning path covering addressing, routing, mobility agents, and handoff fundamentals.</p></article>
          <article><b>02</b><h2>Explore</h2><p>Interactive simulations that make packet forwarding, delay, loss, and recovery visible.</p></article>
          <article><b>03</b><h2>Analyse</h2><p>Simple metrics and guided questions that connect each result to the underlying protocol.</p></article>
        </div>
      </section>
      <section class="about-handoff-story" aria-labelledby="handoffStoryTitle">
        <div class="about-section-heading">
          <div><div class="about-kicker">CONCEPT IN MOTION</div><h2 id="handoffStoryTitle">See a handoff<br><span>as it happens.</span></h2></div>
          <p>A mobile node does not stop communicating when it moves. This visual introduces the network roles students meet before they enter the simulation lab.</p>
        </div>
        <div class="handoff-visual" aria-label="Animated illustration of a device moving from a home network to a foreign network">
          <div class="network-node home-network"><span class="network-signal"></span><b>HOME NETWORK</b><small>Home agent</small></div>
          <div class="handoff-route"><i></i><em>PACKET FORWARDING</em></div>
          <div class="moving-device"><span>⌁</span><small>MOBILE NODE</small></div>
          <div class="handoff-route route-two"><i></i><em>NEW ATTACHMENT</em></div>
          <div class="network-node foreign-network"><span class="network-signal"></span><b>FOREIGN NETWORK</b><small>Care-of address</small></div>
        </div>
      </section>
      <section class="about-lab-preview" aria-labelledby="labPreviewTitle">
        <div class="lab-preview-copy">
          <div class="about-kicker">INSIDE THE VIRTUAL LAB</div>
          <h2 id="labPreviewTitle">Learn it first.<br><span>Then test what changes.</span></h2>
          <p>Each simulation builds on the learning path. Change a network condition, watch the packet journey, and use visible metrics to explain what a handoff changed.</p>
          <button class="about-project-button" data-route="learning">Start Learning Path</button>
        </div>
        <div class="lab-preview-board" aria-label="Animated simulation metric preview">
          <div class="preview-board-head"><span>SIMULATION STATUS</span><i>● LIVE</i></div>
          <div class="preview-metrics"><div><b>24 ms</b><span>HANDOFF DELAY</span></div><div><b>98.7%</b><span>DELIVERY RATE</span></div><div><b>02</b><span>PACKETS LOST</span></div></div>
          <div class="preview-chart"><i></i><i></i><i></i><i></i><i></i><span></span></div>
          <div class="preview-packet"><i></i><span>packet_024</span><b>→</b></div>
        </div>
      </section>
      <div class="about-message-head">
        <div>
          <div class="about-kicker">FACULTY GUIDE</div>
          <h1>Dr. Jayanthi</h1>
        </div>
        <button class="about-project-button" data-route="simulations">Explore Projects</button>
      </div>
      <div class="about-message-grid">
        <aside class="mentor-profile-card">
          <img src="assets/dr-jayanthi.jpg" alt="Dr. Jayanthi, Assistant Professor in the Department of ECE at Puducherry Technological University" />
          <p>Dr. Jayanthi<br><span>Department of ECE</span></p>
        </aside>
        <article class="mentor-message">
          <h2>Dr. Jayanthi</h2>
          <p class="mentor-message-role">Assistant Professor · Department of ECE · Puducherry Technological University</p>
          <blockquote>“A strong understanding of data communication begins with seeing how every network decision affects the movement of information. When students can follow that journey, they can learn to design it with confidence.”</blockquote>
          <p>Mobile-node handoff brings together the essential ideas of Data Communication and Networks: IP addressing, routing, packet delivery, and mobility management. It is a practical way to see how communication continues when a device moves between networks.</p>
          <p>With an academic interest in mobile communication and network mobility, Dr. Jayanthi envisioned this lab as more than a set of simulations. The learning path first builds the concepts behind a handoff, then lets students observe the behaviour, analyse delay and packet loss, and connect each result back to the protocol decisions that produced it.</p>
        </article>
      </div>
    </section>`;
}
function creditsPage() {
  const contributionGroups = [
    [
      "Learning Experience",
      "How the ideas become lessons",
      [
        ["Yugesh", "yugesh.jpeg", "yugesh.png"],
        ["Vasanth", "vasanth.png", "vasanth.png"],
      ],
    ],
    [
      "Interface & Visual Design",
      "How the lab looks and feels",
      [
        ["Satish", "satish.jpeg", "satish.png"],
      ],
    ],
    [
      "Simulation Systems",
      "How the network comes alive",
      [
        ["Xavier", "xavier.jpeg", "xavier.png"],
        ["Shiva", "shiva.jpeg", "shiva.png"],
      ],
    ],
    [
      "Web Platform",
      "How everything connects",
      [
        ["Manideep", "manideep.jpeg", "manideep.png"],
      ],
    ],
  ];
  return `<section class="credits-page">
    <section class="credits-groups">
      <div class="credits-groups-heading introducing-team-heading"><span class="intro-line intro-line-one">the people</span><h2><em>Introducing</em><strong>the team</strong></h2><span class="intro-line intro-line-two">behind the lab</span></div>
      ${contributionGroups.map((group, groupIndex) => `<section class="contribution-group">
        <div class="contribution-layout">
          <div class="contribution-tag contribution-tag-${groupIndex + 1}">
            <span class="tag-hole"></span><span class="tag-thread"></span><small>0${groupIndex + 1}</small><b>${group[0]}</b><i>${group[1]}</i>
          </div>
          <div class="contribution-cards">${group[2].map((person, personIndex) => `<article class="contributor-card">
            <div class="contributor-visual">
              <span class="crosshair crosshair-a" aria-hidden="true"></span><span class="crosshair crosshair-b" aria-hidden="true"></span>
              <span class="portrait-index">0${personIndex + 1}</span>
              <img class="portrait-normal" src="assets/credits/normal/${person[1]}" alt="${person[0]}" loading="lazy">
              <img class="portrait-cutout" src="assets/credits/cutouts/${person[2]}" alt="" aria-hidden="true" loading="lazy">
            </div>
            <div class="contributor-name"><span>${group[0]}</span><b>${person[0]}</b></div>
          </article>`).join("")}</div>
        </div>
      </section>`).join("")}
    </section>
  </section>`;
}
function learningPage() {
  return `
    <div class="learning-page-shell">
      <video class="learning-earth-video" autoplay muted loop playsinline aria-hidden="true">
        <source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260622_202655_a7f5aca0-2f80-4bc9-bcb5-96ac95662003.mp4" type="video/mp4">
      </video>
      <div class="learning-earth-shade" aria-hidden="true"></div>
      <section class="learning-hero">
        <div class="crumb">PACKETOPIA / <span>LEARNING PATH</span></div>
        <div class="eyebrow">YOUR GUIDED COURSE</div>
        <h1>Understand the handoff.<br><span>One concept at a time.</span></h1>
        <p>Five short lessons take you from mobile-network fundamentals to hands-on performance analysis.</p>
      </section>
      <section class="learning-overview">
      <div class="learning-lessons">
        <div class="learning-section-heading">
          <div><div class="eyebrow">COURSE CONTENTS</div><h2>Choose your next lesson</h2></div>
          <span>${lessons.length} lessons · self paced</span>
        </div>
        ${lessons
          .map(
            (l, i) => `
              <article class="learning-module" id="lessonCard${i}">
                <button class="learning-module-toggle" data-expand="${i}">
                  <span class="module-index">0${i + 1}</span>
                  <span class="module-copy">
                    <small>LESSON 0${i + 1} · ${l.time}</small>
                    <strong>${l.title}</strong>
                    <em>${l.desc}</em>
                  </span>
                  <span class="module-status">${completedLessons.includes(i) ? "✓" : "⌄"}</span>
                </button>
                <div class="learning-module-details">
                  <div class="lesson-path" aria-label="Lesson content path">
                    ${l.path.map(([type, label]) => `<div class="lesson-path-step lesson-path-${type}"><span class="lesson-path-icon" aria-hidden="true">${({ intro: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/><path d="M4 5v14"/></svg>', notes: '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h9"/></svg>', video: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/></svg>', simulation: '<svg viewBox="0 0 24 24"><path d="M4 17h16M6 17V9l6-4 6 4v8"/><circle cx="12" cy="12" r="2"/></svg>', graph: '<svg viewBox="0 0 24 24"><path d="M5 19V5M5 19h15"/><path d="m8 15 3-4 3 2 4-6"/></svg>', summary: '<svg viewBox="0 0 24 24"><path d="M6 4h12v16H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>', quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.2.8-1.5 1.2-1.5 2M12 16h.01"/></svg>' })[type]}</span><span>${label}</span></div>`).join("")}
                  </div>
                  <div class="lesson-overview-preview"><div><small>LESSON OVERVIEW</small><p>${l.body}</p></div><div class="overview-topics">${l.topics.map((topic) => `<span>${topic}</span>`).join("")}</div></div>
                  <button class="text-button" data-open-lesson="${i}">Open lesson <span>→</span></button>
                </div>
              </article>`,
          )
          .join("")}
        <button class="learning-start-button button-primary" data-start-course>
          Start the learning path <span>→</span>
        </button>
      </div>
      </section>
    </div>`;
}
function pathStageIcon(type) {
  const icons = {
    intro: '<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
    notes: '<path d="M7 5h13M7 10h13M7 15h9M4 5h.01M4 10h.01M4 15h.01"/>',
    video: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/>',
    simulation: '<circle cx="6" cy="7" r="2"/><circle cx="18" cy="17" r="2"/><path d="M8 7h5a3 3 0 0 1 3 3v4a3 3 0 0 0 2 3M6 9v6a3 3 0 0 0 3 3h7"/>',
    graph: '<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 5-6"/><circle cx="19" cy="7" r="1"/>',
    summary: '<path d="M7 3h8l4 4v14H7zM15 3v5h5M10 12h6M10 16h4"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.7 9a2.4 2.4 0 1 1 4 1.8c-1.2.8-1.7 1.3-1.7 2.7M12 17h.01"/>',
  };
  return `<svg class="path-stage-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[type] || icons.summary}</svg>`;
}
function keepActivePathVisible() {
  const sidebar = $(".course-path-sidebar");
  if (!sidebar) return;
  const target = sidebar.querySelector(".player-lesson.active") || sidebar.querySelector(".path-stage.active");
  if (!target) return;

  const sidebarRect = sidebar.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const targetOffset = targetRect.top - sidebarRect.top;
  const centeredScrollTop = sidebar.scrollTop + targetOffset - (sidebar.clientHeight - targetRect.height) / 2;
  const maxScrollTop = Math.max(0, sidebar.scrollHeight - sidebar.clientHeight);
  const clampedScrollTop = Math.max(0, Math.min(maxScrollTop, centeredScrollTop));
  if (Math.abs(sidebar.scrollTop - clampedScrollTop) > 2) {
    sidebar.scrollTop = clampedScrollTop;
  }
}
function playerPage() {
  const l = lessons[activeLesson];
  const path = l.path || [["video", "Lesson content"]];
  const [stageType, stageLabel] = path[Math.min(activeStage, path.length - 1)];
  const quizQuestions = l.quiz.questions || [l.quiz];
  const stageIcons = { intro: "audio", notes: "notes", video: "video", simulation: "simulation", graph: "graph", summary: "summary", quiz: "quiz" };
  const stageCopy = {
    intro: ["Introduction audio", "Listen to this short introduction before beginning the lesson."],
    notes: ["Lesson notes", l.body],
    video: [stageLabel, `Watch this section to understand ${l.title.toLowerCase()}.`],
    simulation: [stageLabel, "Try the related interactive activity and observe what changes."],
    graph: [stageLabel, "Inspect the chart and identify the important performance pattern."],
    summary: ["Lesson summary", l.callout],
    quiz: ["Knowledge check", l.quiz.q],
  }[stageType];
  const overview = lessonOverviews[activeLesson];
  const lessonSimulationIds = ["movement", null, "protocol", null, "performance"];
  const lessonSimulationId = lessonSimulationIds[activeLesson];
  const lessonSimulation = simulations.find((simulation) => simulation.id === lessonSimulationId);
  const videoNumber = path.slice(0, activeStage + 1).filter(([type]) => type === "video").length - 1;
  const videoLesson = videoDetails[Math.max(0, Math.min(videoDetails.length - 1, [0, 1, 2, 3, 4, 5, 6][activeLesson] + videoNumber))];
  const embeddedLessonIndex = activeLesson < 3 ? activeLesson : 0;
  const stageDetail = stageType === "intro"
    ? `<div class="intro-learning-item"><audio class="lesson-audio-player" controls preload="metadata"><source src="assets/learning%20path/intro%20audio/intro_1_lesson_${activeLesson + 1}.mp3" type="audio/mpeg">Your browser does not support audio playback.</audio><p class="audio-welcome">Welcome to ${l.title}.</p><section class="lesson-overview-content"><h3>${overview.heading}</h3><p>${overview.intro}</p><h3>Topics covered in this lesson</h3><ul>${overview.topics.map((topic) => `<li>${topic}</li>`).join("")}</ul><h3>What you'll explore</h3><ul>${overview.explore.map((item) => `<li>${item}</li>`).join("")}</ul>${overview.journey ? `<div class="lesson-journey"><b>Your Packetopia journey</b><p>${overview.journey}</p></div>` : ""}</section></div>`
    : stageType === "notes"
      ? `<div class="stage-detail-reading"><div class="stage-detail-label">BASIC NOTES · LESSON 0${activeLesson + 1}</div>${fullLessonNotes[activeLesson] || lessonNotes[activeLesson]}</div>`
      : stageType === "video"
        ? `<div class="stage-detail-video"><div class="lesson-video-frame"><video class="lesson-video-player" controls preload="metadata" playsinline data-embedded-lesson="${embeddedLessonIndex}">Your browser does not support video playback.</video></div><div class="video-lesson-copy"><div class="stage-detail-label">VIDEO OVERVIEW</div><h3>${videoLesson.title}</h3><p>${videoLesson.overview}</p><h4>Key concepts covered</h4><div class="video-concept-list">${videoLesson.concepts.map((concept) => `<span>${concept}</span>`).join("")}</div><div class="stage-note"><b>What you should understand</b><span>${videoLesson.understand}</span></div></div></div>`
        : stageType === "simulation"
          ? `<div class="stage-detail-activity stage-simulation-preview"><div class="stage-simulation-art"><div class="stage-art-badge"><i class="status-dot"></i> LIVE INTERACTIVE LAB</div>${simArt(lessonSimulation.icon)}<div class="stage-art-caption"><span>${lessonSimulation.index}</span><b>Explore the model visually</b></div></div><div class="stage-activity-copy"><div class="stage-detail-label">SIMULATION · ${lessonSimulation.index}</div><div class="stage-activity-kicker">LEARN BY CHANGING THE NETWORK</div><h3>${lessonSimulation.title}</h3><p>${lessonSimulation.desc}</p><div class="stage-simulation-tags">${lessonSimulation.tags.map((tag) => `<span>${tag}</span>`).join("")}</div><div class="stage-activity-meta"><span>Parameters update the scene in real time</span><span>↗</span></div><button class="button-primary" data-open-sim="${lessonSimulationId}">Open full simulation ↗</button></div></div>`
          : stageType === "graph"
            ? `<div class="stage-detail-graph"><div class="stage-detail-label">READ THE RESULT</div><svg viewBox="0 0 600 210" aria-label="Lesson performance graph"><path d="M45 175H570M45 25V175"/><path d="M55 151 C120 140 145 74 220 106 S315 136 370 70 S470 68 555 40" class="graph-line-one"/><path d="M55 158 C150 151 190 141 250 132 S365 120 430 100 S500 91 555 82" class="graph-line-two"/><g><circle cx="220" cy="106" r="5"/><circle cx="370" cy="70" r="5"/></g></svg><p>Compare the two lines and identify which run delivers better recovery and lower delay.</p></div>`
            : stageType === "summary"
              ? `<div class="stage-detail-summary"><div class="stage-detail-label">LESSON OVERVIEW · LESSON 0${activeLesson + 1}</div>${lessonSummaries[activeLesson]}<div class="stage-note"><b>Key takeaway</b><span>${l.callout}</span></div></div>`
              : `<div class="stage-detail-quiz"><div class="stage-detail-label">FINAL KNOWLEDGE CHECK · ${quizQuestions.length} QUESTIONS</div><h3>Show what you understand</h3><p>Choose the best answer for each question. You can review the explanation immediately.</p><div class="quiz-question-list">${quizQuestions.map((question, questionIndex) => `<article class="quiz-question"><span class="quiz-question-number">0${questionIndex + 1}</span><div><h4>${question.q}</h4>${question.opts.map((o, optionIndex) => `<button class="quiz-option" data-lesson-answer="${optionIndex}" data-question-index="${questionIndex}">${String.fromCharCode(65 + optionIndex)} <span>${o}</span></button>`).join("")}<div class="quiz-feedback-slot" data-feedback-index="${questionIndex}"></div></div></article>`).join("")}</div></div>`;
  return `
    <section class="player-heading">
      <div class="crumb">LEARNING PATH / <span>LESSON 0${activeLesson + 1}</span></div>
      <div class="eyebrow">GUIDED LEARNING · ${l.time.toUpperCase()}</div>
      <h1>${l.title}</h1>
      <p>${l.desc}</p>
    </section>
    <section class="course-player-page">
      <div class="player-workspace">
        <aside class="course-sidebar course-path-sidebar">
          <div class="course-sidebar-head">
            <small>YOUR LEARNING PATH</small>
            <h2>Mobile Node Handoff</h2>
            <div class="sidebar-progress"><i style="width:${(completedLessons.length / lessons.length) * 100}%"></i></div>
            <span>${completedLessons.length}/${lessons.length} lessons complete</span>
          </div>
          <div class="sidebar-group-label">MODULE 1 · MOBILE NETWORKS</div>
          <div class="player-lesson-list">
            ${lessons
              .map(
                (x, i) => `
                  <button class="player-lesson ${i === activeLesson ? "active" : ""}" data-player-lesson="${i}">
                    <span class="lesson-check">${i + 1}</span>
                    <span><b>${x.title}</b><small>${x.time}</small></span>
                  </button><div class="path-stage-list">${x.path.map(([type, label], stageIndex) => `<button class="path-stage ${i === activeLesson && stageIndex === activeStage ? "active" : ""} ${(completedLessons.includes(i) || (i === activeLesson && stageIndex < activeStage)) ? "done" : ""}" data-player-stage="${stageIndex}" data-stage-lesson="${i}"><i>${(completedLessons.includes(i) || (i === activeLesson && stageIndex < activeStage)) ? "✓" : pathStageIcon(type)}</i><span>${label}</span></button>`).join("")}</div>`,
              )
              .join("")}
          </div>
        </aside>
        <main class="lesson-main">
          <div class="lesson-video-card lesson-stage-card lesson-stage-${stageType}">
            <span class="video-label">${stageType.toUpperCase()} / LESSON 0${activeLesson + 1}</span>
            <div class="video-center">
              <button class="play-button" id="playLesson" aria-label="Start current lesson section">${stageType === "intro" ? "▶" : stageType === "quiz" ? "?" : "→"}</button>
              <h2>${stageCopy[0]}</h2>
              <p>${stageCopy[1]}</p>
            </div>
            <span class="video-duration">STEP ${String(activeStage + 1).padStart(2, "0")} / ${String(path.length).padStart(2, "0")}</span>
          </div>
          <section class="lesson-stage-detail lesson-stage-${stageType}"><div class="lesson-content-context" aria-label="Current lesson topic"><span class="lesson-context-number">${String(activeLesson + 1).padStart(2, "0")}</span><div class="lesson-context-copy"><small>LESSON ${String(activeLesson + 1).padStart(2, "0")}</small><b>${stageLabel}</b></div></div>${stageDetail}</section>
          <div class="lesson-stage-actions"><button class="button-secondary" data-prev-stage ${activeStage === 0 ? "disabled" : ""}>← Previous</button><button class="button-primary" data-next-stage>${activeStage === path.length - 1 ? "Complete stage" : "Next: " + (path[activeStage + 1]?.[1] || "Continue")} →</button></div>
          <div class="lesson-title-row"><div><div class="eyebrow">THE CONCEPT</div><h2>${l.title}</h2></div><button class="save-note">☆ Save note</button></div>
          <div class="dive-deeper-card">
            <strong>✦ Dive deeper on this topic</strong>
            <div><button class="dive-button">Give me practice questions</button><button class="dive-button">Explain this simply</button><button class="dive-button">Give me a summary</button><button class="dive-button">Give me a real-life example</button></div>
          </div>
          <div class="lesson-copy">
            <p class="lesson-body">${l.body}</p>
            <div class="callout"><b>Keep in mind</b><p>${l.callout}</p></div>
            <h3>In this lesson</h3>
            <div class="topic-list">${l.topics.map((t) => `<span class="topic-chip">${t}</span>`).join("")}</div>
            <p>Connect the explanation with the live lab, then explore the related simulator independently.</p>
            ${lessonSimulation ? `<button class="button-secondary" data-open-sim="${lessonSimulationId}">Try the related simulation ↗</button>` : ""}
            <button class="quiz-launch" data-next-stage ${activeStage === path.length - 1 ? "disabled" : ""}>${activeStage === path.length - 1 ? "Lesson stage complete" : "Next: " + (path[activeStage + 1]?.[1] || "Continue")} <span>→</span></button>
            <div class="quiz-box is-hidden"><div class="eyebrow">FINAL KNOWLEDGE CHECK</div><h3>${l.quiz.q}</h3><p>This final slot contains the questions for this lesson.</p>${l.quiz.opts.map((o, i) => `<button class="quiz-option" data-lesson-answer="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join("")}<div id="lessonQuizFeedback"></div></div>
            <div class="player-controls"><button class="button-secondary" data-prev-lesson ${activeLesson === 0 ? "disabled" : ""}>← Previous lesson</button><button class="button-primary" data-complete-lesson>${completedLessons.includes(activeLesson) ? "Completed ✓" : "Mark complete"} & continue →</button></div>
          </div>
        </main>
      </div>
    </section>`;
}
function simulationsPage() {
  return `<section class="page-hero"><h1 class="page-title">The network is yours<br><span style="color:var(--blue)">to experiment with.</span></h1><p class="lede">Choose a scenario, change the conditions, and inspect what happens. Every run uses an illustrative simulation model with visible settings and explainable results.</p></section><section class="content-wrap"><div class="sim-grid">${simulations.map((s) => `<article class="sim-card"><div class="sim-art">${simArt(s.icon)}</div><div class="sim-card-content"><div class="sim-index">${s.index}</div><h3>${s.title}</h3><p>${s.desc}</p><div class="sim-tags">${s.tags.map((t) => `<span class="sim-tag">${t}</span>`).join("")}</div><button class="sim-open" data-open-sim="${s.id}">Launch experiment <span>↗</span></button></div></article>`).join("")}</div></section>`;
}
function simArt(type) {
  if (type === "move")
    return `<svg viewBox="0 0 500 185"><rect x="28" y="30" width="185" height="120" rx="14" fill="#102641" stroke="#4779ae"/><rect x="286" y="30" width="185" height="120" rx="14" fill="#102a30" stroke="#398c87"/><text x="45" y="52" fill="#7eb7ff" font-size="10">HOME NETWORK</text><text x="303" y="52" fill="#6be4d4" font-size="10">FOREIGN NETWORK</text><path d="M90 95 H400" stroke="#4e8bbd" stroke-dasharray="5 6"/><rect x="235" y="76" width="30" height="43" rx="7" fill="#193c5c" stroke="#a6d4ff"><animate attributeName="x" values="115;350;115" dur="5s" repeatCount="indefinite"/></rect><circle cx="125" cy="95" r="4" fill="#5ce1d2"><animate attributeName="cx" values="125;380;125" dur="3s" repeatCount="indefinite"/></circle></svg>`;
  if (type === "route")
    return `<svg viewBox="0 0 500 185"><path d="M65 92 L220 40 L420 92" fill="none" stroke="#b9a0ff" stroke-width="2" stroke-dasharray="5 5"/><path d="M65 92 L420 92" fill="none" stroke="#5ce1d2" stroke-width="2" stroke-dasharray="5 5"/><circle cx="65" cy="92" r="20" fill="#142c46" stroke="#63a9ff"/><circle cx="220" cy="40" r="20" fill="#292347" stroke="#b9a0ff"/><circle cx="420" cy="92" r="20" fill="#12352f" stroke="#5ce1d2"/><g fill="#dceaff" font-size="9" text-anchor="middle"><text x="65" y="126">SERVER</text><text x="220" y="15">HOME AGENT</text><text x="420" y="126">MOBILE NODE</text></g><circle r="4" fill="#5ce1d2"><animateMotion dur="3s" repeatCount="indefinite" path="M65 92 L420 92"/></circle><circle r="4" fill="#b9a0ff"><animateMotion dur="4s" repeatCount="indefinite" path="M65 92 L220 40 L420 92"/></circle></svg>`;
  if (type === "delay")
    return `<svg viewBox="0 0 500 185"><g stroke="#243d58" stroke-width="1"><path d="M40 40H465M40 75H465M40 110H465M40 145H465"/></g><path d="M40 60 C90 55 100 60 140 60 S180 135 225 135 S280 65 320 60 S400 60 465 60" fill="none" stroke="#ffbf69" stroke-width="3"/><path d="M40 72 L465 72" stroke="#5ce1d2" stroke-dasharray="4 6"/><rect x="177" y="30" width="64" height="120" fill="#ffbf69" opacity=".08"/><text x="183" y="22" fill="#ffbf69" font-size="9">HANDOFF GAP</text></svg>`;
  return `<svg viewBox="0 0 500 185"><g stroke="#223850"><path d="M45 30V150H465" fill="none"/></g><path d="M45 130 C85 126 105 115 140 108 S200 80 245 88 S300 50 340 58 S400 36 465 30" fill="none" stroke="#63a9ff" stroke-width="2.5"/><path d="M45 130 C95 130 115 130 145 125 S210 120 245 111 S315 105 355 87 S420 75 465 62" fill="none" stroke="#5ce1d2" stroke-width="2.5"/><g fill="#8da5c1" font-size="9"><text x="48" y="20">DELIVERY / RECOVERY TREND</text><text x="395" y="169">TIME →</text></g></svg>`;
}
/* Topic-specific artwork for the experiment cards. */
function simArt(type) {
  if (type === "move") return `<svg viewBox="0 0 500 185" class="sim-card-art"><defs><linearGradient id="moveSky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#102b52"/><stop offset="1" stop-color="#174b59"/></linearGradient><filter id="moveGlow"><feGaussianBlur stdDeviation="3"/></filter></defs><rect width="500" height="185" rx="18" fill="url(#moveSky)"/><path d="M38 146H462" stroke="#75d8ca" stroke-opacity=".35"/><path d="M98 103 Q250 18 402 103" fill="none" stroke="#79b4ff" stroke-width="2" stroke-dasharray="6 8"/><path d="M98 103 Q250 18 402 103" fill="none" stroke="#79b4ff" stroke-width="8" opacity=".12" filter="url(#moveGlow)"/><image href="assets/home-network-hub.png" x="42" y="78" width="74" height="70"/><image href="assets/cell-signal-tower.png" x="75" y="72" width="48" height="76"/><image href="assets/mobile-node-device.png" x="385" y="72" width="70" height="72"/><g fill="#8de9dc"><circle r="5"><animateMotion dur="2.4s" repeatCount="indefinite" path="M98 103 Q250 18 402 103"/></circle><circle r="4"><animateMotion dur="2.4s" begin="-.8s" repeatCount="indefinite" path="M98 103 Q250 18 402 103"/></circle><circle r="3"><animateMotion dur="2.4s" begin="-1.5s" repeatCount="indefinite" path="M98 103 Q250 18 402 103"/></circle></g><text x="28" y="28" fill="#9bc9ff" font-size="10" letter-spacing="2">NODE MOBILITY</text><text x="362" y="28" fill="#8de9dc" font-size="10">LIVE HANDOFF</text></svg>`;
  if (type === "route") return `<svg viewBox="0 0 500 185" class="sim-card-art"><defs><linearGradient id="routeBg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#12284b"/><stop offset="1" stop-color="#292251"/></linearGradient><linearGradient id="routeTube" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#67d9c5"/><stop offset=".5" stop-color="#a995ff"/><stop offset="1" stop-color="#67d9c5"/></linearGradient></defs><rect width="500" height="185" rx="18" fill="url(#routeBg)"/><path d="M82 111L250 45L418 111" fill="none" stroke="#a995ff" stroke-width="8" opacity=".18"/><path d="M82 111L250 45L418 111" fill="none" stroke="url(#routeTube)" stroke-width="3" stroke-dasharray="7 7"/><path d="M82 111H418" fill="none" stroke="#67d9c5" stroke-width="3" stroke-dasharray="7 7"/><image href="assets/network-server.png" x="48" y="72" width="62" height="70"/><image href="assets/home-network-hub.png" x="219" y="12" width="62" height="66"/><image href="assets/mobile-node-device.png" x="388" y="72" width="62" height="68"/><g fill="#fff"><circle r="5"><animateMotion dur="2.5s" repeatCount="indefinite" path="M82 111L250 45L418 111"/></circle><circle r="4"><animateMotion dur="2s" begin="-.7s" repeatCount="indefinite" path="M82 111H418"/></circle></g><text x="24" y="28" fill="#a995ff" font-size="10" letter-spacing="2">ROUTE LAB</text><text x="344" y="28" fill="#67d9c5" font-size="10">2 PATHS · LIVE</text></svg>`;
  if (type === "delay") return `<svg viewBox="0 0 500 185" class="sim-card-art"><defs><linearGradient id="delayBg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#102746"/><stop offset="1" stop-color="#51334b"/></linearGradient></defs><rect width="500" height="185" rx="18" fill="url(#delayBg)"/><path d="M62 108 C145 42 192 42 250 108 S355 174 438 108" fill="none" stroke="#ffbd73" stroke-opacity=".25" stroke-width="10"/><path d="M62 108 C145 42 192 42 250 108 S355 174 438 108" fill="none" stroke="#ffbd73" stroke-width="2" stroke-dasharray="5 7"/><rect x="220" y="46" width="60" height="118" rx="16" fill="#ffbd73" fill-opacity=".1" stroke="#ffbd73" stroke-dasharray="4 5"/><circle cx="250" cy="82" r="13" fill="#ffbd73" fill-opacity=".18" stroke="#ffbd73"/><text x="245" y="87" fill="#fff" font-size="13">!</text><image href="assets/network-server.png" x="32" y="84" width="62" height="68"/><image href="assets/mobile-node-device.png" x="406" y="84" width="62" height="68"/><g fill="#ffbd73"><circle r="4"><animateMotion dur="2.2s" repeatCount="indefinite" path="M62 108 C145 42 192 42 250 108"/></circle><circle r="4"><animateMotion dur="2.2s" begin="-.55s" repeatCount="indefinite" path="M62 108 C145 42 192 42 250 108"/></circle><circle r="4"><animateMotion dur="2.2s" begin="-1.1s" repeatCount="indefinite" path="M62 108 C145 42 192 42 250 108"/></circle></g><text x="24" y="28" fill="#ffcf94" font-size="10" letter-spacing="2">HANDOFF GATE</text><text x="332" y="28" fill="#8de9dc" font-size="10">QUEUE · DROP · RECOVER</text></svg>`;
  if (type === "protocol") return `<svg viewBox="0 0 500 185" class="sim-card-art"><defs><linearGradient id="protocolBg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#12294c"/><stop offset="1" stop-color="#204e60"/></linearGradient><linearGradient id="protocolTube" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#77a9ff"/><stop offset=".5" stop-color="#c0a1ff"/><stop offset="1" stop-color="#65e1c6"/></linearGradient></defs><rect width="500" height="185" rx="18" fill="url(#protocolBg)"/><path d="M72 120 Q145 42 218 82 Q315 18 420 112" fill="none" stroke="url(#protocolTube)" stroke-width="10" opacity=".16"/><path d="M72 120 Q145 42 218 82 Q315 18 420 112" fill="none" stroke="url(#protocolTube)" stroke-width="3" stroke-dasharray="7 8"/><image href="assets/network-server.png" x="40" y="86" width="56" height="64"/><image href="assets/home-network-hub.png" x="185" y="30" width="58" height="64"/><image href="assets/cell-signal-tower.png" x="280" y="66" width="46" height="82"/><image href="assets/mobile-node-device.png" x="394" y="84" width="60" height="66"/><g fill="#f7d486"><circle r="5"><animateMotion dur="3s" repeatCount="indefinite" path="M72 120 Q145 42 218 82 Q315 18 420 112"/></circle><circle r="4"><animateMotion dur="3s" begin="-1s" repeatCount="indefinite" path="M72 120 Q145 42 218 82 Q315 18 420 112"/></circle><circle r="3"><animateMotion dur="3s" begin="-2s" repeatCount="indefinite" path="M72 120 Q145 42 218 82 Q315 18 420 112"/></circle></g><rect x="258" y="23" width="66" height="21" rx="10" fill="#ffffff" fill-opacity=".12" stroke="#f7d486"/><text x="291" y="37" fill="#fff2be" font-size="8" text-anchor="middle">CoA · TUNNEL</text><text x="22" y="26" fill="#a9c9ff" font-size="10" letter-spacing="2">MOBILE IPv4</text><text x="360" y="26" fill="#8de9dc" font-size="10">PACKET FLOW · LIVE</text></svg>`;
  return `<svg viewBox="0 0 500 185" class="sim-card-art"><defs><linearGradient id="chartBg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#112a4b"/><stop offset="1" stop-color="#163f4c"/></linearGradient><linearGradient id="chartLine" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#75d9c8"/><stop offset="1" stop-color="#79a8ff"/></linearGradient></defs><rect width="500" height="185" rx="18" fill="url(#chartBg)"/><g stroke="#b0d5ed" stroke-opacity=".14"><path d="M58 42H450M58 78H450M58 114H450M58 150H450"/><path d="M58 30V150M156 30V150M254 30V150M352 30V150M450 30V150"/></g><path d="M58 130 C110 122 126 92 166 105 S223 132 255 87 S322 78 350 94 S407 52 450 48" fill="none" stroke="url(#chartLine)" stroke-width="4" stroke-linecap="round"/><path d="M58 138 C120 136 163 132 215 125 S310 113 360 90 S408 78 450 69" fill="none" stroke="#ffbd73" stroke-width="2.5" stroke-linecap="round"/><g fill="#e7fbff"><circle cx="166" cy="105" r="4"><animate attributeName="r" values="3;6;3" dur="1.5s" repeatCount="indefinite"/></circle><circle cx="350" cy="94" r="4"><animate attributeName="r" values="3;6;3" dur="1.5s" begin="-.7s" repeatCount="indefinite"/></circle></g><text x="24" y="25" fill="#8de9dc" font-size="10" letter-spacing="2">PERFORMANCE LAB</text><text x="372" y="25" fill="#a9c9ff" font-size="10">LIVE READINGS</text><text x="60" y="168" fill="#9ab8d5" font-size="9">DELIVERY</text><text x="390" y="168" fill="#ffbd73" font-size="9">LATENCY</text></svg>`;
}
function protocolGuideSvg(step) {
  const paths = [
    "M110 225 Q200 90 300 100",
    "M300 100 Q450 38 690 225",
    "M110 225 Q200 90 300 100 Q450 38 690 225",
    "M110 225 Q200 90 300 100 Q450 38 690 225",
  ];
  const labels = ["HOME ADDRESS", "CARE-OF ADDRESS", "ENCAPSULATED IPv4", "DECAPSULATE + DELIVER"];
  const path = paths[Math.min(step, paths.length - 1)];
  return `<svg viewBox="0 0 800 300" class="protocol-guide-svg" aria-label="${labels[step]}"><defs><linearGradient id="guideProtocolTube" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#6d9cff"/><stop offset=".52" stop-color="#c2a3ff"/><stop offset="1" stop-color="#62d8c5"/></linearGradient></defs><path d="${path}" class="protocol-guide-glow"/><path d="${path}" class="protocol-guide-tube"/><image href="assets/network-server.png" x="64" y="168" width="92" height="94"/><image href="assets/home-network-hub.png" x="254" y="38" width="92" height="92"/><image href="assets/cell-signal-tower.png" x="460" y="143" width="66" height="112"/><image href="assets/mobile-node-device.png" x="650" y="168" width="92" height="94"/><text class="protocol-svg-label" x="110" y="282">CORRESPONDENT</text><text class="protocol-svg-label" x="300" y="30">HOME AGENT</text><text class="protocol-svg-label" x="493" y="278">FOREIGN AGENT</text><text class="protocol-svg-label" x="696" y="282">MOBILE NODE</text><g class="protocol-guide-packets"><circle r="7"><animateMotion dur="3.2s" repeatCount="indefinite" path="${path}"/></circle><circle r="5"><animateMotion dur="3.2s" begin="-1.1s" repeatCount="indefinite" path="${path}"/></circle><circle r="4"><animateMotion dur="3.2s" begin="-2.2s" repeatCount="indefinite" path="${path}"/></circle></g><g class="protocol-header-pills"><rect x="350" y="150" width="136" height="28" rx="14"/><text x="418" y="168">${labels[step]}</text></g></svg>`;
}
function protocolSimulationPage() {
  const guide = [
    ["The Home Address never changes.", "A correspondent sends an IPv4 packet to the mobile node's permanent Home Address. The Home Agent is ready to intercept it when the node leaves home.", "HOME ADDRESS · 01"],
    ["A new network gives the node a Care-of Address.", "After entering the foreign network, the mobile node registers a temporary Care-of Address and tells the Home Agent where it can be reached now.", "CARE-OF ADDRESS · 02"],
    ["The Home Agent builds a tunnel.", "The original IPv4 packet stays intact while an outer IPv4 header is added. This is encapsulation: the tunnel carries the packet toward the Care-of Address.", "ENCAPSULATION + TUNNEL · 03"],
    ["The foreign side unwraps and delivers.", "The Foreign Agent removes the outer header, decapsulates the packet, and sends the original data to the mobile node. The session keeps its identity while the attachment changes.", "DECAPSULATION · 04"],
  ];
  if (protocolGuideStep < guide.length) {
    const [title, copy, label] = guide[protocolGuideStep];
    return `<section class="protocol-page protocol-guide-page"><div class="protocol-topbar">${simulationBackButton()}<span>GUIDED PACKET JOURNEY · 0${protocolGuideStep + 1} / 04</span><button class="protocol-skip" id="skipProtocolGuideTop">Skip guide</button></div><div class="protocol-guide-intro"><div class="eyebrow">MOBILE IPv4 · PACKETOPIA</div><h1>Follow one packet<br><span>across a handoff.</span></h1><p>Learn the four moves behind a Mobile IPv4 handoff before opening the live model.</p></div><section class="protocol-guide-card"><div class="protocol-guide-copy"><span class="protocol-step-label">${label}</span><h2>${title}</h2><p>${copy}</p><div class="protocol-teach-note"><i>i</i><span>Every moving capsule is an IPv4 packet; the violet tube is the tunnel.</span></div></div><div class="protocol-guide-art">${protocolGuideSvg(protocolGuideStep)}</div></section><div class="protocol-guide-controls"><button class="button-secondary" id="previousProtocolGuide" ${protocolGuideStep === 0 ? "disabled" : ""}>← Previous</button><button class="button-secondary protocol-skip" id="skipProtocolGuide">Skip guide</button><button class="button-primary" id="nextProtocolGuide">${protocolGuideStep === guide.length - 1 ? "Open live simulation →" : "Next state →"}</button></div></section>`;
  }
  return `<section class="protocol-page protocol-live-page"><div class="protocol-topbar">${simulationBackButton()}<span>LIVE MOBILE IPv4 MODEL</span><button class="protocol-replay" id="replayProtocolGuide">Replay guide</button></div><div class="protocol-live-heading"><div><div class="eyebrow">MOBILE IPv4 · LIVE HANDOFF</div><h1>Keep the packet moving.<br><span>Keep its identity stable.</span></h1><p>Move the node into the foreign network and watch the Home Agent encapsulate, tunnel, and deliver the same IPv4 packet through its Care-of Address.</p></div><div class="protocol-live-badge" id="protocolState"><i></i>HOME NETWORK ACTIVE</div></div><section class="protocol-stage-card"><div class="protocol-stage-bar"><span>PACKET ROUTE · LIVE</span><span id="protocolStageReadout">HOME ADDRESS → HOME AGENT</span></div><div class="protocol-scene" id="protocolScene"><svg id="protocolSvg" viewBox="0 0 900 360" preserveAspectRatio="none" aria-label="Animated Mobile IPv4 handoff diagram"><defs><linearGradient id="protocolTube" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#6698ff"/><stop offset=".5" stop-color="#bc9cff"/><stop offset="1" stop-color="#64d9c5"/></linearGradient></defs><path class="protocol-route-glow" d="M122 235 Q206 92 292 104"/><path class="protocol-route-core" d="M122 235 Q206 92 292 104"/><path id="protocolTunnelPath" class="protocol-route-glow protocol-route-tunnel" d="M292 104 Q440 48 710 235"/><path id="protocolTunnelCore" class="protocol-route-core protocol-route-tunnel" d="M292 104 Q440 48 710 235"/><path id="protocolDeliveryPath" class="protocol-route-core protocol-route-delivery" d="M604 235 Q655 200 710 235"/><circle class="protocol-node-halo" cx="292" cy="104" r="43"/><circle class="protocol-node-halo protocol-node-halo-foreign" cx="604" cy="235" r="40"/><image class="protocol-scene-asset" href="assets/network-server.png" x="72" y="185" width="90" height="92"/><image class="protocol-scene-asset" href="assets/home-network-hub.png" x="248" y="54" width="88" height="88"/><image class="protocol-scene-asset" href="assets/cell-signal-tower.png" x="566" y="172" width="64" height="104"/><image id="protocolMobileAsset" class="protocol-scene-asset protocol-mobile-asset" href="assets/mobile-node-device.png" x="666" y="182" width="88" height="92"/><text class="protocol-scene-label" x="117" y="306">CORRESPONDENT</text><text class="protocol-scene-label" x="292" y="36">HOME AGENT</text><text class="protocol-scene-label" x="604" y="306">FOREIGN AGENT</text><text id="protocolMobileLabel" class="protocol-scene-label" x="710" y="306">MOBILE NODE</text><g id="protocolPackets" class="protocol-packets"></g><g class="protocol-scene-pill"><rect x="355" y="145" width="190" height="34" rx="17"/><text id="protocolTunnelLabel" x="450" y="167">IPv4 PACKET · HOME</text></g></svg><div class="protocol-scene-callout" id="protocolSceneCallout"><b>Permanent identity</b><span>The packet is addressed to the Home Address.</span></div></div><div class="protocol-position-row"><label for="protocolPosition"><span>Move the mobile node into the foreign network</span><output id="protocolPositionOut">18% · HOME NETWORK</output></label><input id="protocolPosition" type="range" min="0" max="100" value="18"></div></section><section class="protocol-layers"><div class="protocol-layer-head"><span>PACKET INSPECTOR</span><b id="protocolLayerStatus">Original IPv4 packet</b></div><div class="protocol-layer-grid"><article class="protocol-layer is-active" id="protocolLayerOriginal"><span>01</span><i>IPv4</i><strong>Home Address</strong><small>Permanent identity</small></article><article class="protocol-layer" id="protocolLayerCoa"><span>02</span><i>REGISTRATION</i><strong id="protocolCoaValue">Care-of Address pending</strong><small>Current point of attachment</small></article><article class="protocol-layer" id="protocolLayerTunnel"><span>03</span><i>TUNNEL</i><strong id="protocolTunnelValue">Outer header waiting</strong><small>Encapsulated toward CoA</small></article><article class="protocol-layer" id="protocolLayerDelivery"><span>04</span><i>DELIVERY</i><strong id="protocolDeliveryValue">Home Agent ready</strong><small>Foreign Agent decapsulates</small></article></div></section><section class="protocol-readings"><div><span>HOME ADDRESS</span><strong>10.24.8.17</strong><small>never changes during the move</small></div><div><span>CURRENT ATTACHMENT</span><strong id="protocolAttachment">Home Agent</strong><small id="protocolAttachmentCopy">The home network is delivering normally.</small></div><div><span>PACKET STATE</span><strong id="protocolPacketState">ORIGINAL IPv4</strong><small id="protocolPacketCopy">No outer header is needed yet.</small></div></section><section class="protocol-explanation"><div class="protocol-explanation-icon">↗</div><div><span class="eyebrow">WHAT IS HAPPENING?</span><h2 id="protocolExplanationTitle">The Home Agent is waiting for the node.</h2><p id="protocolExplanation">Move the slider slowly. As the node enters the foreign network, a Care-of Address appears and the packet gains an outer tunnel header.</p></div></section></section>`;
}
function bindProtocolSimulation() {
  if (simMode !== "protocol") return;
  const next = $("#nextProtocolGuide"), previous = $("#previousProtocolGuide"), skip = $$("#skipProtocolGuide, #skipProtocolGuideTop");
  if (next) next.onclick = () => { protocolGuideStep = Math.min(4, protocolGuideStep + 1); render(); };
  if (previous) previous.onclick = () => { protocolGuideStep = Math.max(0, protocolGuideStep - 1); render(); };
  skip.forEach((button) => button.onclick = () => { protocolGuideStep = 4; render(); });
  const replay = $("#replayProtocolGuide");
  if (replay) replay.onclick = () => { protocolGuideStep = 0; render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const position = $("#protocolPosition");
  if (!position) return;
  const packets = $("#protocolPackets"), mobile = $("#protocolMobileAsset"), mobileLabel = $("#protocolMobileLabel");
  const ns = "http://www.w3.org/2000/svg";
  const updatePackets = (path, foreign) => {
    packets.replaceChildren();
    for (let i = 0; i < 8; i++) {
      const packet = document.createElementNS(ns, "image");
      packet.setAttribute("href", "assets/data-packet-capsule.png");
      packet.setAttribute("width", foreign ? "30" : "34"); packet.setAttribute("height", foreign ? "19" : "22"); packet.setAttribute("x", "-15"); packet.setAttribute("y", "-10"); packet.classList.add("protocol-packet");
      const motion = document.createElementNS(ns, "animateMotion");
      motion.setAttribute("dur", `${foreign ? 3.25 : 2.7}s`); motion.setAttribute("begin", `-${(i * .34).toFixed(2)}s`); motion.setAttribute("repeatCount", "indefinite"); motion.setAttribute("path", path); packet.appendChild(motion); packets.appendChild(packet);
    }
  };
  const update = () => {
    const p = +position.value, foreign = p >= 58, transition = p >= 42 && !foreign, mobileX = Math.round(240 + p * 4.65), fullPath = `M122 235 Q206 92 292 104 Q440 48 ${mobileX} 235`;
    mobile.setAttribute("x", String(mobileX - 44)); mobileLabel.setAttribute("x", String(mobileX));
    $("#protocolTunnelPath").setAttribute("d", `M292 104 Q440 48 ${mobileX} 235`); $("#protocolTunnelCore").setAttribute("d", `M292 104 Q440 48 ${mobileX} 235`); $("#protocolDeliveryPath").setAttribute("d", `M604 235 Q${Math.max(620, mobileX - 35)} 198 ${mobileX} 235`);
    $("#protocolDeliveryPath").classList.toggle("is-active", foreign); $("#protocolTunnelPath").classList.toggle("is-active", transition || foreign); $("#protocolTunnelCore").classList.toggle("is-active", transition || foreign);
    $("#protocolState").innerHTML = `<i></i>${foreign ? "FOREIGN NETWORK ACTIVE" : transition ? "HANDOFF IN PREPARATION" : "HOME NETWORK ACTIVE"}`; $("#protocolPositionOut").textContent = `${p}% · ${foreign ? "FOREIGN NETWORK" : transition ? "HANDOFF ZONE" : "HOME NETWORK"}`; $("#protocolStageReadout").textContent = foreign ? "HOME ADDRESS → HA → TUNNEL → CoA" : transition ? "HOME ADDRESS → HOME AGENT → TUNNEL" : "HOME ADDRESS → HOME AGENT"; $("#protocolTunnelLabel").textContent = foreign ? "OUTER IPv4 · CoA 172.16.4.22" : transition ? "ENCAPSULATING · REGISTERING CoA" : "IPv4 PACKET · HOME";
    $("#protocolSceneCallout").innerHTML = foreign ? "<b>Decapsulate and deliver</b><span>The Foreign Agent removes the outer header and hands the original packet to the node.</span>" : transition ? "<b>Building the tunnel</b><span>The Home Agent is wrapping the original packet toward the new Care-of Address.</span>" : "<b>Permanent identity</b><span>The packet is addressed to the Home Address.</span>";
    $("#protocolLayerCoa").classList.toggle("is-active", transition || foreign); $("#protocolLayerTunnel").classList.toggle("is-active", transition || foreign); $("#protocolLayerDelivery").classList.toggle("is-active", foreign); $("#protocolCoaValue").textContent = foreign || transition ? "172.16.4.22" : "Care-of Address pending"; $("#protocolTunnelValue").textContent = foreign || transition ? "Outer IPv4 header added" : "Outer header waiting"; $("#protocolDeliveryValue").textContent = foreign ? "Foreign Agent delivers" : "Foreign Agent ready"; $("#protocolLayerStatus").textContent = foreign ? "Decapsulated at the Foreign Agent" : transition ? "Encapsulated in a tunnel" : "Original IPv4 packet";
    $("#protocolAttachment").textContent = foreign ? "Foreign Agent" : transition ? "Registering CoA" : "Home Agent"; $("#protocolAttachmentCopy").textContent = foreign ? "The visited network now delivers the session." : transition ? "The node is crossing into the visited network." : "The home network is delivering normally."; $("#protocolPacketState").textContent = foreign ? "DECAPSULATED" : transition ? "ENCAPSULATED" : "ORIGINAL IPv4"; $("#protocolPacketCopy").textContent = foreign ? "Outer header removed at the foreign edge." : transition ? "Outer header carries the packet toward the CoA." : "No outer header is needed yet."; $("#protocolExplanationTitle").textContent = foreign ? "The Foreign Agent completes the handoff." : transition ? "The Home Agent is tunnelling the packet." : "The Home Agent is waiting for the node."; $("#protocolExplanation").textContent = foreign ? "The mobile node has a Care-of Address. The Foreign Agent decapsulates the tunneled IPv4 packet and delivers the original data without changing its Home Address." : transition ? "The node is entering a new network. Mobile IPv4 keeps the original destination while the Home Agent adds an outer header for the temporary route." : "Move the node toward the right. Its permanent Home Address stays the same even before the handoff begins.";
    updatePackets(fullPath, foreign);
  };
  position.oninput = update; update();
}

/* Experiment 04 v2 — reference-grade guided Mobile IPv4 lesson. */
function protocolReferenceGradePage() {
  const steps = [
    { short:"At home", type:"SETUP", title:"The mobile node begins at home", body:"The Mobile Node (MN) is attached to its Home Network. Its permanent Home Address is 10.24.8.17, and normal packets reach it without a tunnel.", status:"HOME NETWORK", metric:["HOME","—","DIRECT"], path:"home", note:"The Home Address identifies the node throughout the entire lesson." },
    { short:"Move", type:"MOBILITY", title:"The node crosses into a foreign network", body:"The MN changes its point of attachment. The Home Address remains unchanged, but the network now needs a temporary way to locate the device.", status:"HANDOFF DETECTED", metric:["MOVING","—","PAUSED"], path:"move", note:"A handoff changes attachment—not the permanent identity." },
    { short:"Get CoA", type:"ADDRESSING", title:"A Care-of Address marks the new location", body:"The Foreign Agent advertises the visited network and offers the Care-of Address 172.16.4.22. This address represents the MN's current attachment.", status:"CoA ACQUIRED", metric:["FOREIGN","172.16.4.22","LOCAL"], path:"coa", note:"The CoA is temporary. The Home Address stays 10.24.8.17." },
    { short:"Register", type:"CONTROL", title:"The new location is registered", body:"The MN registers its Care-of Address through the Foreign Agent. The Home Agent creates a binding from 10.24.8.17 to 172.16.4.22.", status:"BINDING ACTIVE", metric:["FOREIGN","172.16.4.22","CONTROL"], path:"register", note:"Binding: Home Address → current Care-of Address." },
    { short:"Incoming", type:"PACKET", title:"The correspondent sends to the Home Address", body:"The Correspondent Node does not need to know where the MN moved. It sends the original IPv4 packet to 10.24.8.17, so the packet first reaches the Home Agent.", status:"PACKET INTERCEPTED", metric:["FOREIGN","172.16.4.22","CN → HA"], path:"incoming", note:"The original destination is still the Home Address." },
    { short:"Encapsulate", type:"TUNNEL", title:"The Home Agent wraps the original packet", body:"The Home Agent adds a second, outer IPv4 header. Its destination is the Care-of Address; the original Home-Address packet remains untouched inside.", status:"IP-IN-IP", metric:["FOREIGN","172.16.4.22","ENCAPSULATED"], path:"encap", note:"Outer: HA → CoA. Inner: CN → Home Address." },
    { short:"Deliver", type:"DELIVERY", title:"The tunnel ends at the foreign network", body:"The Foreign Agent removes the outer header and delivers the original packet to the MN. The ongoing conversation continues on the visited network.", status:"DELIVERED", metric:["FOREIGN","172.16.4.22","DECAPSULATED"], path:"deliver", note:"Decapsulation reveals the original packet again." },
    { short:"Reply", type:"RETURN", title:"The mobile node sends a reply", body:"The MN sends a reply toward the Correspondent Node. In this base model it leaves through the visited network while the MN keeps its Home Address as its communication identity.", status:"SESSION CONTINUES", metric:["FOREIGN","172.16.4.22","MN → CN"], path:"reply", note:"Both directions now work while the MN remains away from home." },
  ];
  protocolGuideStep = Math.max(0, Math.min(steps.length - 1, protocolGuideStep));
  const s = steps[protocolGuideStep];
  const routeMap = {
    home:"M438 153 Q420 160 390 160", move:"M440 152 Q500 190 550 225", coa:"M655 297 Q610 262 565 250", register:"M655 297 Q610 262 565 250 Q500 110 438 153", incoming:"M120 292 Q260 145 438 153", encap:"M120 292 Q260 145 438 153 Q510 100 565 250", deliver:"M120 292 Q260 145 438 153 Q510 100 565 250 Q615 260 655 297", reply:"M655 297 Q600 345 470 340 Q285 345 120 292"
  };
  const path = routeMap[s.path];
  const isTunnel = ["encap","deliver"].includes(s.path);
  const packetCount = s.path === "move" ? 0 : 3;
  const mobileTransform = protocolGuideStep === 0 ? "translate(-215 -145)" : protocolGuideStep === 1 ? "translate(-105 -72)" : "";
  const scene = `<svg class="wks-network-svg" viewBox="0 0 760 390" aria-label="Mobile IPv4 ${s.title}"><defs><linearGradient id="wksRoute" x1="0" x2="1"><stop stop-color="#788fc3"/><stop offset=".48" stop-color="#9c80ba"/><stop offset="1" stop-color="#6ea88d"/></linearGradient><filter id="wksShadow"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-opacity=".14"/></filter></defs><path class="wks-map-line" d="M120 292 Q260 145 438 153 Q510 100 565 250 Q615 260 655 297"/><path class="wks-active-glow ${isTunnel ? "tunnel" : ""}" d="${path}"/><path class="wks-active-route" d="${path}"/><g class="wks-node correspondent"><image href="assets/handoff-correspondent.svg" x="55" y="226" width="130" height="130"/><text x="120" y="374">CORRESPONDENT</text></g><g class="wks-node home-agent"><image href="assets/handoff-home-agent.svg" x="373" y="83" width="130" height="130"/><text x="438" y="228">HOME AGENT</text></g><g class="wks-node foreign-agent"><image href="assets/handoff-foreign-agent.svg" x="505" y="186" width="120" height="120"/><text x="565" y="326">FOREIGN AGENT</text></g><g class="wks-node mobile-node" transform="${mobileTransform}"><image href="assets/handoff-mobile-node.svg" x="600" y="231" width="110" height="110"/><text x="655" y="363">MOBILE NODE</text></g>${packetCount ? `<g class="wks-packets">${Array.from({length:packetCount},(_,i)=>`<image href="assets/handoff-packet.svg" width="31" height="20" x="-15" y="-10"><animateMotion dur="3.2s" begin="-${(i*1.06).toFixed(2)}s" repeatCount="indefinite" path="${path}"/></image>`).join("")}</g>` : ""}${isTunnel ? '<g class="wks-tunnel-label"><rect x="442" y="82" width="146" height="26" rx="5"/><text x="515" y="99">IP-IN-IP → 172.16.4.22</text></g>' : ""}</svg>`;
  const nav = steps.map((x,i)=>`<button data-protocol-step="${i}" class="${i===protocolGuideStep?"active":""} ${i<protocolGuideStep?"done":""}" title="${x.title}"><b>${i+1}</b><span>${x.short}</span></button>`).join("");
  const goals = ["Recognise Home and Care-of Addresses","Follow correspondent-to-mobile delivery","See encapsulation and decapsulation","Trace the mobile node's reply"];
  return `<section class="wks-shell"><header class="wks-top"><button class="wks-brand" data-route="simulations"><span class="wks-brand-mark">P</span><b>Packet<span>opia</span></b></button><nav><button class="active">Learn</button><button data-route="learning">Lessons</button><button data-route="simulations">Simulations</button></nav><div class="wks-top-actions"><span>EXP 04 / MOBILE IPv4</span><button id="replayProtocolGuide">↻ Replay</button><button id="pauseProtocolGuide">Ⅱ Pause</button></div></header><div class="wks-body"><aside class="wks-sidebar"><div class="wks-sidebar-title"><span>Experiment</span><b>04. Mobile IPv4</b><small>${protocolGuideStep+1} / ${steps.length} steps</small></div><div class="wks-side-list">${steps.map((x,i)=>`<button data-protocol-step="${i}" class="${i===protocolGuideStep?"active":""} ${i<protocolGuideStep?"done":""}"><i>${i<protocolGuideStep?"✓":i+1}</i><span>${x.short}<small>${x.type}</small></span></button>`).join("")}</div><div class="wks-progress"><span>PROGRESS</span><b>${Math.round((protocolGuideStep+1)/steps.length*100)}%</b><i><em style="width:${(protocolGuideStep+1)/steps.length*100}%"></em></i></div></aside><main class="wks-main"><header class="wks-lesson-head"><div><p>DATA COMMUNICATION & NETWORKS / EXPERIMENT 4 OF 4</p><h1>Mobile IPv4 Handoff</h1><span>10 min&nbsp;&nbsp; Intermediate&nbsp;&nbsp; ${steps.length} steps</span><small>How a moving node keeps its identity, receives packets, and replies.</small></div></header><section class="wks-hud"><article><span>ATTACHMENT</span><b>${s.metric[0]}</b></article><article><span>CARE-OF ADDRESS</span><b>${s.metric[1]}</b></article><article><span>PACKET STATE</span><b>${s.metric[2]}</b></article></section><section class="wks-sim-card"><div class="wks-scene"><canvas id="handoffDepthCanvas" aria-hidden="true"></canvas><div class="wks-network-label"><span>LIVE NETWORK</span><b>${s.status}</b></div>${scene}<div class="wks-legend"><span><i class="data"></i>original packet</span><span><i class="control"></i>mobility control</span><span><i class="tunnel"></i>tunnel</span></div></div><div class="wks-timeline"><div><span>IN THIS SIMULATION</span><b>Step ${protocolGuideStep+1} of ${steps.length}</b></div><nav>${nav}</nav></div></section></main><aside class="wks-guide"><section class="wks-guide-card"><span>STEP ${protocolGuideStep+1} / ${steps.length} &nbsp; ${s.type}</span><h2>${s.title}</h2><p>${s.body}</p><div class="wks-note"><b>KEY IDEA</b><p>${s.note}</p></div><div class="wks-guide-buttons"><button id="previousProtocolGuide" ${protocolGuideStep===0?"disabled":""}>← Back</button><button id="nextProtocolGuide">${protocolGuideStep===steps.length-1?"Restart":"Next: "+steps[protocolGuideStep+1].short} →</button></div><small>← → step &nbsp; · &nbsp; R replay &nbsp; · &nbsp; Space pause</small></section><section class="wks-goals"><span>YOU'LL LEARN</span>${goals.map((g,i)=>`<label class="${protocolGuideStep>=i*2+1?"done":""}"><i>${protocolGuideStep>=i*2+1?"✓":""}</i>${g}</label>`).join("")}</section></aside></div></section>`;
}
function initProtocolThreeDepth() {
  const canvas = document.querySelector("#handoffDepthCanvas");
  if (!canvas || !window.THREE) return;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-8,8,4.5,-4.5,.1,100), renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7)); renderer.setSize(canvas.clientWidth,canvas.clientHeight,false); camera.position.set(8,8,9); camera.lookAt(0,0,0);
  const grid = new THREE.GridHelper(18,18,0x9b8b78,0xc8b9a7); grid.material.transparent=true; grid.material.opacity=.2; scene.add(grid);
  const dots = new THREE.Group(); for(let x=-7;x<=7;x+=2) for(let z=-3;z<=3;z+=2){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),new THREE.MeshBasicMaterial({color:0x9b8b78,transparent:true,opacity:.42}));m.position.set(x,.03,z);dots.add(m);} scene.add(dots);
  renderer.render(scene,camera); canvas._threeRenderer=renderer;
}
function bindProtocolReferenceGrade() {
  if (simMode !== "protocol") return;
  let paused=false;
  const change=(n)=>{protocolGuideStep=(n+8)%8;render();};
  const next=$("#nextProtocolGuide"), prev=$("#previousProtocolGuide"), replay=$("#replayProtocolGuide"), pause=$("#pauseProtocolGuide");
  if(next) next.onclick=()=>change(protocolGuideStep===7?0:protocolGuideStep+1);
  if(prev) prev.onclick=()=>change(protocolGuideStep-1);
  if(replay) replay.onclick=()=>change(0);
  $$("[data-protocol-step]").forEach(b=>b.onclick=()=>change(+b.dataset.protocolStep));
  if(pause) pause.onclick=()=>{paused=!paused;const svg=document.querySelector(".wks-network-svg");if(paused)svg?.pauseAnimations?.();else svg?.unpauseAnimations?.();pause.textContent=paused?"▶ Resume":"Ⅱ Pause";};
  window.onkeydown=(e)=>{if(route!=="sim"||simMode!=="protocol")return;if(e.key==="ArrowRight")change(protocolGuideStep===7?0:protocolGuideStep+1);if(e.key==="ArrowLeft")change(protocolGuideStep-1);if(e.key.toLowerCase()==="r")change(0);if(e.code==="Space"){e.preventDefault();pause?.click();}};
  requestAnimationFrame(()=>{initProtocolThreeDepth();if(window.gsap){gsap.from(".wks-network-svg .wks-node",{y:12,opacity:0,duration:.55,stagger:.07,ease:"power2.out"});gsap.from(".wks-active-route, .wks-active-glow",{opacity:0,duration:.65,ease:"power2.out"});gsap.from(".wks-guide-card > *",{x:12,opacity:0,duration:.38,stagger:.035,ease:"power2.out"});}});
}
function simulationBackButton() {
  const target = simulationReturnRoute === "player" || simulationReturnRoute === "learning" ? simulationReturnRoute : "simulations";
  const label = target === "player" ? "← Back to lesson" : target === "learning" ? "← Back to learning path" : "← Back to simulations";
  return `<button class="button-secondary" data-route="${target}">${label}</button>`;
}
function simulationPage() {
  if (simMode === "performance") return performanceSimulationPage();
  if (simMode === "loss") return lossSimulationPage();
  if (simMode === "movement") return movementSimulationPage();
  if (simMode === "routing") return routingSimulationPage();
  if (simMode === "protocol") return protocolSimulationPage();
  const titles = {
    movement: "Mobile Node Movement",
    routing: "Triangular Routing vs Direct Routing",
    loss: "Handoff Delay & Packet Loss",
    performance: "Handoff Performance Analysis",
    protocol: "Mobile IPv4 Handoff",
  };
  const intro = {
    movement:
      "Move the mobile node between networks and inspect session continuity and packet delivery.",
    routing:
      "Switch routing modes and compare route length, hop count, and simulated delay.",
    loss: "Tune interruption and packet loss to see how delivery and recovery change.",
    performance:
      "Run multiple scenarios and compare their measured results using the chart and experiment log.",
    protocol:
      "Follow a Mobile IPv4 packet as it keeps its Home Address, learns a Care-of Address, and travels through a tunnel.",
  };
  return `<section class="sim-workspace"><div class="workspace-top"><div><div class="crumb">SIMULATION LAB / <span>${simMode.toUpperCase()}</span></div><div class="eyebrow">${simulations.find((s) => s.id === simMode)?.index || "EXPERIMENT"}</div><h1>${titles[simMode]}</h1><p>${intro[simMode]}</p></div><div class="workspace-actions"><button class="button-secondary" data-route="simulations">← All experiments</button><button class="button-secondary" id="resetSim">↻ Reset</button></div></div><div class="sim-workspace-grid"><section class="topology-panel"><div class="panel-head"><h3>LIVE NETWORK TOPOLOGY</h3><span class="live-pill"><i class="status-dot"></i><span id="liveStatus">READY</span></span></div><div class="topology-canvas" id="topologyCanvas">${topologySvg()}</div><div class="topology-legend"><span><i class="legend-dot" style="background:var(--blue)"></i>HOME NETWORK</span><span><i class="legend-dot" style="background:var(--cyan)"></i>FOREIGN NETWORK</span><span><i class="legend-dot" style="background:var(--violet)"></i>CORE / TUNNEL</span><span><i class="legend-dot" style="background:var(--amber)"></i>SERVER</span></div></section><aside class="control-panel"><div class="panel-head"><h3>EXPERIMENT CONTROLS</h3><small>MODEL PARAMETERS</small></div><div class="control-body"><div class="control-group"><label>Network scenario <output id="networkModeOut">Single</output></label><div class="segmented"><button data-network-mode="single" class="${networkMode === "single" ? "selected" : ""}">Single</button><button data-network-mode="multi" class="${networkMode === "multi" ? "selected" : ""}">Multiple</button></div></div><div class="control-group"><label>Handoff delay <output id="delayOut">180 ms</output></label><input id="delayRange" type="range" min="50" max="800" step="10" value="180"></div><div class="control-group"><label>Packet loss probability <output id="lossOut">5%</output></label><input id="lossRange" type="range" min="0" max="40" step="1" value="5"></div><div class="control-group"><label>Packet generation rate <output id="rateOut">4 / sec</output></label><input id="rateRange" type="range" min="1" max="10" step="1" value="4"></div>${simMode === "routing" ? `<div class="control-group"><label>Routing mode</label><div class="segmented"><button data-routing="triangular" class="selected">Triangular</button><button data-routing="direct">Direct</button></div></div>` : ""}<div class="control-row"><button class="primary-control" id="startSim">▶ Start traffic</button><button id="moveNode">⇢ Move node</button><button id="sendPacket">＋ Send packet</button><button id="showTunnel">⌁ Show tunnel</button></div></div></aside></div><div class="metrics-grid"><div class="metric-card"><span>PACKETS SENT</span><strong id="sentMetric">${sent}</strong></div><div class="metric-card"><span>DELIVERED</span><strong id="receivedMetric">${received}</strong></div><div class="metric-card"><span>PACKETS LOST</span><strong id="lostMetric">${lost}</strong></div><div class="metric-card"><span>HANDOFF TIME</span><strong id="handoffMetric">${handoffMs} ms</strong></div></div><div class="below-sim-grid"><section class="chart-panel"><div class="panel-head"><h3>RUN PERFORMANCE</h3><small>DELIVERED PACKETS BY RUN</small></div><div class="chart-wrap"><canvas id="performanceChart" width="600" height="230"></canvas></div></section><section class="topology-panel"><div class="panel-head"><h3>EXPERIMENT LOG</h3><small id="runLabel">RUN ${String(runCount + 1).padStart(2, "0")}</small></div><div class="event-log" id="eventLog">${eventLog.length ? eventLog.map(logRow).join("") : '<div class="log-entry"><time>00:00</time><span>Lab ready. Start traffic to begin your experiment.</span></div>'}</div></section></div><section class="metrics-panel" style="margin-top:18px"><div class="panel-head"><h3>EXPERIMENT REPORT</h3><small>GENERATED FROM THIS RUN</small></div><div class="report-text" id="reportText"><strong>Awaiting first run.</strong> Start traffic, trigger a handoff, and your report will summarise the observed model behaviour.</div><div class="report-actions"><button id="downloadReport">↓ Download report</button><button id="saveRun">＋ Save run to comparison</button><button id="clearRuns">Clear comparisons</button></div></section></section>`;
}
function seamlessSimulationPage() {
  return `<section class="seamless-lab"><div class="seamless-topbar">${simulationBackButton()}<span>EXPERIMENT 05 · CONTINUITY LAB</span></div><div class="seamless-heading"><div><div class="eyebrow">REAL-WORLD MOBILE HANDOFF</div><h1>Keep the call alive<br><span>while the node moves.</span></h1><p>Move the device through two overlapping cells. Watch the network prepare the next tower before the current signal fades.</p></div><span class="live-pill"><i class="status-dot"></i><b id="seamlessStatus">CONNECTED</b></span></div><section class="seamless-stage"><div class="seamless-stage-head"><span class="graph-kicker">LIVE RADIO SCENE</span><span id="seamlessPhase">HOME CELL ACTIVE</span></div><div class="seamless-scene" id="seamlessScene"><div class="cell cell-home"><span></span><b>HOME CELL</b></div><div class="cell cell-foreign"><span></span><b>FOREIGN CELL</b></div><div class="seamless-road"></div><div class="seamless-tower tower-left"><i></i><b>A</b></div><div class="seamless-tower tower-right"><i></i><b>B</b></div><div class="seamless-phone" id="seamlessPhone"><span>▰</span><small>mobile node</small></div><svg class="seamless-links" viewBox="0 0 900 300" preserveAspectRatio="none"><path d="M150 150 Q450 24 750 150"/><path d="M150 150 Q450 276 750 150"/><g id="seamlessPackets"></g></svg><div class="seamless-badge" id="seamlessBadge">A SERVING</div></div><div class="seamless-move-row"><label>Move the device <output id="seamlessPositionOut">18%</output><input id="seamlessPosition" type="range" min="0" max="100" value="18"></label><button class="button-secondary" id="seamlessPlay">▶ Auto move</button></div></section><aside class="seamless-controls"><div><span class="graph-kicker">NETWORK CONDITIONS</span><h2>Shape a smooth handoff</h2><p>Small changes immediately reshape signal overlap and continuity.</p></div><label>Handoff margin <output id="seamlessMarginOut">18 dB</output><input id="seamlessMargin" type="range" min="5" max="30" value="18"></label><label>Cell overlap <output id="seamlessOverlapOut">62%</output><input id="seamlessOverlap" type="range" min="30" max="85" value="62"></label><label>Network load <output id="seamlessLoadOut">24%</output><input id="seamlessLoad" type="range" min="0" max="90" value="24"></label></aside><section class="seamless-readings"><div><span>SIGNAL QUALITY</span><strong id="seamlessSignal">92%</strong><small>Best serving cell</small></div><div><span>ACTIVE CELL</span><strong id="seamlessCell">Tower A</strong><small id="seamlessCellCopy">Preparing the next cell in the overlap zone.</small></div><div><span>CONTINUITY</span><strong id="seamlessContinuity">STABLE</strong><small id="seamlessContinuityCopy">Packets are buffered before transfer.</small></div></section><section class="seamless-explanation"><div class="explanation-icon">⌁</div><div><span class="graph-kicker">WHAT IS HAPPENING?</span><h2 id="seamlessExplanationTitle">The home cell is serving the device.</h2><p id="seamlessExplanation">As the device approaches the overlap, the neighbouring tower measures a stronger signal and prepares the handoff before the original connection fades.</p></div></section></section>`;
}
function routingGuideSvg(step) {
  const routes = [
    { label: "A packet leaves the server", path: "M145 230H740", cls: "guide-direct" },
    { label: "Triangular routing adds a forwarding stop", path: "M145 230L442 72L740 230", cls: "guide-triangle" },
    { label: "Direct routing removes the detour", path: "M145 230H740", cls: "guide-direct" },
    { label: "Distance and congestion reshape the route", path: "M145 230L442 72L740 230", cls: "guide-triangle" },
  ];
  const route = routes[Math.min(step, routes.length - 1)];
  return `<svg viewBox="0 0 880 300" class="routing-guide-svg" aria-label="${route.label}"><defs><linearGradient id="guideTube" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#4f7df3"/><stop offset=".52" stop-color="#9e8cff"/><stop offset="1" stop-color="#58d6c1"/></linearGradient></defs><path class="guide-tube" d="${route.path}"/><path class="guide-inner ${route.cls}" d="${route.path}"/><image href="assets/network-server.png" x="66" y="164" width="88" height="94"/><image href="assets/home-network-hub.png" x="396" y="12" width="92" height="92"/><image href="assets/mobile-node-device.png" x="697" y="164" width="92" height="92"/><text class="guide-node-label" x="110" y="282">SERVER</text><text class="guide-node-label" x="442" y="28">HOME AGENT</text><text class="guide-node-label" x="743" y="282">MOBILE NODE</text><g class="guide-pulses"><circle r="7"><animateMotion dur="2.4s" repeatCount="indefinite" path="${route.path}"/></circle><circle r="5"><animateMotion dur="2.4s" begin="-.8s" repeatCount="indefinite" path="${route.path}"/></circle><circle r="4"><animateMotion dur="2.4s" begin="-1.5s" repeatCount="indefinite" path="${route.path}"/></circle></g></svg>`;
}
function routingSimulationPage() {
  const guideSteps = [
    ["Start with the packet source", "A server creates a packet and the mobile node is the destination. The tube represents the available network path."],
    ["Triangular routing", "The packet first visits the Home Agent, then travels to the mobile node. That extra leg adds a hop and delay."],
    ["Direct routing", "The packet can take the shorter server-to-node path. Choose a route below to see it update immediately."],
    ["Read the live controls", "Distance changes the destination position and tube length. Congestion slows the stream and fills the tube with more queued packets."],
  ];
  if (routingIntroStep < 4) {
    const [title, copy] = guideSteps[routingIntroStep];
    return `<section class="routing-lab routing-guide-lab"><div class="routing-topbar">${simulationBackButton()}<span>GUIDED ROUTE READING · ${String(routingIntroStep + 1).padStart(2, "0")} / 04</span><button class="button-secondary" id="skipRoutingGuideTop">Skip guide</button></div><div class="routing-guide-heading"><div class="eyebrow">TRIANGULAR VS DIRECT ROUTING</div><h1>See how a packet<br><span>chooses its path.</span></h1><p>Learn the two route shapes before you tune the live network.</p></div><article class="routing-guide-card"><div class="routing-guide-copy"><span class="graph-kicker">STEP ${String(routingIntroStep + 1).padStart(2, "0")}</span><h2>${title}</h2><p>${copy}</p><div class="routing-guide-points"><span><i>01</i>Server creates the packet</span><span><i>02</i>Route carries it forward</span><span><i>03</i>Mobile node receives it</span></div></div><div class="routing-guide-visual">${routingGuideSvg(routingIntroStep)}</div></article><div class="guide-progress routing-guide-progress">${guideSteps.map((_, i) => `<span class="${i <= routingIntroStep ? "is-active" : ""}"></span>`).join("")}</div><div class="guide-actions"><button class="button-secondary" id="previousRoutingGuide" ${routingIntroStep === 0 ? "disabled" : ""}>← Previous</button><button class="guide-skip" id="skipRoutingGuide">Skip guide</button><button class="sim-open" id="nextRoutingGuide">${routingIntroStep === 3 ? "Open live simulation →" : "Next concept →"}</button></div></section>`;
  }
  return `<section class="routing-lab"><div class="routing-topbar">${simulationBackButton()}<span>EXPERIMENT 02 · ROUTING LAB</span><button class="button-secondary" id="resetRoutingLab">↺ Replay guide</button></div><div class="routing-heading"><div><div class="eyebrow">TRIANGULAR VS DIRECT ROUTING</div><h1>Choose the smarter<br><span>path for a packet.</span></h1><p>Switch routes and watch the glass path, packet stream, hop count, and latency respond in real time.</p></div><div class="routing-toggle"><button class="selected" data-route-mode="triangular">Triangular</button><button data-route-mode="direct">Direct</button></div></div><section class="routing-stage"><div class="routing-stage-top"><span class="graph-kicker">LIVE ROUTE MAP · GLASS TUBE NETWORK</span><span id="routingStatus">TRIANGULAR ROUTE ACTIVE</span></div><div class="routing-canvas" id="routingCanvas"><svg viewBox="0 0 900 390" preserveAspectRatio="none"><path id="routingBaseDirect" class="routing-base" d="M110 250H790"/><path id="routingBaseTriangle" class="routing-base" d="M110 250L450 72L790 250"/><path id="directRouteTube" class="route-tube direct-route" d="M110 250H790"/><path id="triangularRouteTube" class="route-tube triangular-route" d="M110 250L450 72L790 250"/><path id="directRouteLine" class="routing-route direct-route" d="M110 250H790"/><path id="triangularRouteLine" class="routing-route triangular-route" d="M110 250L450 72L790 250"/><image class="routing-asset" href="assets/network-server.png" x="55" y="178" width="110" height="112"/><image class="routing-asset" id="routingAgentAsset" href="assets/home-network-hub.png" x="396" y="18" width="108" height="106"/><image class="routing-asset" id="routingMobileAsset" href="assets/mobile-node-device.png" x="736" y="176" width="112" height="112"/><text class="routing-asset-label" x="110" y="322">SERVER</text><text class="routing-asset-label" x="450" y="32">HOME AGENT</text><text class="routing-asset-label" id="routingMobileLabel" x="790" y="322">MOBILE NODE</text><g id="routingPackets"></g></svg><div class="route-callout" id="routeCallout">PACKET → HOME AGENT → MOBILE NODE</div></div><div class="routing-controls"><label>Network distance <output id="routingDistanceOut">70%</output><input id="routingDistance" type="range" min="20" max="100" value="70"></label><label>Core congestion <output id="routingCongestionOut">18%</output><input id="routingCongestion" type="range" min="0" max="60" value="18"></label><span class="routing-live-note"><i class="status-dot"></i>Adjust controls to reshape the stream</span></div></section><section class="routing-metrics"><div><span>ACTIVE ROUTE</span><strong id="routingActiveRoute">Triangular</strong><small id="routingRouteCopy">Traffic passes through the Home Agent.</small></div><div><span>HOP COUNT</span><strong id="routingHops">2 hops</strong><small>Intermediate forwarding points</small></div><div><span>ESTIMATED LATENCY</span><strong id="routingLatency">118 ms</strong><small>Illustrative model reading</small></div></section><section class="routing-explanation"><div class="explanation-icon">↗</div><div><span class="graph-kicker">ROUTING INSIGHT</span><h2 id="routingExplanationTitle">Triangular routing follows the classic mobility path.</h2><p id="routingExplanation">The packet first reaches the Home Agent, then follows a second leg toward the mobile node. Switch to Direct to compare the shorter path.</p></div></section></section>`;
}
function movementSimulationPage() {
  return `<section class="movement-lab"><div class="movement-topbar">${simulationBackButton()}<div class="movement-mode"><button class="selected">Single network</button><button disabled>Multiple networks</button></div><span>EXPERIMENT 01 · NODE MOBILITY</span></div><div class="movement-heading"><div><div class="eyebrow">MOBILE NODE MOVEMENT</div><h1>Follow Packetto<br><span>across the network.</span></h1><p>Move Professor Packetto between coverage areas and watch the active connection, signal strength, and packet route change.</p></div><button class="button-secondary" id="toggleRanges">◎ Show network ranges</button></div><section class="movement-stage"><div class="movement-scene" id="movementScene"><div class="coverage home-range"></div><div class="coverage foreign-range"></div><div class="movement-ground"></div><div class="movement-house"><div class="house-roof"></div><div class="house-body">▣</div><small>HOME NETWORK</small></div><div class="movement-tower home-tower"><i></i><i></i><i></i><b>◉</b><small>HOME TOWER</small></div><div class="movement-office"><div class="office-roof"></div><div class="office-body">▥</div><small>FOREIGN NETWORK</small></div><div class="movement-tower foreign-tower"><i></i><i></i><i></i><b>◉</b><small>FOREIGN TOWER</small></div><svg class="packet-arc" viewBox="0 0 900 420" preserveAspectRatio="none" aria-hidden="true"><path id="packetArcPath" d="M238 222 Q450 28 690 222"/><g id="packetStream"><circle r="5"><animateMotion id="packetMotion1" dur="2.2s" repeatCount="indefinite" path="M238 222 Q450 28 690 222"/></circle><circle r="4"><animateMotion id="packetMotion2" dur="2.2s" begin="-.8s" repeatCount="indefinite" path="M238 222 Q450 28 690 222"/></circle><circle r="3"><animateMotion id="packetMotion3" dur="2.2s" begin="-1.5s" repeatCount="indefinite" path="M238 222 Q450 28 690 222"/></circle></g></svg><div class="packetto" id="packetto"><img src="assets/professor-packetto.png" alt="Professor Packetto"><span>Professor Packetto</span></div><div class="scene-status" id="movementSceneStatus">CONNECTED TO HOME</div></div><div class="movement-control-bar"><label>Move Packetto <output id="movementPositionOut">0%</output><input id="movementPosition" type="range" min="0" max="100" value="0"></label><button class="performance-run-button" id="movePacketto">▶ Start movement</button></div><section class="movement-device-status" aria-label="Packetto mobile device status"><div class="device-status-item"><span class="device-icon signal-icon"><i></i><i></i><i></i><i></i></span><div><small>SIGNAL</small><b id="movementStatusSignal">100%</b></div></div><div class="device-status-item"><span class="device-icon data-icon">↕</span><div><small>MOBILE DATA</small><b id="movementStatusData">5G ACTIVE</b></div></div><div class="device-status-item"><span class="device-icon network-icon">⌁</span><div><small>ATTACHMENT</small><b id="movementStatusNetwork">HOME</b></div></div><div class="device-status-item"><span class="device-icon battery-icon"><i id="movementBatteryFill"></i></span><div><small>BATTERY</small><b id="movementStatusBattery">82%</b></div></div></section></section><section class="movement-readings"><div><span>SIGNAL STRENGTH</span><strong id="movementSignal">100%</strong><div class="reading-bar"><i id="movementSignalBar"></i></div></div><div><span>ACTIVE ATTACHMENT</span><strong id="movementAttachment">Home network</strong><small id="movementAttachmentCopy">Packetto is inside the home coverage area.</small></div><div><span>PACKET ROUTE</span><strong id="movementRoute">Home tower → Packetto</strong><small id="movementPacketCount">Packets flowing normally</small></div></section><section class="movement-explanation"><div class="explanation-icon">⌁</div><div><span class="graph-kicker">WHAT IS HAPPENING?</span><h2 id="movementExplanationTitle">Packetto is starting from home.</h2><p id="movementExplanation">The home tower is delivering packets to the mobile node. Move Packetto toward the office to watch the connection transfer to the foreign network.</p></div></section></section>`;
}
function lossSimulationPage() {
  return `<section class="loss-lab loss-redesign"><div class="loss-topbar"><button class="button-secondary" data-route="simulations">← Back to simulations</button><span>EXPERIMENT 03 · INTERRUPTION LAB</span><button class="button-secondary" id="resetLossLab">↺ Reset</button></div><div class="loss-heading"><div><div class="eyebrow">HANDOFF DELAY &amp; PACKET LOSS</div><h1>See the handoff<br><span>under pressure.</span></h1><p>Follow packets across several network points. Adjust the conditions and watch the route queue, drop, and recover without pressing a run button.</p></div><div class="loss-status"><i class="status-dot"></i><span id="lossLabStatus">LIVE MODEL</span></div></div><div class="loss-dashboard"><section class="loss-stage" id="lossStage"><div class="loss-stage-header"><span class="graph-kicker">MULTI-NODE PACKET ROUTE</span><span id="lossStageTime">00.0 s</span></div><div class="loss-scene-caption"><span class="scene-pill home-pill">SOURCE → HOME PATH</span><span class="scene-line"></span><span class="scene-pill foreign-pill">HANDOFF → MOBILE NODE</span></div><div class="loss-network loss-network-map" id="lossNetworkMap"><svg class="loss-paths" viewBox="0 0 900 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lossTubeGradient" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#5c87f2"/><stop offset=".52" stop-color="#b28eff"/><stop offset="1" stop-color="#56cbb7"/></linearGradient></defs><path class="loss-path-secondary" d="M80 210 C170 118 250 118 338 210 S510 302 600 210 S744 120 840 210"/><path id="lossPathTube" class="loss-path-tube" d="M80 210 C175 112 250 112 345 210 S505 308 600 210 S745 112 840 210"/><path id="lossPathInner" class="loss-path-inner" d="M80 210 C175 112 250 112 345 210 S505 308 600 210 S745 112 840 210"/><g id="lossPackets"></g></svg><div class="loss-handoff-gate" id="lossGate"><span>HANDOFF GATE</span><i>!</i><b>queue / drop zone</b></div><div class="loss-node-card loss-source"><img src="assets/network-server.png" alt="Content server"><b>CONTENT SERVER</b><small>creates packets</small></div><div class="loss-node-card loss-home"><img src="assets/home-network-hub.png" alt="Home network"><b>HOME GATEWAY</b><small>old attachment</small></div><div class="loss-node-card loss-relay"><img src="assets/cell-signal-tower.png" alt="Relay tower"><b>RELAY NODE</b><small>handoff bridge</small></div><div class="loss-node-card loss-mobile"><img src="assets/mobile-node-device.png" alt="Mobile node"><b>MOBILE NODE</b><small>new attachment</small></div><div class="loss-route-status"><span><i class="status-dot"></i><b id="lossRouteState">PACKETS FLOWING</b></span><small id="lossRouteDetail">The active path is clear.</small></div></div><div class="loss-phase-rail"><span class="active">01 <b>CONNECTED</b></span><span>02 <b>INTERRUPTION</b></span><span>03 <b>RECOVERY</b></span></div><div class="loss-timeline"><div><i id="lossTimelineFill"></i></div></div><div class="loss-reading"><span><b id="lossReadingTitle">Live route ready</b><small id="lossReadingCopy">The parameters below are already shaping this packet stream.</small></span><strong id="lossReadingValue">LIVE</strong></div></section><aside class="loss-controls"><div class="control-header"><span class="graph-kicker">LIVE MODEL CONTROLS</span><b>Shape the interruption</b><p>Move any slider and the route, packet stream, and readings respond immediately.</p></div><label>Handoff delay <output id="lossDelayOut">420 ms</output><input id="lossDelay" type="range" min="120" max="1000" value="420" step="10"></label><label>Packet loss probability <output id="lossProbabilityOut">12%</output><input id="lossProbability" type="range" min="0" max="45" value="12"></label><label>Recovery strength <output id="lossRecoveryOut">72%</output><input id="lossRecovery" type="range" min="25" max="100" value="72"></label><div class="loss-presets"><span>SCENARIO PRESETS</span><button data-loss-preset="stable">Stable link</button><button data-loss-preset="disrupted">Disrupted link</button></div><div class="loss-control-summary"><i class="status-dot"></i><span id="lossControlSummary">Low interruption risk · packets should recover cleanly.</span></div></aside></div><div class="loss-results"><div class="loss-result-card"><span>DELIVERY RATE</span><strong id="lossDeliveryMetric">—</strong><small>Packets that reach the mobile node</small><div class="result-bar"><i id="lossDeliveryBar"></i></div></div><div class="loss-result-card"><span>PACKETS LOST</span><strong id="lossLostMetric">—</strong><small>Packets dropped at the handoff gate</small><div class="result-bar amber"><i id="lossLostBar"></i></div></div><div class="loss-result-card"><span>RECOVERY TIME</span><strong id="lossRecoveryMetric">—</strong><small>Time until the route stabilises</small><div class="result-bar teal"><i id="lossRecoveryBar"></i></div></div></div><section class="loss-explanation"><div class="explanation-icon">⌁</div><div><span class="graph-kicker">READ THE ROUTE</span><h2 id="lossExplanationTitle">Packets normally move from source to node.</h2><p id="lossExplanationCopy">Delay opens the handoff gate for longer, loss removes packets at the gate, and recovery strength controls how quickly the stream becomes stable again.</p></div></section></section>`;
}
function performanceGraphSvg(step = 0) {
  const guideStates = [
    [220, 2, 92],
    [520, 14, 62],
    [680, 22, 48],
    [260, 4, 90],
  ];
  const guide = guideStates[Math.max(0, Math.min(3, step))];
  return performanceLiveGraphSvg(guide[0], guide[1], guide[2], step * 3);
  /* The state-specific copy below is retained as documentation for the guide states. */
  const paths = [
    { title: "Stable connection", copy: "Packets arrive steadily before the mobile node begins moving.", a: "M55 145 C140 143 190 140 270 142 S400 140 545 141", b: "M55 160 C170 158 300 160 545 159", band: "M250 35V175" },
    { title: "Handoff begins", copy: "The handoff window appears as delivery dips and latency starts to rise.", a: "M55 145 C160 143 210 142 275 155 S330 166 365 152 S455 140 545 141", b: "M55 160 C200 160 255 162 300 112 S400 75 545 70", band: "M260 35V175" },
    { title: "Recovery window", copy: "Packets recover after the new attachment is established.", a: "M55 145 C175 143 225 155 285 167 S350 153 390 125 S465 119 545 115", b: "M55 160 C220 160 270 162 320 118 S430 74 545 70", band: "M285 35V175" },
    { title: "Healthy handoff", copy: "A strong handoff returns delivery to a stable level with low delay.", a: "M55 145 C170 143 235 153 300 162 S360 140 400 110 S470 100 545 101", b: "M55 160 C220 160 275 160 325 118 S430 75 545 70", band: "M300 35V175" }
  ][step];
  return `<svg viewBox="0 0 600 210" class="performance-graph" role="img" aria-label="${paths.title}"><defs><linearGradient id="graphFill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5b8cff" stop-opacity=".22"/><stop offset="1" stop-color="#5b8cff" stop-opacity="0"/></linearGradient></defs><g class="graph-grid"><path d="M55 35V175H560M55 70H560M55 105H560M55 140H560"/></g><path class="graph-band" d="${paths.band}"/><path class="graph-area" d="${paths.a} L545 175 L55 175Z"/><path class="graph-line delivery" d="${paths.a}"/><path class="graph-line latency" d="${paths.b}"/><g class="graph-labels"><text x="58" y="28">HIGH</text><text x="58" y="194">TIME →</text><text x="420" y="194">HANDOFF WINDOW</text></g></svg>`;
}
function performanceSimulationPage() {
  const steps = ["Before movement", "Handoff begins", "Recovery window", "Healthy handoff"];
  if (performanceIntroStep < 4) {
    return `<section class="performance-lab performance-guide"><div class="performance-topbar"><button class="button-secondary" data-route="simulations">← Back to simulations</button><span>GUIDED GRAPH READING · ${String(performanceIntroStep + 1).padStart(2, "0")} / 04</span></div><div class="guide-heading"><div class="eyebrow">HANDOFF PERFORMANCE LAB</div><h1>Learn to read the handoff.</h1><p>Study how delivery and latency change as a mobile node moves between network areas.</p></div><article class="graph-lesson-card"><div class="graph-lesson-copy"><span class="graph-kicker">STATE ${String(performanceIntroStep + 1).padStart(2, "0")}</span><h2>${steps[performanceIntroStep]}</h2><p>${["A baseline gives us a clean reference for the rest of the experiment.", "The mobile node is changing attachment points. Watch the delivery line dip.", "The network is repairing the path. Recovery is visible as delivery climbs again.", "The handoff is complete. A good result settles quickly and keeps latency controlled."][performanceIntroStep]}</p><div class="graph-legend"><span><i class="legend-line delivery"></i>Delivery rate</span><span><i class="legend-line latency"></i>Latency / delay</span></div></div><div class="guide-chart">${performanceGraphSvg(performanceIntroStep)}</div></article><div class="guide-progress"><span class="is-active"></span><span class="${performanceIntroStep > 0 ? "is-active" : ""}"></span><span class="${performanceIntroStep > 1 ? "is-active" : ""}"></span><span class="${performanceIntroStep > 2 ? "is-active" : ""}"></span></div><div class="guide-actions"><button class="button-secondary" id="previousPerformanceGuide" ${performanceIntroStep === 0 ? "disabled" : ""}>← Previous</button><button class="guide-skip" id="skipPerformanceGuide">Skip guide</button><button class="sim-open" id="nextPerformanceGuide">${performanceIntroStep === 3 ? "Open live simulation →" : "Next state →"}</button></div></section>`;
  }
  return `<section class="performance-lab performance-main"><div class="performance-topbar"><button class="button-secondary" data-route="simulations">← Back to simulations</button><span>EXPERIMENT 03 · LIVE ANALYSIS</span><button class="button-secondary" id="resetPerformanceGuide">↺ Replay guide</button></div><div class="performance-main-heading"><div><div class="eyebrow">HANDOFF PERFORMANCE LAB</div><h1>Find the story in the graph.</h1><p>Adjust the network conditions and observe how delivery, delay, and recovery respond.</p></div><span class="live-pill"><i class="status-dot"></i>LIVE MODEL</span></div><div class="performance-dashboard"><section class="performance-chart-panel"><div class="chart-panel-top"><div><span class="graph-kicker">CURRENT RUN · ${String(runCount + 1).padStart(2, "0")}</span><h2>Delivery &amp; latency over time</h2></div><span class="chart-state" id="performanceState">LIVE READINGS</span></div><div class="large-performance-chart" id="largePerformanceChart">${performanceGraphSvg(3)}</div><div class="chart-key"><span><i class="legend-line delivery"></i>Delivery rate</span><span><i class="legend-line latency"></i>Latency</span><span><i class="graph-marker"></i>Handoff window</span></div></section><aside class="performance-controls"><div class="control-header"><span class="graph-kicker">MODEL CONTROLS</span><b>Shape the handoff</b></div><label>Handoff duration <output id="perfDelayOut">420 ms</output><input id="perfDelay" type="range" min="180" max="900" value="420" step="10"></label><label>Packet loss <output id="perfLossOut">8%</output><input id="perfLoss" type="range" min="0" max="35" value="8"></label><label>Recovery speed <output id="perfRecoveryOut">68%</output><input id="perfRecovery" type="range" min="25" max="100" value="68"></label><div class="control-preset"><span>SCENARIO PRESET</span><button data-perf-preset="healthy">Healthy</button><button data-perf-preset="stressed">Stressed</button></div><div class="live-control-note"><i class="status-dot"></i>Graph responds live to every adjustment</div></aside></div><section class="performance-explanation"><div class="explanation-icon">↗</div><div><span class="graph-kicker">WHAT IS HAPPENING?</span><h2 id="performanceExplanation">The model is live. Adjust a control to reshape the handoff.</h2><p id="performanceExplanationDetail">A higher delivery rate and faster recovery indicate a healthier handoff. Watch how the lines react as conditions change.</p></div><div class="performance-metrics"><span><b id="perfDelivery">92%</b> delivery</span><span><b id="perfLatency">68 ms</b> latency</span><span><b id="perfRecovery">0.8 s</b> recovery</span></div></section></section>`;
}
function performanceLiveGraphSvg(delay = 420, loss = 8, recovery = 68, pulse = 0) {
  const points = 22, delivery = [], latency = [];
  for (let i = 0; i < points; i++) {
    const x = 55 + i * (490 / (points - 1));
    const handoff = Math.abs(i - 11) < 3;
    const wobble = Math.sin((i + pulse) * 1.7) * 2.2 + Math.sin((i + pulse) * .43) * 1.4;
    const disturbance = handoff ? (loss * 2.25 + delay * .025) : loss * .24;
    const recoveryLift = i > 13 ? Math.min(28, (i - 13) * recovery * .09) : 0;
    const d = 118 + wobble - disturbance + recoveryLift;
    const latencySpike = handoff ? 24 + delay * .065 + loss * .55 : 5;
    const latencyRecovery = i > 14 ? Math.min(26, (i - 14) * recovery * .08) : 0;
    const l = 148 + latencySpike - latencyRecovery - wobble * .8;
    delivery.push(`${i ? "L" : "M"}${x.toFixed(1)} ${Math.max(48, Math.min(165, d)).toFixed(1)}`);
    latency.push(`${i ? "L" : "M"}${x.toFixed(1)} ${Math.max(42, Math.min(165, l)).toFixed(1)}`);
  }
  return `<svg viewBox="0 0 600 210" class="performance-graph" aria-label="Continuously updating handoff performance graph"><g class="graph-grid"><path d="M55 35V175H560M55 70H560M55 105H560M55 140H560"/></g><path class="graph-band" d="M290 35V175"/><path class="graph-line delivery" d="${delivery.join(" ")}"/><path class="graph-line latency" d="${latency.join(" ")}"/><g class="graph-labels"><text x="58" y="28">READING</text><text x="58" y="194">TIME →</text><text x="420" y="194">LIVE HANDOFF WINDOW</text></g></svg>`;
}
function topologySvg() {
  return `<svg viewBox="0 0 760 410" preserveAspectRatio="xMidYMid meet" aria-label="Network topology diagram"><rect class="network-box" x="24" y="65" width="245" height="265" rx="18"/><text class="svg-small" x="43" y="88">HOME NETWORK</text><rect class="network-box foreign-box" x="491" y="65" width="245" height="265" rx="18"/><text class="svg-small" x="510" y="88">FOREIGN NETWORK${networkMode === "multi" ? " A / B" : ""}</text><path id="routePath" class="route-line" d="M150 190 L380 190 L610 190"/><path id="routePath2" class="route-line" d="M380 190 L380 300 L610 300"/><rect class="node-box" x="62" y="133" width="176" height="57" rx="10"/><text class="svg-label" x="150" y="155" text-anchor="middle">HOME AGENT</text><text class="svg-small" x="150" y="172" text-anchor="middle">HA · HOME SIDE</text><rect class="node-box router-box" x="307" y="160" width="146" height="61" rx="10"/><text class="svg-label" x="380" y="183" text-anchor="middle">CORE ROUTER</text><text class="svg-small" x="380" y="200" text-anchor="middle">INTERNET / CORE</text><rect class="node-box" x="520" y="122" width="187" height="57" rx="10"/><text class="svg-label" x="613" y="145" text-anchor="middle">FOREIGN AGENT</text><text class="svg-small" x="613" y="162" text-anchor="middle">FA · VISITED SIDE</text><rect class="node-box server-box" x="310" y="276" width="140" height="50" rx="10"/><text class="svg-label" x="380" y="297" text-anchor="middle">SERVER</text><text class="svg-small" x="380" y="312" text-anchor="middle">CORRESPONDENT</text><g id="mobileNodeSvg" class="mobile-svg" transform="translate(560 225)"><rect width="42" height="59" rx="9"/><text x="21" y="34" text-anchor="middle">▯</text></g><text id="mobileLabel" class="svg-small" x="581" y="300" text-anchor="middle">MOBILE NODE</text><g id="packetDots"></g><text class="svg-small" x="30" y="380">SIMULATED TOPOLOGY · NOT TO SCALE</text></svg>`;
}
function logRow(x) {
  return `<div class="log-entry"><time>${x.time}</time><span>${x.text}</span></div>`;
}
function bindDynamic() {
  const nextStage = $("[data-next-stage]");
  if (nextStage) nextStage.onclick = () => {
    const path = lessons[activeLesson].path || [];
    if (activeStage >= path.length - 1) {
      if (!completedLessons.includes(activeLesson)) completedLessons.push(activeLesson);
      localStorage.setItem("mobinetCompleted", JSON.stringify(completedLessons));
      if (activeLesson < lessons.length - 1) {
        activeLesson += 1;
        activeStage = 0;
        render();
      } else {
        toast("Learning path completed!");
        window.returnToLearningPath ? window.returnToLearningPath() : go("learning");
      }
    } else {
      activeStage += 1;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const previousStage = $("[data-prev-stage]");
  if (previousStage) previousStage.onclick = () => {
    if (activeStage > 0) {
      activeStage -= 1;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  $$(`[data-player-stage]`).forEach((b) => (b.onclick = () => {
    const lessonIndex = Number(b.dataset.stageLesson);
    if (lessonIndex > Math.max(...completedLessons, -1) + 1 && lessonIndex !== activeLesson) return;
    activeLesson = lessonIndex;
    activeStage = +b.dataset.playerStage;
    render();
  }));
  if ($(".course-path-sidebar")) {
    requestAnimationFrame(() => requestAnimationFrame(keepActivePathVisible));
  }
  $$("[data-route]").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        go(b.dataset.route);
      }),
  );
  if (route === "sim" && simulationReturnRoute !== "simulations") {
    $('[data-route="simulations"]').forEach((b) => {
      const target = simulationReturnRoute;
      b.dataset.route = target;
      b.textContent = target === "player" ? "← Back to lesson" : "← Back to learning path";
    });
  }
  $$("[data-expand]").forEach(
    (b) =>
      (b.onclick = () => {
        $(
          `#lessonCard${b.dataset.expand}`,
        ).classList.toggle("expanded");
      }),
  );
  $$("[data-open-lesson]").forEach(
    (b) =>
      (b.onclick = () => {
        activeLesson = +b.dataset.openLesson;
        activeStage = 0;
        go("player");
      }),
  );
  const start = $("[data-start-course]");
  if (start)
    start.onclick = () => {
      activeLesson = completedLessons.length
        ? Math.min(
            Math.max(...completedLessons) + 1,
            lessons.length - 1,
          )
        : 0;
      go("player");
    };
  $$("[data-player-lesson]").forEach(
    (b) =>
      (b.onclick = () => {
        activeLesson = +b.dataset.playerLesson;
        activeStage = 0;
        render();
      }),
  );
  $$("[data-open-sim]").forEach(
    (b) =>
      (b.onclick = () => {
        simulationReturnRoute = route === "player" || route === "learning" ? route : "simulations";
        simMode = b.dataset.openSim;
        if (simMode === "protocol") protocolGuideStep = 0;
        go("sim");
        resetSimulation(false);
      }),
  );
  const prev = $("[data-prev-lesson]");
  if (prev)
    prev.onclick = () => {
      if (activeLesson > 0) {
        activeLesson--;
        render();
      }
    };
  const complete = $("[data-complete-lesson]");
  if (complete)
    complete.onclick = () => {
      if (!completedLessons.includes(activeLesson))
        completedLessons.push(activeLesson);
      localStorage.setItem(
        "mobinetCompleted",
        JSON.stringify(completedLessons),
      );
      if (activeLesson < lessons.length - 1) activeLesson++;
      else {
        toast(
          "Learning path completed! Final assessment unlocked.",
        );
        window.returnToLearningPath ? window.returnToLearningPath() : go("learning");
        return;
      }
      render();
      toast("Progress saved. Keep going!");
    };
  $$("[data-lesson-answer]").forEach(
    (b) =>
      (b.onclick = () => {
        const quiz = lessons[activeLesson].quiz,
          questions = quiz.questions || [quiz],
          questionIndex = +(b.dataset.questionIndex || 0),
          q = questions[questionIndex],
          answer = +b.dataset.lessonAnswer;
        const questionEl = b.closest(".quiz-question") || b.closest(".quiz-box") || b.parentElement;
        const options = [...questionEl.querySelectorAll("[data-lesson-answer]")];
        if (options.some((option) => option.disabled)) return;
        const correctOption = options.find((option) => +option.dataset.lessonAnswer === q.correct);
        const isCorrect = answer === q.correct;
        const lessonRecord = quizAnswers[activeLesson] || {};
        lessonRecord[questionIndex] = { correct: isCorrect, answeredAt: new Date().toISOString() };
        quizAnswers[activeLesson] = lessonRecord;
        localStorage.setItem("packetopiaQuizResults", JSON.stringify(quizAnswers));
        b.classList.add(isCorrect ? "correct" : "incorrect");
        if (!isCorrect) correctOption?.classList.add("correct", "revealed-answer");
        options.forEach((option) => {
          option.disabled = true;
          option.setAttribute("aria-disabled", "true");
        });
        const f = document.createElement("span");
        f.className = "quiz-feedback";
        const correctText = correctOption?.querySelector("span")?.textContent?.trim() || correctOption?.textContent?.trim() || "";
        f.textContent = (isCorrect ? "Correct. " : `Not quite. The correct answer is ${correctText}. `) + q.why;
        questionEl.querySelector(".quiz-feedback-slot")?.replaceChildren();
        (questionEl.querySelector(".quiz-feedback-slot") || b).appendChild(f);
      }),
  );
  const play = $("#playLesson");
  if (play)
    play.onclick = () => {
      if (!("speechSynthesis" in window)) {
        toast(
          "Speech playback is not supported in this browser.",
        );
        return;
      }
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(
        lessons[activeLesson].title +
          ". " +
          lessons[activeLesson].body +
          " Remember: " +
          lessons[activeLesson].callout,
      );
      utter.rate = 0.95;
      speechSynthesis.speak(utter);
      play.textContent = "Ⅱ";
      utter.onend = () => (play.textContent = "▶");
    };
  if (route === "sim" || document.body.classList.contains("explore-simulation-route")) {
    bindPerformanceSimulation();
    bindLossSimulation();
    bindMovementSimulation();
    bindRoutingSimulation();
    bindProtocolSimulation();
    bindSeamlessSimulation();
    if (simMode !== "performance" && simMode !== "loss") bindSimulationControls();
  }
}
function bindRoutingSimulation() {
  if (simMode !== "routing") return;
  const next = $("#nextRoutingGuide"), prev = $("#previousRoutingGuide");
  if (next) next.onclick = () => { routingIntroStep = Math.min(4, routingIntroStep + 1); render(); };
  if (prev) prev.onclick = () => { routingIntroStep = Math.max(0, routingIntroStep - 1); render(); };
  const skipButtons = $$("#skipRoutingGuide, #skipRoutingGuideTop");
  skipButtons.forEach((button) => button.onclick = () => { routingIntroStep = 4; render(); });
  if (next || prev || skipButtons.length) return;
  const distance = $("#routingDistance"), congestion = $("#routingCongestion"), canvas = $("#routingCanvas");
  if (!distance) return;
  let mode = "triangular";
  const pathFor = (routeMode, d) => { const targetX = Math.round(610 + d * 1.8); return routeMode === "direct" ? `M110 250H${targetX}` : `M110 250L450 72L${targetX} 250`; };
  const animateRoute = () => {
    const d = +distance.value, c = +congestion.value, targetX = Math.round(610 + d * 1.8), path = pathFor(mode, d), group = $("#routingPackets");
    group.innerHTML = "";
    const packetCount = 5 + Math.round(c / 5);
    for (let i = 0; i < packetCount; i++) {
      const packet = document.createElementNS("http://www.w3.org/2000/svg", "image");
      packet.setAttribute("href", "assets/data-packet-capsule.png"); packet.setAttribute("width", c > 40 ? "28" : "34"); packet.setAttribute("height", c > 40 ? "18" : "22"); packet.setAttribute("x", "-17"); packet.setAttribute("y", "-11"); packet.classList.add("route-packet");
      const motion = document.createElementNS("http://www.w3.org/2000/svg", "animateMotion");
      motion.setAttribute("dur", (2.15 + c / 19 + (i % 3) * .16).toFixed(2) + "s"); motion.setAttribute("begin", `-${(i * .29).toFixed(2)}s`); motion.setAttribute("repeatCount", "indefinite"); motion.setAttribute("path", path); packet.appendChild(motion); group.appendChild(packet);
    }
    canvas.style.setProperty("--route-congestion", String(c / 60));
    $("#routingStatus").textContent = mode.toUpperCase() + " PACKETS IN TRANSIT";
  };
  const update = () => {
    const d = +distance.value, c = +congestion.value, direct = mode === "direct", targetX = Math.round(610 + d * 1.8), trianglePath = pathFor("triangular", d), directPath = pathFor("direct", d);
    $("#routingDistanceOut").textContent = d + "%"; $("#routingCongestionOut").textContent = c + "%";
    $("#triangularRouteLine").classList.toggle("inactive", direct); $("#directRouteLine").classList.toggle("inactive", !direct); $("#triangularRouteTube").classList.toggle("inactive", direct); $("#directRouteTube").classList.toggle("inactive", !direct);
    $("#triangularRouteLine").setAttribute("d", trianglePath); $("#triangularRouteTube").setAttribute("d", trianglePath); $("#directRouteLine").setAttribute("d", directPath); $("#directRouteTube").setAttribute("d", directPath); $("#routingBaseDirect").setAttribute("d", directPath); $("#routingBaseTriangle").setAttribute("d", trianglePath);
    $("#routingMobileAsset").setAttribute("x", String(targetX - 54)); $("#routingMobileLabel").setAttribute("x", String(targetX));
    $("#routingStatus").textContent = (direct ? "DIRECT" : "TRIANGULAR") + " ROUTE ACTIVE"; $("#routingActiveRoute").textContent = direct ? "Direct" : "Triangular"; $("#routingRouteCopy").textContent = direct ? "The packet travels straight to the mobile node." : "Traffic passes through the Home Agent.";
    const latency = Math.round((direct ? 58 : 92) + c * 1.35 + (100 - d) * .95); $("#routingHops").textContent = direct ? "1 hop" : "2 hops"; $("#routingLatency").textContent = latency + " ms"; $("#routeCallout").textContent = direct ? "PACKET → MOBILE NODE" : "PACKET → HOME AGENT → MOBILE NODE"; $("#routingExplanationTitle").textContent = direct ? "Direct routing removes the detour." : "Triangular routing follows the classic mobility path."; $("#routingExplanation").textContent = `Distance is ${d}% and core congestion is ${c}%. ${direct ? "The packet uses one route leg." : "The packet visits the Home Agent before reaching the mobile node."} The glass tube and packet stream respond immediately.`;
  };
  [distance, congestion].forEach((input) => input.oninput = () => { update(); animateRoute(); });
  $$('[data-route-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.routeMode; $$('[data-route-mode]').forEach((x) => x.classList.toggle("selected", x === b)); update(); animateRoute(); });
  $("#resetRoutingLab").onclick = () => { routingIntroStep = 0; render(); };
  update(); animateRoute();
}
function bindSeamlessSimulation() {
  if (simMode !== "seamless") return;
  const position = $("#seamlessPosition"), margin = $("#seamlessMargin"), overlap = $("#seamlessOverlap"), load = $("#seamlessLoad"), phone = $("#seamlessPhone"), packets = $("#seamlessPackets");
  if (!position) return;
  let timer = null;
  const update = () => {
    const p = +position.value, m = +margin.value, o = +overlap.value, l = +load.value;
    const inOverlap = p > 38 - o * .12 && p < 62 + o * .12;
    const foreign = p >= 58 + (18 - m) * .18;
    const signal = Math.max(38, Math.round(100 - Math.abs(p - (foreign ? 80 : 20)) * .72 - l * .18));
    phone.style.left = `${10 + p * .8}%`;
    phone.classList.toggle("is-preparing", inOverlap && !foreign);
    phone.classList.toggle("is-foreign", foreign);
    $("#seamlessPositionOut").textContent = p + "%"; $("#seamlessMarginOut").textContent = m + " dB"; $("#seamlessOverlapOut").textContent = o + "%"; $("#seamlessLoadOut").textContent = l + "%";
    $("#seamlessSignal").textContent = signal + "%"; $("#seamlessCell").textContent = foreign ? "Tower B" : "Tower A"; $("#seamlessBadge").textContent = foreign ? "B SERVING" : inOverlap ? "A → B PREPARING" : "A SERVING";
    $("#seamlessPhase").textContent = foreign ? "FOREIGN CELL ACTIVE" : inOverlap ? "SOFT HANDOFF READY" : "HOME CELL ACTIVE"; $("#seamlessStatus").textContent = l > 72 && !inOverlap ? "CONGESTED" : "CONNECTED";
    $("#seamlessContinuity").textContent = l > 72 && !inOverlap ? "AT RISK" : "STABLE"; $("#seamlessContinuityCopy").textContent = inOverlap ? "Both cells are available during transfer." : "Packets are buffered before transfer.";
    $("#seamlessCellCopy").textContent = foreign ? "The foreign tower now carries the session." : inOverlap ? "The next tower is measuring and preparing." : "The home tower is the strongest option.";
    $("#seamlessExplanationTitle").textContent = foreign ? "The handoff is complete without a drop." : inOverlap ? "The network is preparing the next cell." : "The home cell is serving the device.";
    $("#seamlessExplanation").textContent = foreign ? "The device crossed the handoff margin, so Tower B now serves the session. The overlap kept the connection continuous." : inOverlap ? "Both towers are reachable. The network compares signal quality and prepares a transfer before Tower A becomes weak." : "As the device approaches the overlap, the neighbouring tower measures a stronger signal and prepares the handoff before the original connection fades.";
    packets.innerHTML = "";
    const count = Math.max(4, Math.round(10 - l / 12));
    for (let i = 0; i < count; i++) { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("r", l > 72 ? "3" : "5"); c.classList.add(foreign ? "packet-foreign" : "packet-home"); const motion = document.createElementNS("http://www.w3.org/2000/svg", "animateMotion"); motion.setAttribute("dur", `${Math.max(1.4, 2.8 - l / 80)}s`); motion.setAttribute("begin", `-${(i * .24).toFixed(2)}s`); motion.setAttribute("repeatCount", "indefinite"); motion.setAttribute("path", foreign ? "M750 150 Q450 276 150 150" : "M150 150 Q450 24 750 150"); c.appendChild(motion); packets.appendChild(c); }
  };
  [position, margin, overlap, load].forEach((input) => input.oninput = update);
  $("#seamlessPlay").onclick = () => { if (timer) { clearInterval(timer); timer = null; $("#seamlessPlay").textContent = "▶ Auto move"; return; } $("#seamlessPlay").textContent = "Ⅱ Pause"; timer = setInterval(() => { position.value = (+position.value + 1) % 101; update(); }, 110); };
  update();
}
function bindMovementSimulation() {
  if (simMode !== "movement") return;
  movementMode = "single";
  const range = $("#movementPosition"), packetto = $("#packetto"), scene = $("#movementScene");
  if (!range) return;
  let moving = false, timer = null, direction = 1, lastSnapshotAt = 0;
  const modeButtons = $$(".movement-mode button");
  const headingCopy = $(".movement-heading > div"), modeSelector = $(".movement-mode");
  if (headingCopy && modeSelector) headingCopy.appendChild(modeSelector);
  const multipleButton = modeButtons[1];
  if (multipleButton) {
    multipleButton.disabled = false;
    multipleButton.onclick = () => {
      movementMode = "multiple";
      scene.classList.add("multiple-mode");
      scene.closest(".movement-stage")?.classList.add("multiple-mode");
      multipleButton.classList.add("selected");
      modeButtons[0]?.classList.remove("selected");
      if (!scene.querySelector(".multi-tower")) {
        [["top-left", "A"], ["top-right", "B"], ["bottom-left", "C"], ["bottom-right", "D"]].forEach(([position, label]) => { const tower = document.createElement("div"); tower.className = `multi-tower ${position}`; tower.innerHTML = `<span>◉</span><small>TOWER ${label}</small>`; scene.appendChild(tower); });
        const grid = document.createElement("div");
        grid.className = "multi-grid-plane";
        grid.setAttribute("aria-label", "Multiple network coverage grid");
        const columns = 10, rows = 6;
        const planeBounds = { left: 8, right: 8, top: 8, bottom: 13 };
        for (let row = 0; row < rows; row += 1) {
          for (let column = 0; column < columns; column += 1) {
            const cell = document.createElement("button");
            const top = row < rows / 2;
            const left = column < columns / 2;
            const zone = `${top ? "top" : "bottom"}-${left ? "left" : "right"}`;
            cell.type = "button";
            cell.className = `multi-grid-cell ${zone}`;
            cell.dataset.zone = zone;
            cell.dataset.x = String(planeBounds.left + ((column + .5) / columns) * (100 - planeBounds.left - planeBounds.right));
            cell.dataset.y = String(planeBounds.top + ((row + .5) / rows) * (100 - planeBounds.top - planeBounds.bottom));
            cell.setAttribute("aria-label", `${zone.replace("-", " ")} coverage square`);
            cell.onclick = () => {
              range.value = cell.dataset.x;
              packetto.style.left = `${cell.dataset.x}%`;
              packetto.style.top = `${cell.dataset.y}%`;
              packetto.style.bottom = "auto";
              update();
            };
            grid.appendChild(cell);
          }
        }
        scene.insertBefore(grid, scene.querySelector(".movement-ground")?.nextSibling || scene.firstChild);
        const arcSvg = $(".packet-arc");
        [["top-left", 92, 76], ["top-right", 808, 76], ["bottom-left", 92, 344], ["bottom-right", 808, 344]].forEach(([name, x, y]) => { const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.id = `multiArc-${name}`; path.classList.add("multi-arc"); path.dataset.anchorX = x; path.dataset.anchorY = y; arcSvg.appendChild(path); });
        const packetGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
        packetGroup.id = "multiPacketStream";
        for (let i = 0; i < 9; i += 1) {
          const packet = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          packet.classList.add("multi-packet");
          packet.setAttribute("r", String(i % 3 === 0 ? 5 : 3.5));
          const motion = document.createElementNS("http://www.w3.org/2000/svg", "animateMotion");
          motion.setAttribute("dur", `${1.35 + (i % 3) * .16}s`);
          motion.setAttribute("begin", `${-i * .22}s`);
          motion.setAttribute("repeatCount", "indefinite");
          motion.setAttribute("path", "M92 76 Q420 90 450 210");
          packet.appendChild(motion);
          packetGroup.appendChild(packet);
        }
        arcSvg.appendChild(packetGroup);
      }
      range.value = 50;
      packetto.style.left = "50%";
      packetto.style.top = "50%";
      packetto.style.bottom = "auto";
      update();
    };
  }
  if (modeButtons[0]) modeButtons[0].onclick = () => { movementMode = "single"; scene.classList.remove("multiple-mode"); scene.closest(".movement-stage")?.classList.remove("multiple-mode"); multipleButton?.classList.remove("selected"); modeButtons[0].classList.add("selected"); scene.querySelectorAll(".multi-grid-plane, .multi-tower, .multi-arc, .multi-coverage, #multiPacketStream").forEach((item) => item.remove()); packetto.style.top = ""; packetto.style.bottom = ""; update(); };
  const update = () => {
    const pos = +range.value;
    if (movementMode === "single") {
      scene.querySelectorAll(".multi-grid-plane, .multi-tower, .multi-arc, .multi-coverage, #multiPacketStream").forEach((item) => item.remove());
      packetto.style.left = pos + "%";
      $("#movementPositionOut").textContent = pos + "%";
      const activeStart = pos > 44 ? 868 : 32;
      const packetX = pos * 9;
      const arcHeight = Math.max(34, 150 - Math.abs(packetX - activeStart) * .12);
      const arcPath = `M${activeStart} 235 Q${(activeStart + packetX) / 2} ${arcHeight} ${packetX} 235`;
      $("#packetArcPath").setAttribute("d", arcPath);
      ["packetMotion1", "packetMotion2", "packetMotion3"].forEach((id) => $("#" + id).setAttribute("path", arcPath));
    }
    const multiTop = movementMode === "multiple" ? parseFloat(packetto.style.top || "50") < 50 : false;
    const multiRight = movementMode === "multiple" ? pos >= 50 : false;
    const active = multiTop ? (multiRight ? "top-right" : "top-left") : (multiRight ? "bottom-right" : "bottom-left");
    const homeScore = Math.max(0, 100 - pos * 1.15), foreignScore = Math.max(0, 100 - (100 - pos) * 1.15);
    const foreign = movementMode === "multiple" ? multiRight : pos > 44;
    const strength = movementMode === "multiple" ? Math.round(100 - Math.min(100, Math.hypot(pos - (multiRight ? 100 : 0), (parseFloat(packetto.style.top || "50") - (multiTop ? 0 : 100)) * .65) * .86)) : Math.round(foreign ? foreignScore : homeScore);
    if (movementMode === "multiple") {
      const packetX = pos * 9;
      const packetY = parseFloat(packetto.style.top || "50") * 4.2;
      $$(".multi-arc").forEach((path) => {
        const x = +path.dataset.anchorX, y = +path.dataset.anchorY;
        const lift = y < packetY ? Math.max(20, y - 72) : Math.min(400, y + 72);
        path.setAttribute("d", `M${x} ${y} Q${(x + packetX) / 2} ${lift} ${packetX} ${packetY}`);
        path.style.opacity = path.id === `multiArc-${active}` ? "1" : "0";
      });
      $$(".multi-grid-cell").forEach((cell) => cell.classList.toggle("active", cell.dataset.zone === active));
      const multiPackets = $$("#multiPacketStream animateMotion");
      const activePath = $(`#multiArc-${active}`)?.getAttribute("d") || "M92 76 Q420 90 450 210";
      multiPackets.forEach((motion, index) => {
        motion.setAttribute("path", activePath);
        motion.setAttribute("dur", `${Math.max(0.72, 1.75 - (index % 3) * .12 - strength / 180)}s`);
      });
    }
    const arc = $("#packetArcPath"), packetMotions = ["packetMotion1", "packetMotion2", "packetMotion3"];
    if (arc) { arc.style.strokeWidth = String(1.2 + strength / 24); arc.style.opacity = String(.35 + strength / 150); }
    packetMotions.forEach((id, index) => { const motion = $("#" + id); if (motion) { motion.setAttribute("dur", (3.8 - strength / 38 + index * .18).toFixed(2) + "s"); motion.parentElement.style.opacity = strength > 68 || index === 0 ? "1" : strength > 38 && index < 2 ? ".75" : "0"; } });
    $("#movementSignal").textContent = strength + "%"; $("#movementSignalBar").style.width = strength + "%";
    const dataMode = strength >= 76 ? "5G ACTIVE" : strength >= 46 ? "4G ACTIVE" : "EDGE LIMITED";
    const attachmentLabel = movementMode === "multiple" ? active.replace("top-", "").replace("bottom-", "").toUpperCase() : (foreign ? "FOREIGN" : "HOME");
    $("#movementStatusSignal") && ($("#movementStatusSignal").textContent = strength + "%");
    $("#movementStatusData") && ($("#movementStatusData").textContent = dataMode);
    $("#movementStatusNetwork") && ($("#movementStatusNetwork").textContent = attachmentLabel);
    $("#movementBatteryFill") && ($("#movementBatteryFill").style.width = Math.max(28, Math.min(92, 52 + strength * .3)) + "%");
    const activeTower = movementMode === "multiple" ? `Tower ${active === "top-left" ? "A" : active === "top-right" ? "B" : active === "bottom-left" ? "C" : "D"}` : (foreign ? "Foreign tower" : "Home tower");
    $("#movementAttachment").textContent = movementMode === "multiple" ? activeTower : (foreign ? "Foreign network" : "Home network");
    $("#movementAttachmentCopy").textContent = foreign ? "The office tower has taken over the connection." : "Packetto is inside the home coverage area.";
    $("#movementRoute").textContent = activeTower + " → Packetto";
    $("#movementSceneStatus").textContent = foreign ? "CONNECTED TO FOREIGN" : "CONNECTED TO HOME";
    $("#movementExplanationTitle").textContent = foreign ? "The foreign tower is carrying the session." : pos > 42 ? "Packetto is approaching the handoff." : "Packetto is connected at home.";
    $("#movementExplanation").textContent = pos > 42 && !foreign ? "The home signal is weakening as Packetto leaves its original coverage area. Keep moving to cross into the foreign network." : foreign ? "The foreign tower is now delivering packets. This is the new point of attachment after the handoff." : "The home tower is delivering packets to the mobile node. Move Packetto toward the office to watch the connection transfer.";
    scene.classList.toggle("foreign-active", foreign); scene.classList.toggle("show-ranges", $("#toggleRanges").classList.contains("active"));
    if (Date.now() - lastSnapshotAt > 800) { lastSnapshotAt = Date.now(); recordExperimentSnapshot("movement", { position: Math.round(pos), network: movementMode === "multiple" ? `Tower ${active === "top-left" ? "A" : active === "top-right" ? "B" : active === "bottom-left" ? "C" : "D"}` : (foreign ? "Foreign network" : "Home network"), signal: strength, route: `${activeTower} → Packetto` }); }
  };
  range.oninput = update; $("#toggleRanges").onclick = (e) => { e.currentTarget.classList.toggle("active"); update(); };
  const placePacketto = (event) => { if (movementMode !== "multiple" || event.target.closest(".multi-grid-plane")) return; const rect = scene.getBoundingClientRect(); range.value = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)); packetto.style.top = Math.max(8, Math.min(88, ((event.clientY - rect.top) / rect.height) * 100)) + "%"; packetto.style.bottom = "auto"; update(); };
  scene.addEventListener("pointerdown", placePacketto);
  $("#movePacketto").onclick = () => { moving = !moving; $("#movePacketto").textContent = moving ? "Ⅱ Pause movement" : "▶ Start movement"; if (!moving) return clearInterval(timer); timer = setInterval(() => { let next = +range.value + direction * 1.2; if (next >= 100 || next <= 0) direction *= -1; range.value = next; update(); }, 80); };
  update();
}
function bindLossSimulation() {
  if (simMode !== "loss") return;
  const delay = $("#lossDelay"), probability = $("#lossProbability"), recovery = $("#lossRecovery");
  if (!delay) return;
  let timer = null, tick = 0;
  const path = "M80 210 C175 112 250 112 345 210 S505 308 600 210 S745 112 840 210";
  const setPhase = (phase) => $$(".loss-phase-rail span").forEach((x, i) => x.classList.toggle("active", i === phase));
  const update = () => {
    const d = +delay.value, p = +probability.value, r = +recovery.value;
    const delivery = Math.max(35, Math.round(100 - p - (100 - r) * .22));
    $("#lossDelayOut").textContent = d + " ms"; $("#lossProbabilityOut").textContent = p + "%"; $("#lossRecoveryOut").textContent = r + "%";
    const stage = $("#lossStage"); stage.style.setProperty("--loss-delay", String(d / 1000)); stage.style.setProperty("--loss-probability", String(p / 45)); stage.style.setProperty("--loss-recovery", String(r / 100));
    stage.classList.toggle("is-stressed", p > 25 || d > 700);
    $("#lossControlSummary").textContent = p > 25 || d > 700 ? "High interruption risk · expect packets to drop at the gate." : p > 12 || d > 420 ? "Moderate interruption risk · some packets will queue." : "Low interruption risk · packets should recover cleanly.";
    $("#lossDeliveryMetric").textContent = delivery + "%"; $("#lossLostMetric").textContent = (100 - delivery) + "%"; $("#lossRecoveryMetric").textContent = Math.max(.4, (100 - r) / 34).toFixed(1) + " s";
    $("#lossDeliveryBar").style.width = delivery + "%"; $("#lossLostBar").style.width = (100 - delivery) + "%"; $("#lossRecoveryBar").style.width = r + "%";
    $("#lossExplanationTitle").textContent = p > 25 || d > 700 ? "The gate is becoming a bottleneck." : "Packets normally travel through the active route.";
    $("#lossExplanationCopy").textContent = `Delay keeps the handoff gate open for ${d} ms, loss removes about ${p}% of packets, and ${r}% recovery strength controls how quickly delivery stabilises.`;
  };
  const spawnPacket = () => {
    const p = +probability.value, lostPacket = Math.random() * 100 < p, packet = document.createElementNS("http://www.w3.org/2000/svg", "image");
    packet.setAttribute("href", "assets/data-packet-capsule.png"); packet.setAttribute("width", lostPacket ? "22" : "28"); packet.setAttribute("height", lostPacket ? "15" : "19"); packet.setAttribute("x", "-14"); packet.setAttribute("y", "-9"); packet.classList.add("loss-svg-packet", lostPacket ? "lost" : "delivered");
    const motion = document.createElementNS("http://www.w3.org/2000/svg", "animateMotion"); motion.setAttribute("dur", (2.5 + (+delay.value / 380) + Math.random() * .45).toFixed(2) + "s"); motion.setAttribute("begin", "0s"); motion.setAttribute("repeatCount", "1"); motion.setAttribute("path", path); packet.appendChild(motion);
    if (lostPacket) { const fade = document.createElementNS("http://www.w3.org/2000/svg", "animate"); fade.setAttribute("attributeName", "opacity"); fade.setAttribute("values", "1;1;0"); fade.setAttribute("dur", "1.2s"); fade.setAttribute("begin", "1.15s"); packet.appendChild(fade); }
    $("#lossPackets").appendChild(packet); if ($("#lossPackets").children.length > 18) $("#lossPackets").firstElementChild.remove();
  };
  const reset = () => { clearInterval(timer); tick = 0; $("#lossPackets").innerHTML = ""; $("#lossTimelineFill").style.width = "0%"; $("#lossLabStatus").textContent = "LIVE MODEL"; $("#lossReadingTitle").textContent = "Live route ready"; $("#lossReadingCopy").textContent = "The parameters below are already shaping this packet stream."; $("#lossReadingValue").textContent = "LIVE"; setPhase(0); $("#lossStage").classList.remove("is-interrupted", "is-recovering"); update(); start(); };
  const start = () => { clearInterval(timer); $("#lossStage").classList.add("is-running"); timer = setInterval(() => { tick++; const p = +probability.value, r = +recovery.value, phase = tick % 24; $("#lossStageTime").textContent = (tick * .18).toFixed(1) + " s"; $("#lossTimelineFill").style.width = (phase / 24 * 100) + "%"; spawnPacket(); if (phase > 7 && phase < 15 && (p > 10 || +delay.value > 420)) { $("#lossStage").classList.add("is-interrupted"); $("#lossStage").classList.remove("is-recovering"); $("#lossLabStatus").textContent = "INTERRUPTION WINDOW"; $("#lossReadingTitle").textContent = "Packets are queueing at the handoff gate"; $("#lossReadingCopy").textContent = "The old path is closing while the new attachment is still preparing."; $("#lossReadingValue").textContent = "QUEUEING"; setPhase(1); } else if (phase >= 15) { $("#lossStage").classList.remove("is-interrupted"); $("#lossStage").classList.add("is-recovering"); $("#lossLabStatus").textContent = "RECOVERY STREAM"; $("#lossReadingTitle").textContent = "The new attachment is draining the queue"; $("#lossReadingCopy").textContent = `Recovery strength is ${r}%, so delivery is ${r > 70 ? "stabilising quickly" : "taking longer"}.`; $("#lossReadingValue").textContent = "RECOVERING"; setPhase(2); } else { $("#lossStage").classList.remove("is-interrupted", "is-recovering"); $("#lossLabStatus").textContent = "LIVE MODEL"; $("#lossReadingTitle").textContent = "Packets are flowing through the route"; $("#lossReadingCopy").textContent = "The active connection is carrying packets toward the mobile node."; $("#lossReadingValue").textContent = "FLOWING"; setPhase(0); } }, 180); };
  [delay, probability, recovery].forEach((input) => input.oninput = update);
  $$('[data-loss-preset]').forEach((b) => b.onclick = () => { const stable = b.dataset.lossPreset === "stable"; delay.value = stable ? 220 : 760; probability.value = stable ? 3 : 30; recovery.value = stable ? 90 : 42; update(); });
  $("#resetLossLab").onclick = reset; update(); start();
}
function bindPerformanceSimulation() {
  if (simMode !== "performance") return;
  const next = $("#nextPerformanceGuide"), prev = $("#previousPerformanceGuide");
  if (next) next.onclick = () => { performanceIntroStep = Math.min(4, performanceIntroStep + 1); render(); };
  if (prev) prev.onclick = () => { performanceIntroStep = Math.max(0, performanceIntroStep - 1); render(); };
  const skip = $("#skipPerformanceGuide");
  if (skip) skip.onclick = () => { performanceIntroStep = 4; render(); };
  const replay = $("#resetPerformanceGuide");
  if (replay) replay.onclick = () => { clearInterval(performanceTimer); performanceTimer = null; performanceIntroStep = 0; render(); };
  const delay = $("#perfDelay"), loss = $("#perfLoss"), recovery = $("#perfRecovery");
  if (!delay) return;
  const update = () => { $("#perfDelayOut").textContent = delay.value + " ms"; $("#perfLossOut").textContent = loss.value + "%"; $("#perfRecoveryOut").textContent = recovery.value + "%"; };
  [delay, loss, recovery].forEach((input) => input.oninput = update); update();
  $$('[data-perf-preset]').forEach((b) => b.onclick = () => { const healthy = b.dataset.perfPreset === "healthy"; delay.value = healthy ? 260 : 720; loss.value = healthy ? 3 : 22; recovery.value = healthy ? 88 : 42; update(); });
  let lastPerformanceSnapshotAt = 0;
  const updateLive = () => {
    const delayValue = +delay.value, lossValue = +loss.value, recoveryValue = +recovery.value;
    const delivery = Math.max(45, Math.round(100 - lossValue - (100 - recoveryValue) * .12));
    $("#largePerformanceChart").innerHTML = performanceLiveGraphSvg(delayValue, lossValue, recoveryValue, Math.floor(performance.now() / 420));
    $("#perfDelivery").textContent = delivery + "%";
    $("#perfLatency").textContent = Math.round(35 + delayValue * .12) + " ms";
    $("#perfRecovery").textContent = Math.max(.3, (100 - recoveryValue) / 40).toFixed(1) + " s";
    $("#performanceExplanation").textContent = delivery > 82 ? "A clean handoff: delivery stays high and the recovery window is short." : "A stressed handoff: packet loss creates a visible delivery dip before recovery.";
    $("#performanceExplanationDetail").textContent = `The current model uses ${delayValue} ms of handoff duration, ${lossValue}% packet loss, and ${recoveryValue}% recovery speed. Every adjustment changes the plotted behaviour immediately.`;
    if (Date.now() - lastPerformanceSnapshotAt > 1500) { lastPerformanceSnapshotAt = Date.now(); recordExperimentSnapshot("performance", { delivery, latency: Math.round(35 + delayValue * .12), recovery: Math.max(.3, (100 - recoveryValue) / 40).toFixed(1) + " s", delay: delayValue, packetLoss: lossValue }); }
  };
  [delay, loss, recovery].forEach((input) => input.addEventListener("input", updateLive));
  updateLive();
  clearInterval(performanceTimer);
  performanceTimer = setInterval(updateLive, 420);
  const run = $("#runPerformance");
  if (run) run.onclick = () => {
    clearInterval(performanceTimer);
    const lossValue = +loss.value, recoveryValue = +recovery.value;
    const delivery = Math.max(45, Math.round(100 - lossValue - (100 - recoveryValue) * .12));
    $("#performanceState").textContent = "HANDOFF COMPLETE";
    let pulse = 0;
    $("#largePerformanceChart").innerHTML = performanceLiveGraphSvg(+delay.value, lossValue, recoveryValue, pulse);
    $("#perfDelivery").textContent = delivery + "%";
    $("#perfLatency").textContent = Math.round(35 + +delay.value * .12) + " ms";
    $("#perfRecovery").textContent = (Math.max(.3, (100 - recoveryValue) / 40)).toFixed(1) + " s";
    $("#performanceExplanation").textContent = delivery > 82 ? "A clean handoff: delivery stays high and the recovery window is short." : "A stressed handoff: packet loss creates a visible delivery dip before recovery.";
    $("#performanceExplanationDetail").textContent = `The model used ${delay.value} ms of handoff duration, ${loss.value}% packet loss, and ${recovery.value}% recovery speed. Compare the highlighted handoff window with the stable sections of the graph.`;
    run.textContent = "↻ Rerun handoff";
    performanceTimer = setInterval(() => {
      pulse += 1;
      const currentLoss = Math.max(0, lossValue + Math.round(Math.sin(pulse * .7) * 2 + (Math.random() * 2 - 1)));
      const currentDelay = Math.max(80, +delay.value + Math.round(Math.sin(pulse * .31) * 35));
      const liveDelivery = Math.max(42, Math.min(99, Math.round(100 - currentLoss - (100 - recoveryValue) * .12)));
      $("#largePerformanceChart") && ($("#largePerformanceChart").innerHTML = performanceLiveGraphSvg(currentDelay, currentLoss, recoveryValue, pulse));
      $("#perfDelivery") && ($("#perfDelivery").textContent = liveDelivery + "%");
      $("#perfLatency") && ($("#perfLatency").textContent = Math.round(35 + currentDelay * .12) + " ms");
      $("#performanceState") && ($("#performanceState").textContent = pulse % 9 < 3 ? "HANDOFF IN PROGRESS" : "LIVE READINGS");
    }, 420);
  };
}
function bindSimulationControls() {
  const delay = $("#delayRange"),
    loss = $("#lossRange"),
    rate = $("#rateRange");
  if (!delay) return;
  const update = () => {
    $("#delayOut").textContent = delay.value + " ms";
    $("#lossOut").textContent = loss.value + "%";
    $("#rateOut").textContent = rate.value + " / sec";
  };
  [delay, loss, rate].forEach((x) => (x.oninput = update));
  update();
  $$("[data-network-mode]").forEach(
    (b) =>
      (b.onclick = () => {
        networkMode = b.dataset.networkMode;
        $$("[data-network-mode]").forEach((x) =>
          x.classList.toggle("selected", x === b),
        );
        $("#networkModeOut").textContent =
          networkMode === "single" ? "Single" : "Multiple";
        $("#topologyCanvas").innerHTML = topologySvg();
        drawChart();
      }),
  );
  const start = $("#startSim");
  start.onclick = () => {
    if (isRunning) {
      stopTraffic();
      start.textContent = "▶ Start traffic";
      return;
    }
    isRunning = true;
    start.textContent = "Ⅱ Pause traffic";
    log("Traffic generation started.");
    $("#liveStatus").textContent = "TRAFFIC ACTIVE";
    const rateN = +rate.value;
    packetTimer = setInterval(
      () => sendOne(),
      Math.max(350, 1000 / rateN),
    );
  };
  $("#moveNode").onclick = () => moveMobile();
  $("#sendPacket").onclick = () => sendOne();
  $("#showTunnel").onclick = () => {
    const p = $("#routePath");
    p.classList.add("active");
    $("#routePath2").classList.add("active");
    log("Forwarding / tunnel path highlighted.");
    setTimeout(() => {
      $("#routePath")?.classList.remove("active");
      $("#routePath2")?.classList.remove("active");
    }, 4000);
  };
  $("#resetSim").onclick = () => resetSimulation(true);
  $("#downloadReport").onclick = downloadReport;
  $("#saveRun").onclick = saveRun;
  $("#clearRuns").onclick = () => {
    history = [];
    localStorage.removeItem("packetopiaRunHistory");
    drawChart();
    toast("Comparison runs cleared.");
  };
  $$("[data-routing]").forEach(
    (b) =>
      (b.onclick = () => {
        $$("[data-routing]").forEach((x) =>
          x.classList.toggle("selected", x === b),
        );
        const direct = b.dataset.routing === "direct";
        $("#routePath").setAttribute(
          "d",
          direct
            ? "M150 190 L380 190 L610 250"
            : "M150 190 L380 190 L610 190",
        );
        $("#routePath2").style.opacity = direct
          ? ".15"
          : "1";
        log(
          `Routing mode set to ${direct ? "direct" : "triangular"}.`,
        );
      }),
  );
  bindContributionTags();
}
function initCreditsParticleDriftCanvas() {
  const canvas = $("#creditsParticleBg"), page = $(".credits-page");
  if (!canvas || !page) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const count = 1500;
  const palette = ["#4d8dff", "#75c9ff", "#b6ddff", "#ffffff", "#69e5e1", "#7da5ff"];
  const points = [];
  const pointer = { x: 0, y: 0 };
  let width = 1, height = 1, raf = 0, last = performance.now();
  let seed = 29;
  const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
  const resize = () => {
    const rect = page.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, page.scrollHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!points.length) for (let i = 0; i < count; i++) points.push({ x: rnd() * width, y: rnd() * height, z: rnd(), speed: .12 + rnd() * .28, size: 1.2 + rnd() * 2.8, color: palette[Math.floor(rnd() * palette.length)] });
  };
  const track = (event) => { const rect = canvas.getBoundingClientRect(); pointer.x = (event.clientX - rect.left) / Math.max(rect.width, 1) - .5; pointer.y = (event.clientY - rect.top) / Math.max(rect.height, 1) - .5; };
  const draw = (now) => {
    const dt = Math.min((now - last) / 16.67, 2); last = now;
    ctx.clearRect(0, 0, width, height);
    for (const p of points) {
      p.y += p.speed * dt * (0.7 + p.z * 1.2);
      p.x += Math.sin(now * .00025 + p.y * .003) * .08 * dt;
      if (p.y > height + 12) { p.y = -12; p.x = rnd() * width; }
      const parallaxX = pointer.x * (10 + p.z * 28), parallaxY = pointer.y * (5 + p.z * 14);
      const radius = p.size * (.65 + p.z * 1.35);
      const alpha = .35 + p.z * .65;
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = 8 + p.z * 13; ctx.shadowColor = p.color; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x + parallaxX, p.y + parallaxY, radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1; raf = requestAnimationFrame(draw);
  };
  resize();
  const observer = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  observer?.observe(page); window.addEventListener("resize", resize, { passive: true }); canvas.addEventListener("pointermove", track);
  raf = requestAnimationFrame(draw);
  canvas._particleCleanup = () => { cancelAnimationFrame(raf); observer?.disconnect(); window.removeEventListener("resize", resize); canvas.removeEventListener("pointermove", track); };
}
function initCreditsParticleDriftBg() {
  const canvas = $("#creditsParticleBg"), page = $(".credits-page");
  if (!canvas || !page) return;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return initCreditsParticleBg();
  canvas.style.background = "#000";
  const count = 50000;
  const data = new Float32Array(count * 7);
  let seed = 17;
  const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
  const palette = [[.30,.58,1],[.45,.78,1],[.76,.88,1],[.98,.98,1],[.25,.86,.91]];
  for (let i = 0; i < count; i++) {
    const o = i * 7, c = palette[Math.floor(rnd() * palette.length)];
    data[o] = rnd() * 260 - 130; data[o + 1] = rnd() * 220 - 110; data[o + 2] = rnd() * 300 - 150;
    data[o + 3] = c[0]; data[o + 4] = c[1]; data[o + 5] = c[2]; data[o + 6] = 5 + rnd() * 13;
  }
  const makeShader = (type, source) => {
    const shader = gl.createShader(type); if (!shader) return null;
    gl.shaderSource(shader, source); gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = makeShader(gl.VERTEX_SHADER, "attribute vec3 p;attribute vec3 c;attribute float s;uniform float t;uniform vec2 tilt;varying vec3 v;void main(){vec3 q=p;q.y=mod(p.y-t*3.0+110.0,220.0)-110.0;q.z=-150.0+mod(p.z+t*2.2+300.0,300.0);q.x+=tilt.x*q.z*.06;q.y+=tilt.y*q.z*.06;gl_PointSize=s*(1.0+(-q.z/300.0));gl_Position=vec4(q.x/130.0,q.y/110.0,0.0,1.0);v=c;}");
  const fragment = makeShader(gl.FRAGMENT_SHADER, "precision mediump float;varying vec3 v;void main(){float d=length(gl_PointCoord-.5)*2.0;float a=1.0-smoothstep(.35,1.0,d);if(a<.01)discard;gl_FragColor=vec4(v*1.18,a*.95);}");
  if (!vertex || !fragment) return initCreditsParticleBg();
  const program = gl.createProgram(); if (!program) return initCreditsParticleBg();
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return initCreditsParticleBg();
  gl.useProgram(program); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const stride = 7 * 4, position = gl.getAttribLocation(program, "p"), color = gl.getAttribLocation(program, "c"), size = gl.getAttribLocation(program, "s");
  gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(color); gl.vertexAttribPointer(color, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(size); gl.vertexAttribPointer(size, 1, gl.FLOAT, false, stride, 24);
  const time = gl.getUniformLocation(program, "t"), tilt = gl.getUniformLocation(program, "tilt");
  let raf = 0, start = performance.now(); const pointer = { x: 0, y: 0 };
  const resize = () => { const rect = page.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(page.scrollHeight * dpr); canvas.style.height = page.scrollHeight + "px"; gl.viewport(0, 0, canvas.width, canvas.height); };
  const track = (event) => { const rect = canvas.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / Math.max(rect.width, 1) - .5) * .12; pointer.y = ((event.clientY - rect.top) / Math.max(rect.height, 1) - .5) * .12; };
  const draw = (now) => { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(time, (now - start) / 1000); gl.uniform2f(tilt, pointer.x, pointer.y); gl.drawArrays(gl.POINTS, 0, count); raf = requestAnimationFrame(draw); };
  resize(); const observer = "ResizeObserver" in window ? new ResizeObserver(resize) : null; observer?.observe(page); window.addEventListener("resize", resize, { passive: true }); canvas.addEventListener("pointermove", track); raf = requestAnimationFrame(draw);
  canvas._particleCleanup = () => { cancelAnimationFrame(raf); observer?.disconnect(); window.removeEventListener("resize", resize); canvas.removeEventListener("pointermove", track); };
}
function initCreditsParticleBg() {
  const canvas = $("#creditsParticleBg");
  const page = $(".credits-page");
  if (!canvas || !page) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const particles = [];
  let width = 0;
  let height = 0;
  let raf = 0;
  let last = performance.now();
  const pointer = { x: -10000, y: -10000 };
  const random = (seed) => {
    const value = Math.sin(seed * 12.9898) * 43758.5453;
    return value - Math.floor(value);
  };
  const resize = () => {
    const rect = page.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, page.scrollHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!particles.length) {
      const count = Math.min(420, Math.max(260, Math.round((width * height) / 8500)));
      for (let i = 0; i < count; i++)
        particles.push({
          x: random(i + 1) * width,
          y: random(i + 101) * height,
          vx: (random(i + 201) - .5) * 5,
          vy: (random(i + 301) - .5) * 5,
          r: random(i + 401) * 1.4 + .8,
        });
    }
  };
  const draw = (now) => {
    const dt = Math.min(.04, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, width, height);
    particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    });
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 108) continue;
        ctx.strokeStyle = `rgba(190,202,220,${(1 - distance / 108) * .22})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    particles.forEach((p, index) => {
      const px = pointer.x - p.x;
      const py = pointer.y - p.y;
      const pointerDistance = Math.sqrt(px * px + py * py);
      const lit = pointerDistance < 190;
      ctx.fillStyle = lit
        ? "rgba(255,246,0,.96)"
        : index % 4 === 0
          ? "rgba(228,235,245,.78)"
          : "rgba(158,171,193,.58)";
      if (lit) {
        ctx.strokeStyle = `rgba(255,246,0,${(1 - pointerDistance / 190) * .72})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, lit ? p.r + 1.1 : p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    raf = requestAnimationFrame(draw);
  };
  resize();
  const track = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
  };
  const leave = () => {
    pointer.x = -10000;
    pointer.y = -10000;
  };
  canvas.addEventListener("pointermove", track);
  canvas.addEventListener("pointerenter", track);
  canvas.addEventListener("pointerleave", leave);
  const observer = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  observer?.observe(page);
  window.addEventListener("resize", resize, { passive: true });
  raf = requestAnimationFrame(draw);
  canvas._particleCleanup = () => {
    cancelAnimationFrame(raf);
    observer?.disconnect();
    window.removeEventListener("resize", resize);
    canvas.removeEventListener("pointermove", track);
    canvas.removeEventListener("pointerenter", track);
    canvas.removeEventListener("pointerleave", leave);
  };
}
function initCreditsCloudBg() {
  const canvas = $("#creditsParticleBg"), page = $(".credits-page");
  if (!canvas || !page) return;
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return;
  const makeShader = (type, source) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = makeShader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}");
  const fs = makeShader(gl.FRAGMENT_SHADER,
    "precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;" +
    "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
    "float f(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}" +
    "void main(){vec2 u=gl_FragCoord.xy/r.y;float a=r.x/r.y;vec2 p=vec2(u.x*a,u.y);" +
    "vec3 sky=mix(vec3(.015,.06,.16),vec3(.12,.4,.76),smoothstep(0.,1.,p.y));" +
    "float sun=exp(-length(p-vec2(a*.82,.84))*1.1);sky+=vec3(.32,.48,.72)*sun*.35;" +
    "vec2 q=vec2(p.x*.82+t*.012+m.x*.08,p.y*2.35+t*.004+m.y*.04);" +
    "float c=f(q)*.78+f(q*2.5+7.)*.22;c=smoothstep(.46,.7,c);" +
    "float veil=smoothstep(.63,.78,f(vec2(p.x*1.5-t*.006,p.y*5.5+t*.003)))*smoothstep(.08,.8,p.y);" +
    "vec3 white=mix(vec3(.22,.42,.66),vec3(.92,.97,1.),smoothstep(.25,.78,p.y));" +
    "gl_FragColor=vec4(mix(mix(sky,white,c*.84),vec3(.75,.88,1.),veil*.18),1.);}");
  if (!vs || !fs) return;
  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const res = gl.getUniformLocation(program, "r"), time = gl.getUniformLocation(program, "t"), mouse = gl.getUniformLocation(program, "m");
  let width = 1, height = 1, raf = 0, start = performance.now();
  const pointer = { x: 0, y: 0 };
  const resize = () => {
    const rect = page.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, page.scrollHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr); canvas.style.height = height+"px";
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const track = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / Math.max(rect.width, 1) - .5;
    pointer.y = (event.clientY - rect.top) / Math.max(rect.height, 1) - .5;
  };
  const draw = (now) => {
    gl.uniform2f(res, canvas.width, canvas.height); gl.uniform1f(time, (now-start)/1000); gl.uniform2f(mouse, pointer.x, pointer.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3); raf = requestAnimationFrame(draw);
  };
  resize();
  const observer = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  observer?.observe(page); window.addEventListener("resize", resize, { passive: true });
  canvas.addEventListener("pointermove", track);
  raf = requestAnimationFrame(draw);
  canvas._particleCleanup = () => { cancelAnimationFrame(raf); observer?.disconnect(); window.removeEventListener("resize", resize); canvas.removeEventListener("pointermove", track); };
}
function initCreditsWebGLBg() {
  const canvas = $("#creditsParticleBg");
  const page = $(".credits-page");
  if (!canvas || !page) return;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return initCreditsParticleBg();
  const shader = (type, source) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const program = (vsSource, fsSource) => {
    const vs = shader(gl.VERTEX_SHADER, vsSource), fs = shader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    if (!p) return null;
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const lineProgram = program(
    "attribute vec2 p; attribute vec4 c; uniform vec2 s; varying vec4 v; void main(){gl_Position=vec4(p.x/s.x*2.0-1.0,1.0-p.y/s.y*2.0,0,1);v=c;}",
    "precision mediump float; varying vec4 v; void main(){gl_FragColor=v;}",
  );
  const dotProgram = program(
    "attribute vec2 p; attribute float l; uniform vec2 s; uniform float d; varying float v; void main(){gl_PointSize=(l>.5?6.0:3.0)*d;gl_Position=vec4(p.x/s.x*2.0-1.0,1.0-p.y/s.y*2.0,0,1);v=l;}",
    "precision mediump float; varying float v; void main(){float q=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.65,1.0,q))*mix(.7,1.0,v);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.78,.84,.92),vec3(1, .96, 0),v),a);}",
  );
  if (!lineProgram || !dotProgram) return initCreditsParticleBg();
  const lineBuffer = gl.createBuffer(), colorBuffer = gl.createBuffer(), dotBuffer = gl.createBuffer(), litBuffer = gl.createBuffer();
  const rand = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const nodes = [], pointer = { x: -10000, y: -10000 };
  let width = 1, height = 1, raf = 0, last = performance.now();
  const resize = () => {
    const rect = page.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, page.scrollHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); canvas.style.height = height + "px";
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (!nodes.length) {
      const count = Math.min(400, Math.max(260, Math.round(width * height / 8500)));
      for (let i = 0; i < count; i++) nodes.push({ x: rand(i + 1) * width, y: rand(i + 101) * height, vx: (rand(i + 201) - .5) * 5, vy: (rand(i + 301) - .5) * 5 });
    }
  };
  const movePointer = (e) => { const r = canvas.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; };
  const clearPointer = () => { pointer.x = -10000; pointer.y = -10000; };
  const render = (now) => {
    const dt = Math.min(.04, (now - last) / 1000); last = now;
    const positions = [], colors = [], dots = [], lights = [];
    nodes.forEach((n) => {
      n.x += n.vx * dt; n.y += n.vy * dt;
      if (n.x < -20) n.x = width + 20; if (n.x > width + 20) n.x = -20;
      if (n.y < -20) n.y = height + 20; if (n.y > height + 20) n.y = -20;
      dots.push(n.x, n.y);
      const dx = pointer.x - n.x, dy = pointer.y - n.y;
      lights.push(Math.sqrt(dx * dx + dy * dy) < 190 ? 1 : 0);
    });
    let count = 0;
    for (let i = 0; i < nodes.length && count < 8000; i++) for (let j = i + 1; j < nodes.length && count < 8000; j++) {
      const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > 108) continue;
      const alpha = (1 - distance / 108) * .22;
      positions.push(a.x, a.y, b.x, b.y); colors.push(.78, .84, .92, alpha, .78, .84, .92, alpha); count++;
    }
    nodes.forEach((n, i) => { if (lights[i]) { positions.push(n.x, n.y, pointer.x, pointer.y); colors.push(1, .96, 0, .9, 1, .96, 0, .9); } });
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(lineProgram); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.DYNAMIC_DRAW);
    const lp = gl.getAttribLocation(lineProgram, "p"); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.DYNAMIC_DRAW);
    const lc = gl.getAttribLocation(lineProgram, "c"); gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(lineProgram, "s"), width, height); gl.drawArrays(gl.LINES, 0, positions.length / 2);
    gl.useProgram(dotProgram); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dots), gl.DYNAMIC_DRAW);
    const dp = gl.getAttribLocation(dotProgram, "p"); gl.enableVertexAttribArray(dp); gl.vertexAttribPointer(dp, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, litBuffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lights), gl.DYNAMIC_DRAW);
    const dl = gl.getAttribLocation(dotProgram, "l"); gl.enableVertexAttribArray(dl); gl.vertexAttribPointer(dl, 1, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(dotProgram, "s"), width, height); gl.uniform1f(gl.getUniformLocation(dotProgram, "d"), Math.min(window.devicePixelRatio || 1, 2)); gl.drawArrays(gl.POINTS, 0, nodes.length);
    raf = requestAnimationFrame(render);
  };
  resize();
  const observer = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  observer?.observe(page); window.addEventListener("resize", resize, { passive: true });
  canvas.addEventListener("pointermove", movePointer); canvas.addEventListener("pointerenter", movePointer); canvas.addEventListener("pointerleave", clearPointer);
  raf = requestAnimationFrame(render);
  canvas._particleCleanup = () => { cancelAnimationFrame(raf); observer?.disconnect(); window.removeEventListener("resize", resize); canvas.removeEventListener("pointermove", movePointer); canvas.removeEventListener("pointerenter", movePointer); canvas.removeEventListener("pointerleave", clearPointer); };
}
function bindContributorCarousel() {
  const scroller = $("#contributorScroller");
  if (!scroller) return;
  const cards = $$("#contributorScroller [data-scroll-card]");
  const progress = $(".carousel-progress i");
  const cycleSize = Math.round(cards.length / 3);
  let activeIndex = cycleSize;
  let locked = false;
  let pointerStart = 0;
  const positions = ["arc-left-2", "arc-left-1", "is-active", "arc-right-1", "arc-right-2"];
  const setPositions = (animate = true) => {
    scroller.classList.toggle("is-moving", animate);
    cards.forEach((card) => {
      card.classList.remove("is-active", "arc-left-1", "arc-left-2", "arc-right-1", "arc-right-2", "is-hidden");
      const relative = cards.indexOf(card) - activeIndex;
      const position = positions[relative + 2];
      card.classList.add(position || "is-hidden");
    });
    if (progress)
      progress.style.transform = `translateX(${(activeIndex % cycleSize) * 100}%)`;
  };
  const normalizeLoop = () => {
    if (activeIndex >= cycleSize * 2) {
      activeIndex -= cycleSize;
      setPositions(false);
    } else if (activeIndex < cycleSize) {
      activeIndex += cycleSize;
      setPositions(false);
    }
  };
  const move = (direction) => {
    if (locked) return;
    locked = true;
    activeIndex += direction;
    setPositions(true);
    window.setTimeout(() => {
      normalizeLoop();
      locked = false;
    }, 520);
  };
  scroller.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (Math.abs(event.deltaY) > 3 || Math.abs(event.deltaX) > 3)
      move(event.deltaY > 0 || event.deltaX > 0 ? 1 : -1);
  }, { passive: false });
  scroller.addEventListener("pointerdown", (event) => {
    pointerStart = event.clientX;
    scroller.setPointerCapture?.(event.pointerId);
    scroller.classList.add("is-grabbing");
  });
  scroller.addEventListener("pointerup", (event) => {
    const distance = event.clientX - pointerStart;
    scroller.classList.remove("is-grabbing");
    if (Math.abs(distance) > 35) move(distance < 0 ? 1 : -1);
  });
  scroller.addEventListener("pointercancel", () => scroller.classList.remove("is-grabbing"));
  setPositions(false);
}
function bindContributionTags() {
  $$(".contribution-tag").forEach((tag) => {
    let dragging = false,
      startX = 0,
      lastX = 0,
      lastTime = 0,
      dragX = 0,
      velocity = 0;
    const release = (event) => {
      if (!dragging) return;
      dragging = false;
      tag.classList.remove("is-dragging");
      const pullX = Math.max(-72, Math.min(72, dragX + velocity * 8));
      const pullAngle = Math.max(-12, Math.min(12, pullX * 0.12));
      tag.style.setProperty("--tag-pull-x", pullX + "px");
      tag.style.setProperty("--tag-pull-angle", pullAngle + "deg");
      tag.classList.add("is-releasing");
      if (event?.pointerId != null && tag.hasPointerCapture?.(event.pointerId))
        tag.releasePointerCapture(event.pointerId);
      window.setTimeout(() => {
        tag.classList.remove("is-releasing");
        tag.style.setProperty("--tag-drag-x", "0px");
        tag.style.setProperty("--tag-drag-angle", "0deg");
      }, 900);
    };
    tag.addEventListener("pointerdown", (event) => {
      dragging = true;
      startX = event.clientX;
      lastX = event.clientX;
      lastTime = performance.now();
      dragX = 0;
      velocity = 0;
      tag.classList.remove("is-releasing");
      tag.classList.add("is-dragging");
      tag.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    tag.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const now = performance.now();
      const elapsed = Math.max(8, now - lastTime);
      velocity = (event.clientX - lastX) / elapsed;
      dragX = Math.max(-90, Math.min(90, event.clientX - startX));
      tag.style.setProperty("--tag-drag-x", dragX + "px");
      tag.style.setProperty(
        "--tag-drag-angle",
        Math.max(-14, Math.min(14, dragX * 0.14)) + "deg",
      );
      lastX = event.clientX;
      lastTime = now;
    });
    tag.addEventListener("pointerup", release);
    tag.addEventListener("pointercancel", release);
  });
}
function log(text) {
  const now = new Date(),
    stamp = now.toLocaleTimeString([], {
      minute: "2-digit",
      second: "2-digit",
    });
  eventLog.unshift({ time: stamp, text });
  eventLog = eventLog.slice(0, 20);
  const el = $("#eventLog");
  if (el) el.innerHTML = eventLog.map(logRow).join("");
}
function sendOne() {
  if (!$("#sentMetric")) return;
  sent++;
  const chance = +$("#lossRange").value / 100;
  const failed = Math.random() < chance;
  setTimeout(
    () => {
      if (failed) {
        lost++;
        log(
          `Packet #${sent} <b>lost</b> under current model settings.`,
        );
      } else {
        received++;
        log(
          `Packet #${sent} delivered through current route.`,
        );
      }
      updateMetrics();
      drawChart();
    },
    Math.min(1000, +$("#delayRange").value / 2),
  );
  updateMetrics();
  animatePacket();
}
function sendBatch(n = 5) {
  for (let i = 0; i < n; i++)
    setTimeout(() => sendOne(), i * 150);
}
function moveMobile() {
  if (!$("#mobileNodeSvg")) return;
  const delay = +$("[id=delayRange]").value;
  moved = !moved;
  const node = $("#mobileNodeSvg"),
    label = $("#mobileLabel");
  if (networkMode === "multi" && moved) {
    node.setAttribute("transform", "translate(615 225)");
    label.setAttribute("x", "636");
  } else if (moved) {
    node.setAttribute("transform", "translate(560 225)");
    label.setAttribute("x", "581");
  } else {
    node.setAttribute("transform", "translate(165 225)");
    label.setAttribute("x", "186");
  }
  $("#routePath").classList.add("active");
  $("#liveStatus").textContent = "HANDOFF IN PROGRESS";
  log(
    `Handoff initiated. Configured interruption: ${delay} ms.`,
  );
  handoffMs = delay;
  $("#handoffMetric").textContent = handoffMs + " ms";
  const start = performance.now();
  $("#moveNode").disabled = true;
  setTimeout(() => {
    const elapsed = Math.round(performance.now() - start);
    handoffMs = elapsed;
    recoveryMs = Math.round(elapsed + Math.random() * 120);
    $("#moveNode").disabled = false;
    $("#liveStatus").textContent = "SESSION CONNECTED";
    $("#routePath").classList.remove("active");
    log(
      `Handoff complete. Session remains active in the model; observed animation duration ${elapsed} ms.`,
    );
    updateMetrics();
    updateReport();
    sendBatch(2);
  }, delay);
}
function animatePacket() {
  const group = $("#packetDots");
  if (!group) return;
  const ns = "http://www.w3.org/2000/svg",
    c = document.createElementNS(ns, "circle");
  c.setAttribute("r", "5");
  c.setAttribute("class", "packet-dot");
  c.innerHTML =
    '<animateMotion dur="1.3s" fill="freeze" path="M150 190 L380 190 L580 250"/>';
  group.appendChild(c);
  setTimeout(() => c.remove(), 1500);
}
function updateMetrics() {
  ["sent", "received", "lost"].forEach((k) => {
    const el = $("#" + k + "Metric");
    if (el) el.textContent = { sent, received, lost }[k];
  });
  if ($("#handoffMetric"))
    $("#handoffMetric").textContent = handoffMs + " ms";
  updateReport();
}
function updateReport() {
  const el = $("#reportText");
  if (!el) return;
  const lossPct = sent
    ? ((lost / sent) * 100).toFixed(1)
    : "0.0";
  el.innerHTML = `<strong>Run ${String(runCount + 1).padStart(2, "0")} summary.</strong> ${sent} packets generated; ${received} delivered and ${lost} lost (${lossPct}% of generated packets so far). Configured handoff delay: ${$("#delayRange")?.value || 180} ms. Measured handoff animation: ${handoffMs} ms. ${moved ? "The mobile node has changed network attachment." : "The node has not yet completed a handoff."} These values are generated by this browser-based teaching model.`;
}
function resetSimulation(show = true) {
  stopTraffic();
  sent = 0;
  received = 0;
  lost = 0;
  handoffMs = 0;
  recoveryMs = 0;
  moved = false;
  runCount++;
  eventLog = [];
  if ($("#mobileNodeSvg")) {
    $("#mobileNodeSvg").setAttribute(
      "transform",
      "translate(165 225)",
    );
    $("#mobileLabel").setAttribute("x", "186");
    $("#routePath").classList.remove("active");
    $("#routePath2").classList.remove("active");
    $("#liveStatus").textContent = "READY";
    $("#startSim").textContent = "▶ Start traffic";
    $("#eventLog").innerHTML =
      '<div class="log-entry"><time>00:00</time><span>Lab reset. Ready for a new run.</span></div>';
    $("#runLabel").textContent =
      "RUN " + String(runCount + 1).padStart(2, "0");
    updateMetrics();
    drawChart();
    if (show)
      toast("Experiment reset. Ready for a new run.");
  }
}
function stopTraffic() {
  isRunning = false;
  clearInterval(packetTimer);
  packetTimer = null;
}
function drawChart() {
  const canvas = $("#performanceChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(145,165,189,.17)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    let y = 18 + (i * (h - 45)) / 4;
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(w - 12, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#819bb8";
  ctx.font = "12px DM Mono";
  ctx.fillText("PACKETS", 4, 14);
  ctx.fillText("RUN →", w - 65, h - 5);
  let values = history.length
    ? history.map((x) => x.received)
    : [received];
  const max = Math.max(5, ...values);
  ctx.strokeStyle = "#5ce1d2";
  ctx.lineWidth = 3;
  ctx.beginPath();
  values.forEach((v, i) => {
    let x =
        55 +
        (i * (w - 90)) / Math.max(1, values.length - 1),
      y = h - 30 - (v / max) * (h - 65);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  values.forEach((v, i) => {
    let x =
        55 +
        (i * (w - 90)) / Math.max(1, values.length - 1),
      y = h - 30 - (v / max) * (h - 65);
    ctx.fillStyle = "#5ce1d2";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dceaff";
    ctx.font = "11px DM Mono";
    ctx.fillText(v, x - 4, y - 11);
  });
}
function saveRun() {
  history.push({
    run: history.length + 1,
    experiment: simMode,
    experimentName: simulations.find((item) => item.id === simMode)?.title || simMode,
    savedAt: new Date().toISOString(),
    sent,
    received,
    lost,
    delay: handoffMs,
    lossPct: sent ? (lost / sent) * 100 : 0,
  });
  localStorage.setItem("packetopiaRunHistory", JSON.stringify(history));
  drawChart();
  toast("Run saved to comparison chart.");
}
function downloadReport() {
  const txt = `Packetopia — Experiment Report\nExperiment: ${simulations.find((s) => s.id === simMode)?.title}\nRun: ${runCount + 1}\nScenario: ${networkMode}\nConfigured handoff delay: ${$("#delayRange")?.value || 180} ms\nConfigured packet loss probability: ${$("#lossRange")?.value || 5}%\nPackets sent: ${sent}\nPackets delivered: ${received}\nPackets lost: ${lost}\nObserved handoff animation: ${handoffMs} ms\nRecovery estimate: ${recoveryMs} ms\n\nNote: Browser-based illustrative teaching simulation, not a measurement from a real network.\n`;
  const blob = new Blob([txt], { type: "text/plain" }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "packetopia-experiment-report.txt";
  a.click();
  URL.revokeObjectURL(url);
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-route]");
  if (btn && btn.tagName === "A") {
    e.preventDefault();
    go(btn.dataset.route);
  }
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-show-quiz]");
  if (!button) return;
  button.hidden = true;
  button.nextElementSibling?.classList.remove("is-hidden");
});
document.documentElement.dataset.theme = "light";
function init() {
  const intro = $("#intro");
  const dismissIntro = () => {
    clearTimeout(introTimer);
    intro.classList.add("hidden");
    $(".app-shell").classList.add("ready");
  };
  $("#skipIntro").onclick = dismissIntro;
  // Intro animation temporarily disabled for testing.
  dismissIntro();
  const mobileNavToggle = $(".mobile-nav-toggle"),
    mobileNavPanel = $(".mobile-nav-panel");
  if (mobileNavToggle && mobileNavPanel) {
    mobileNavToggle.onclick = () => {
      const open = mobileNavPanel.classList.toggle("open");
      mobileNavToggle.setAttribute("aria-expanded", String(open));
    };
    $$(".menu-submenu-toggle").forEach((button) => {
      button.onclick = () => {
        const open = button.parentElement.classList.toggle("open");
        button.setAttribute("aria-expanded", String(open));
      };
    });
    document.addEventListener("click", (event) => {
      if (!mobileNavPanel.classList.contains("open")) return;
      if (!mobileNavPanel.contains(event.target) && !mobileNavToggle.contains(event.target)) {
        mobileNavPanel.classList.remove("open");
        mobileNavToggle.setAttribute("aria-expanded", "false");
      }
    });
  }
  initPackettoPet();
  render();
  loadFullLessonNotes();
}

function initPackettoPet() {
  const pet = $("#packettoPet"), toggle = $("#petToggle"), close = $("#packettoPetClose"), action = $("#packettoPetAction"), bubble = $("#packettoPetBubble");
  if (!pet) return;
  // The companion starts hidden on every fresh site load; users can enable it from the menu.
  let isVisible = false;
  const setVisible = (nextVisible) => {
    isVisible = Boolean(nextVisible);
    pet.classList.toggle("is-off", !isVisible);
    pet.setAttribute("aria-hidden", String(!isVisible));
    pet.style.visibility = isVisible ? "visible" : "hidden";
    if (toggle) {
      toggle.setAttribute("aria-checked", String(isVisible));
      toggle.setAttribute("aria-label", isVisible ? "Turn Professor Packetto off" : "Turn Professor Packetto on");
      const state = toggle.querySelector("b");
      if (state) state.textContent = isVisible ? "On" : "Off";
    }
    localStorage.setItem("mobinet-packetto-pet", isVisible ? "on" : "off");
  };
  setVisible(isVisible);
  document.addEventListener("click", (event) => {
    const button = event.target.closest?.("#petToggle");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    setVisible(button.getAttribute("aria-checked") !== "true");
  }, true);
  close?.addEventListener("click", () => setVisible(false));
  const act = (kind) => {
    const messages = { wave: "Hello, network explorers!", think: "Tracing the best route…", packet: "Packet delivered!" };
    pet.classList.remove("is-waving", "is-thinking", "is-packet");
    void pet.offsetWidth;
    pet.classList.add(`is-${kind}`);
    if (bubble) bubble.textContent = messages[kind];
  };
  action?.addEventListener("click", () => act("wave"));
  pet.querySelectorAll("[data-pet-action]").forEach((button) => button.addEventListener("click", () => act(button.dataset.petAction)));
  let actionIndex = 0;
  const ambientActions = ["wave", "think", "packet", "wave"];
  const runAmbientAction = () => {
    if (!pet.classList.contains("is-off")) act(ambientActions[actionIndex++ % ambientActions.length]);
  };
  setTimeout(runAmbientAction, 2200);
  setInterval(runAmbientAction, 9000);
  document.addEventListener("pointermove", (event) => {
    const x = ((event.clientX / Math.max(1, innerWidth)) - .5) * 2;
    const y = ((event.clientY / Math.max(1, innerHeight)) - .5) * 2;
    pet.style.setProperty("--pet-look-x", `${x * 5}deg`);
    pet.style.setProperty("--pet-look-y", `${y * -3}deg`);
  }, { passive: true });
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-route], [data-open-sim]")) act("think");
  });
}

/* Canvas adaptation of the approved ASCII sphere; its glyphs are deliberately only 0 and 1. */
function startIntroPlanet() {
  const canvas = $("#introPlanet"),
    intro = $("#intro");
  if (!canvas || !intro) return;
  const ctx = canvas.getContext("2d"),
    reduced = matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
  let frame = 0,
    start = performance.now();
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2),
      r = intro.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    canvas.style.width = r.width + "px";
    canvas.style.height = r.height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const hash = (a, b) => {
    let n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  const draw = (now) => {
    const r = intro.getBoundingClientRect(),
      w = r.width,
      h = r.height,
      diam = Math.min(w * 0.74, h * 0.93, 620),
      R = diam / 2,
      cell = Math.max(8, Math.min(13, diam / 48)),
      cx = w / 2,
      cy = h / 2 - 8,
      t = reduced.matches ? 0 : (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${Math.round(cell * 1.16)}px "DM Mono", monospace`;
    for (let y = -R; y <= R; y += cell * 1.4) {
      for (let x = -R; x <= R; x += cell) {
        const u = x / R,
          v = y / R,
          rr = u * u + v * v;
        if (rr > 1) continue;
        const z = Math.sqrt(1 - rr),
          lat = Math.asin(-v),
          lon = Math.atan2(u, z) - t * 0.72,
          band =
            0.5 +
            0.5 *
              Math.cos(
                lat * 12 +
                  Math.sin(lon * 2.4 + lat * 3) * 0.9,
              ),
          texture = hash(
            Math.floor((lon + t) * 11),
            Math.floor(lat * 18),
          );
        if (band < 0.2 || texture < 0.16) continue;
        const light = Math.max(
            0,
            -0.34 * u - 0.38 * v + 0.86 * z,
          ),
          brightness = 0.16 + 0.84 * light,
          edge = Math.min(1, (1 - rr) * 8);
        if (brightness * edge < 0.16) continue;
        ctx.globalAlpha = Math.min(
          1,
          brightness * edge + 0.12,
        );
        ctx.fillStyle =
          brightness > 0.7 ? "#5ce1d2" : "#63a9ff";
        ctx.fillText(
          hash(x / cell, y / cell + t * 4) > 0.5
            ? "1"
            : "0",
          cx + x,
          cy + y,
        );
      }
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };
  new ResizeObserver(resize).observe(intro);
  resize();
  frame = requestAnimationFrame(draw);
  intro.addEventListener(
    "transitionend",
    () => {
      if (intro.classList.contains("hidden"))
        cancelAnimationFrame(frame);
    },
    { once: true },
  );
}
// Restore the current view in this tab before the first render.
try {
  const saved = JSON.parse(sessionStorage.getItem('mobinet-view') || 'null');
  if (saved && ['home','explore','about','credits','learning','player','simulations','sim'].includes(saved.route)) {
    route=saved.route;
    if (simulations.some(s=>s.id===saved.simMode)) simMode=saved.simMode;
    activeLesson=Math.max(0,Math.min(lessons.length-1,Number(saved.activeLesson)||0));
    activeStage=Math.max(0,Number(saved.activeStage)||0);
    if (['player','learning','simulations'].includes(saved.returnRoute)) simulationReturnRoute=saved.returnRoute;
    performanceIntroStep=Math.max(0,Math.min(3,Number(saved.performanceIntroStep)||0));
    routingIntroStep=Math.max(0,Math.min(3,Number(saved.routingIntroStep)||0));
    protocolGuideStep=Math.max(0,Math.min(5,Number(saved.protocolGuideStep)||0));
  }
} catch (_) {}
init();

/* Experiment 04: a compact, guided handoff story. */
function protocolStorySvg(step) {
  const paths = ["M120 224 Q202 92 300 104", "M700 224 Q650 164 604 224", "M700 224 Q648 154 604 224 Q456 42 300 104", "M120 224 Q202 92 300 104", "M120 224 Q202 92 300 104 Q450 38 604 224 Q650 175 700 224", "M700 224 Q650 175 604 224 Q456 42 300 104 Q202 92 120 224"];
  const path = paths[step], tunnel = step === 4 || step === 5;
  return `<svg viewBox="0 0 820 330" class="handoff-story-svg" aria-label="Mobile IPv4 handoff scene"><defs><linearGradient id="storyTunnel" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#5d87ee"/><stop offset=".5" stop-color="#8e75df"/><stop offset="1" stop-color="#46b9a8"/></linearGradient></defs><path class="story-route-muted" d="M120 224 Q202 92 300 104 Q456 42 604 224 Q650 175 700 224"/><path class="story-route ${tunnel ? "is-tunnel" : ""}" d="${path}"/><path class="story-route-core" d="${path}"/><circle class="story-halo" cx="300" cy="104" r="46"/><circle class="story-halo story-foreign-halo" cx="604" cy="224" r="42"/><image href="assets/network-server.png" x="70" y="176" width="100" height="96"/><image href="assets/home-network-hub.png" x="255" y="54" width="90" height="92"/><image href="assets/cell-signal-tower.png" x="568" y="161" width="70" height="108"/><image href="assets/mobile-node-device.png" x="656" y="178" width="92" height="94"/><text x="120" y="300">CORRESPONDENT</text><text x="300" y="34">HOME AGENT</text><text x="604" y="300">FOREIGN AGENT</text><text x="700" y="300">MOBILE NODE</text>${tunnel ? '<g class="story-tunnel-tag"><rect x="385" y="138" width="153" height="29" rx="14"/><text x="462" y="157">OUTER HEADER → CoA</text></g>' : ""}<g class="story-packets"><circle r="7"><animateMotion dur="3.1s" repeatCount="indefinite" path="${path}"/></circle><circle r="5" opacity=".8"><animateMotion dur="3.1s" begin="-1.05s" repeatCount="indefinite" path="${path}"/></circle><circle r="4" opacity=".65"><animateMotion dur="3.1s" begin="-2.1s" repeatCount="indefinite" path="${path}"/></circle></g></svg>`;
}
function protocolSimulationPage() {
  const steps = [
    ["At home: the node has one permanent identity", "The mobile node is reachable through its Home Address, 10.24.8.17. Normal traffic is delivered on its home network.", "Home Address", "No handoff yet"],
    ["The mobile node enters a foreign network", "The device leaves its home attachment and connects to the Foreign Agent. Its Home Address does not change.", "Network movement", "New attachment detected"],
    ["The Care-of Address is registered", "The Foreign Agent provides a temporary Care-of Address: 172.16.4.22. The Home Agent stores this binding so it knows the node's current location.", "Care-of Address", "Binding updated at Home Agent"],
    ["A correspondent sends a packet", "The correspondent still addresses the packet to 10.24.8.17. It does not need to know that the mobile node has moved.", "Incoming packet", "Destination stays: Home Address"],
    ["The Home Agent encapsulates and tunnels", "The Home Agent wraps the original packet in an outer IPv4 header addressed to the Care-of Address. The tunnel carries both headers across the network.", "Encapsulation", "Outer header → 172.16.4.22"],
    ["The packet arrives — and the node can reply", "The Foreign Agent removes the outer header and delivers the original packet to the mobile node. Replies leave from the foreign network while keeping the node's Home Address as the source identity in this teaching model.", "Delivery & reply", "Decapsulated; reply path active"],
  ];
  const step = steps[protocolGuideStep], names = ["Home", "Move", "Register CoA", "Incoming", "Tunnel", "Reply"], isLast = protocolGuideStep === steps.length - 1;
  return `<section class="protocol-page protocol-story-page"><div class="protocol-topbar">${simulationBackButton()}<span>MOBILE IPv4 HANDOFF · STEP ${protocolGuideStep + 1} / ${steps.length}</span><button class="protocol-replay" id="replayProtocolGuide">Replay</button></div><header class="protocol-story-heading"><div><span class="protocol-story-kicker">EXPERIMENT 04 · GUIDED SIMULATION</span><h1>One mobile node.<br><em>One continuous conversation.</em></h1><p>Watch what changes during a Mobile IPv4 handoff — and what deliberately stays the same.</p></div><div class="protocol-story-status"><i></i><span>${step[3]}</span></div></header><main class="protocol-story-layout"><section class="protocol-story-stage"><div class="protocol-stage-bar"><span>LIVE NETWORK MAP</span><span>${step[2].toUpperCase()}</span></div><div class="protocol-story-visual">${protocolStorySvg(protocolGuideStep)}<div class="protocol-story-address"><b>HOME ADDRESS</b><span>10.24.8.17</span></div>${protocolGuideStep >= 2 ? '<div class="protocol-story-coa"><b>CARE-OF ADDRESS</b><span>172.16.4.22</span></div>' : ""}</div><div class="protocol-story-inspector"><span>PACKET INSPECTOR</span><div class="packet-chip ${protocolGuideStep >= 4 ? "is-outer" : ""}"><small>OUTER IPv4</small><b>${protocolGuideStep >= 4 ? "To CoA 172.16.4.22" : "Not added yet"}</b></div><div class="packet-chip is-inner"><small>ORIGINAL IPv4</small><b>To Home Address 10.24.8.17</b></div></div></section><aside class="protocol-story-guide"><span class="protocol-step-label">STEP ${String(protocolGuideStep + 1).padStart(2, "0")} · ${step[2].toUpperCase()}</span><h2>${step[0]}</h2><p>${step[1]}</p><div class="protocol-teach-note"><i>i</i><span>${protocolGuideStep >= 4 ? "Encapsulation adds an outer header; decapsulation removes it at the foreign network." : "The Home Address is the stable identity used by the correspondent."}</span></div><div class="protocol-story-actions"><button class="button-secondary" id="previousProtocolGuide" ${protocolGuideStep === 0 ? "disabled" : ""}>← Back</button><button class="button-primary" id="nextProtocolGuide">${isLast ? "Start again ↻" : "Next: " + names[protocolGuideStep + 1] + " →"}</button></div></aside></main><nav class="protocol-story-rail" aria-label="Handoff steps">${names.map((name, i) => `<button class="${i === protocolGuideStep ? "active" : ""} ${i < protocolGuideStep ? "done" : ""}" data-protocol-step="${i}"><b>${i + 1}</b><span>${name}</span></button>`).join("")}</nav></section>`;
}
function bindProtocolSimulation() {
  if (simMode !== "protocol") return;
  const next = $("#nextProtocolGuide"), previous = $("#previousProtocolGuide"), replay = $("#replayProtocolGuide");
  if (next) next.onclick = () => { protocolGuideStep = protocolGuideStep === 5 ? 0 : protocolGuideStep + 1; render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  if (previous) previous.onclick = () => { protocolGuideStep = Math.max(0, protocolGuideStep - 1); render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  if (replay) replay.onclick = () => { protocolGuideStep = 0; render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  $$("[data-protocol-step]").forEach((button) => button.onclick = () => { protocolGuideStep = +button.dataset.protocolStep; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
}

/* Keep Experiment 04 pointed at the reference-grade build above. */
function protocolSimulationPage() { return '<iframe title="Mobile IPv4 illustrated handoff lab" src="simulation4/index.html" style="display:block;width:100%;height:max(900px,calc(100vh - 60px));border:0;border-radius:16px" id="illustratedHandoff"></iframe>'; }
function bindProtocolSimulation() { window.onkeydown=null; }

window.addEventListener("message",event=>{if(event.origin!==location.origin || event.source!==document.getElementById("illustratedHandoff")?.contentWindow || event.data?.type!=="handoff-navigate")return;if(["home","learning","simulations"].includes(event.data.route)){go(event.data.route);}});

const illustratedReturnRoute = new URLSearchParams(location.search).get("view");
if (["home","learning","simulations"].includes(illustratedReturnRoute) && !sessionStorage.getItem("mobinet-view")) go(illustratedReturnRoute);

window.addEventListener("message",event=>{const frame=document.getElementById("illustratedHandoff");if(frame && event.origin===location.origin && event.source===frame.contentWindow && event.data?.type==="handoff-resize" && Number.isFinite(event.data.height)){frame.style.height=Math.max(600,Math.min(6000,event.data.height))+"px";}});

function explorePage() {
  return `<section class="page-hero"><div class="crumb">PACKETOPIA / EXPLORE</div>
  <h1>Explore the virtual lab</h1><p>Choose where you want to start.</p>
  <div class="explore-options">
    <button data-route="learning"><strong>Learning path</strong><span>Study mobile handoff step by step. →</span></button>
    <button data-route="simulations"><strong>Simulation lab</strong><span>Explore interactive network experiments. →</span></button>
    <button data-route="about"><strong>About</strong><span>Learn about Packetopia. →</span></button>
    <button data-route="credits"><strong>Credits</strong><span>Meet the contributors. →</span></button>
  </div></section>`;
}
