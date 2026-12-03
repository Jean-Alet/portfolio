// Contenu de l'e-portfolio. Modifie le texte entre guillemets ; garde les virgules et accolades.
// Toute valeur qui commence par TODO: s'affiche en case jaune « TO COMPLETE ».
window.PORTFOLIO = {
  "_readme": "Every string starting with TODO: is shown on the site as a yellow 'to complete' box, and counted in the footer. Replace them all before 3 December 2026, 6 p.m. Image paths point to assets/photos/; documents to assets/docs/.",
  "person": {
    "name": "Jean Alet",
    "headline": "Apprentice engineer: student at ENSEEIHT, working at AKAWAN",
    "location": "Toulouse, France",
    "email": "jean.alet06@gmail.com",
    "linkedin": "https://www.linkedin.com/in/jean-alet/",
    "github": "https://github.com/Jean-Alet",
    "photo": "assets/photos/portrait.jpg",
    "photoTodo": "TODO: a portrait of you (not a stock image) — save it as assets/photos/portrait.jpg and write that path in person.photo",
    "uvp": "I build the data pipelines that make AI useful: I turn raw data, like a match video or a sales team's activity, into numbers people can use.",
    "languages": "French (native) · English (TOEIC 920)"
  },
  "welcome": {
    "intro": "Hi, I'm Jean. I'm in my first year of engineering school at ENSEEIHT (INP-N7), in computer science, networks and telecoms. I'm also an apprentice software engineer at AKAWAN, an IT services company that works with aerospace, defence and industry. This portfolio follows my pitch: where I am now, how I got here, and where I want to go.",
    "now": "I study at ENSEEIHT (2026–2029) and I've been an apprentice at AKAWAN since September 2026. My current mission is AKAWAN's sales prospecting app, which is slowly becoming a full CRM. The goal: help salespeople work faster and give the company real data on the companies it contacts.",
    "past": "I chose computer science because I love it. I did the first two years of the BUT in computer science at IUT de Toulouse (2024–2026, databases & AI track), which gave me a DUT. I had one goal: join N7 as an apprentice. For me, an apprenticeship is the best way into today's job market: three years of real projects and responsibilities during my degree, instead of discovering the job after graduating.",
    "future": [
      {
        "term": "Near term (6–12 months)",
        "text": "Get better at my job at AKAWAN, where I'm turning the prospecting app into a CRM with a statistics dashboard. Pass a first cloud or data engineering certification. Release Volley AI v2: a detector trained on my own dataset and a top-down view of the court."
      },
      {
        "term": "Mid term (2027–2029)",
        "text": "Go from building app features to running a whole data pipeline at AKAWAN (industrial data is part of my job description). Spend my S9 abroad, with Japan as my first choice (see the Mobility sheet), and choose the most data-focused courses at N7."
      },
      {
        "term": "Long term (after 2029)",
        "text": "Become a data engineer in an industry that uses a lot of AI, ideally aerospace or industrial clients like AKAWAN's. I want to build the reliable pipelines that AI models need to work in real life. That's the job in the ad on the Career sheet."
      }
    ],
    "pitch": {
      "video": "assets/video/pitch.mp4",
      "note": "My 3-minute elevator pitch: Now, Past, Future.",
      "footnote": "* Sorry for the few hesitations, especially near the end. I spoke without a script, with only a few notes to remember the names of the people I interviewed and what they do."
    }
  },
  "projects": {
    "featured": {
      "name": "Volley AI",
      "tagline": "Automatic volleyball statistics from match video.",
      "context": "Personal project, built alone. I started it about a year ago (late 2025) and I keep improving it as new models come out.",
      "problem": "To count what each player does in a match (serves, receptions, sets, attacks, blocks), you usually have to rewatch the whole video and count by hand. I play in a club myself (USRVB, Ramonville), so I wanted the computer to do it.",
      "what": [
        "A Python computer-vision pipeline that reads a match video and gives statistics for each player.",
        "It detects the players and the ball, then tracks them (ByteTrack) so each player keeps the same ID from one frame to the next.",
        "It sorts players into teams using SigLIP image embeddings, so each player is on the right side.",
        "It detects actions using one shared list: serve, receive, set, attack, block.",
        "A court filter keeps only the players on the court, with some margin for servers and attackers standing outside the lines.",
        "My own dataset, labelled on Roboflow: about 1,500 images and 12 classes (ball, net, player, five player actions, jersey number, referee, poles and antennas)."
      ],
      "stack": [
        "Python",
        "OpenCV",
        "supervision",
        "ByteTrack",
        "Hugging Face transformers (SigLIP)",
        "YOLOv8 (moving to RF-DETR)",
        "Roboflow"
      ],
      "role": "Everything: defining the problem, labelling the dataset, designing the pipeline, coding and debugging.",
      "status": "The whole pipeline works from start to finish (slowly, on CPU). I reorganised the code so the list of actions is defined in one place and new actions can easily be added to the player stats.",
      "next": [
        "Train RF-DETR on my dataset to replace YOLOv8n and lose fewer player IDs when players overlap.",
        "Add a court homography (that's why the net, poles and antennas are labelled) to place the players on a top-down court.",
        "Build a statistics view, per team and per player: right now the stats are calculated but not shown in their own tab."
      ],
      "learnt": "The data matters more than the model: my biggest improvements came from labelling better, not from changing models. Following a player is harder than detecting one: if a player is hidden for half a second, the program sees a new player unless tracking is set up well. And because the field changes every few months (YOLOv8 today, RF-DETR next), I learnt to build the pipeline so that each step can be replaced without rewriting the rest. That's why I reorganised it around one shared list of actions.",
      "results": "It's still in development, but just from the statistics I can already almost rebuild each team's points without watching the video, with a few small errors.",
      "pipeline": [
        "Video",
        "Detection",
        "Tracking",
        "Team",
        "Actions",
        "Stats"
      ],
      "images": [
        {
          "src": "assets/photos/volley-frame.jpg",
          "caption": "Detection on a real match: players (purple, with jersey numbers), referees (red), poles and antennas, net and ball."
        }
      ],
      "repo": "https://github.com/Jean-Alet",
      "label": "Project 2 · Personal project",
      "dates": "Since late 2025 · in progress"
    },
    "specialty": {
      "title": "The specialty I'm aiming for: data engineering",
      "text": "A data engineer builds everything that comes before the AI model: collecting data, cleaning it, storing it, moving it safely and making it available to the people and models that need it. I always end up doing this. In Volley AI, most of the work is turning raw video into clean, organised events. At AKAWAN, the prospecting app is useful because of the data it keeps on each company. Now that AI is everywhere, models are easy to get, but good, reliable data is not. That's the skill I want to be known for."
    },
    "intro": "One project from my company, one personal project, then the other projects and internships I did before. Each project follows the same steps: context, problem, what I did, result, what I learnt.",
    "company": {
      "label": "Project 1 · Company project at AKAWAN",
      "name": "From a prospecting app to a full CRM",
      "tagline": "An internal web app for AKAWAN's salespeople, rebuilt around what they really use.",
      "dates": "Since September 2026 · in progress",
      "pipeline": [
        "Prospect",
        "Contact",
        "Call / email",
        "Client",
        "Stats"
      ],
      "context": "AKAWAN's salespeople use an internal web app to find companies to contact (prospects). They write down their calls, emails and contacts in it. The app is connected to HubSpot, the company's CRM, through its API, and exports contact lists as CSV files for lemlist, which sends email campaigns. The users are salespeople, not developers.",
      "problem": "The app had grown one feature at a time. The salespeople told us it was too complex and hard to learn, so they didn't use some parts at all, and the information about each company was spread across many screens.",
      "what": [
        "I listened to the salespeople's feedback and listed what they really use, and what they don't.",
        "Phase 1, finished on 18 November 2026: I reorganised the code so it's easier to change without breaking things.",
        "While moving the code, I check for regressions, broken imports and code duplicated between the old and the new structure.",
        "Phase 2, in progress: I'm rebuilding the app around clear tabs: Prospects (with a \"priority\" sub-tab), Clients and Documents (email templates and proposals linked to a company). All tabs must behave the same way.",
        "I'm adding tasks linked to a company, and a statistics dashboard that compares calls and emails and what they led to.",
        "I keep the critical features working: the HubSpot sync through its API and the CSV export to lemlist.",
        "Because the users aren't technical, error messages have to be easy to understand and the data has to be reliable.",
        "Next: move the front end from plain PHP pages to React, so each tab is built from the same reusable pieces."
      ],
      "results": "Phase 1 is done: the code is cleaner and ready for the new structure. Phase 2 is being built from the salespeople's own requests. The goal: an app they actually use every day, with clean, organised data on every company they contact.",
      "learnt": "Listening to users comes before coding: some features that looked important, like the call transcript → report → teaser flow, were almost never used. Cleaning up the code first is what makes big changes possible later. And when the users aren't developers, a clear error message and data they can trust matter as much as a new feature.",
      "role": "Developer on the app: collecting the salespeople's feedback, reorganising the code and building the new tabs.",
      "team": "I work mainly with the sales team, who tell me what they need, and with Cyril, my apprenticeship supervisor, for the overall ideas.",
      "stack": [
        "PHP",
        "CSS",
        "No framework yet → moving to React",
        "HubSpot API",
        "lemlist (CSV export)"
      ]
    },
    "experiences": [
      {
        "name": "Order and sales app for an AMAP",
        "when": "DUT project · Java, WindowBuilder",
        "text": "I built, from start to finish, a desktop app to manage the orders and sales of an AMAP (a local association that sells farm produce directly to its members)."
      },
      {
        "name": "Business performance tracking app",
        "when": "DUT project · SQL, Oracle APEX, Power BI",
        "text": "I designed the database and an app to follow a company's performance, with Power BI dashboards to show the results."
      },
      {
        "name": "Infrastructure internship · Capgemini, Toulouse",
        "when": "April 2026 · 8 weeks",
        "text": "I monitored a fleet of Windows and Linux servers with Centreon (probes, dashboards, better settings), helped on a backup project for a government ministry (checking backup jobs, testing restores, writing documentation), and spent time with five infrastructure teams: maintenance, IT security and incident management."
      },
      {
        "name": "Network admin internship · Crying Byte, Bordeaux",
        "when": "August 2025 · 1 week",
        "text": "I set up a secure network (firewall, VPN, network segments), built computers and configured a PiKVM so a machine can be controlled remotely."
      },
      {
        "name": "IT internship · Lumiscaphe, Bordeaux",
        "when": "April 2022 · 1 week",
        "text": "My first look at IT jobs: installing and managing computers, and first steps with the command line."
      }
    ]
  },
  "career": {
    "apprenticeship": {
      "company": "AKAWAN",
      "role": "Software engineering apprentice",
      "period": "September 2026 – 2029",
      "about": "AKAWAN is an IT services company that works mostly with aerospace, defence and industrial clients, from big groups to small companies. It builds business apps, software architecture, data and AI solutions, and also makes its own AI software.",
      "missions": [
        "Back-end development, APIs and connectors, with code reviews, tests and CI/CD",
        "Building business applications",
        "Deploying and running apps (containers, monitoring)",
        "Industrial data pipelines",
        "AI models and putting them into production; AI tools like assistants, RAG and agents",
        "Dashboards, documentation and client workshops"
      ],
      "missionsNote": "These are the missions in my job description. Right now I work on AKAWAN's prospecting app, which is becoming a full CRM: the goal is to help salespeople work faster and give the company useful data on the companies it contacts.",
      "photo": "",
      "photoTodo": ""
    },
    "jobAd": {
      "title": "ML Data & Infrastructure Engineer (m/f) — permanent contract",
      "company": "Airbus SAS",
      "location": "Munich, Madrid, Toulouse, Paris or Hamburg (Toulouse is my choice)",
      "url": "https://www.engagement-jeunes.com/fr/detail-offre/40099161/cdi-airbus-ml-data-infrastructure-engineer-h-f.html",
      "date": "Posted 20 November 2026 · found 25 November 2026",
      "why": "It is my long-term goal turned into a job: building the data pipelines and the training setup that AI models need, in aerospace, the sector of AKAWAN's clients. It asks for several years of experience that I don't have yet. That's exactly what my three years of apprenticeship are for.",
      "match": [
        {
          "need": "Pipelines that ingest, clean, deduplicate and version data from varied sources (documents, reports, images, 3D)",
          "me": "Volley AI: a pipeline that goes from raw match video to detection, tracking, teams and statistics. At AKAWAN: collecting and organising industrial data, and the prospecting app that now keeps organised data on every company."
        },
        {
          "need": "Labelling and data quality processes",
          "me": "I built my own Roboflow dataset (~1,500 images, 12 classes) and learnt that better labelling helped more than changing the model."
        },
        {
          "need": "Strong Python and software engineering practices (tests, version control, CI/CD)",
          "me": "Python for Volley AI; back-end components, APIs, code reviews, tests and CI/CD at AKAWAN."
        },
        {
          "need": "GPU clusters, containers, infrastructure and compute costs",
          "me": "Networks & telecoms at N7, an infrastructure internship at Capgemini (Centreon monitoring, backups) and a secure network set-up at Crying Byte. What's missing: Volley AI still trains on CPU, so GPU training is one of my next steps."
        },
        {
          "need": "Fluent English (German is a plus)",
          "me": "TOEIC 920, and this whole portfolio is written in English."
        },
        {
          "need": "Master's degree and several years of experience",
          "me": "ENSEEIHT engineering degree in 2029, with three years of apprenticeship at AKAWAN by then. That's the plan on my Welcome sheet."
        }
      ]
    },
    "documents": [
      {
        "label": "CV — English",
        "file": "assets/docs/cv-en.pdf"
      },
      {
        "label": "CV — Français",
        "file": "assets/docs/cv-fr.pdf"
      },
      {
        "label": "Cover letter — English",
        "file": "assets/docs/cover-letter-en.pdf"
      },
      {
        "label": "Lettre de motivation — Français",
        "file": "assets/docs/lettre-fr.pdf"
      },
      {
        "label": "The job ad (PDF copy)",
        "file": "assets/docs/job-ad.pdf"
      }
    ],
    "linkedin": {
      "url": "https://www.linkedin.com/in/jean-alet/",
      "check": "Current position: Software engineering apprentice at AKAWAN · headline = same UVP as on this site"
    },
    "interviews": [
      {
        "who": "Luc Gracianette — Data Domain Architect",
        "company": "La Banque Postale (IT department), Bordeaux",
        "date": "Written exchange, 25 November 2026",
        "why": "He went from software development and infrastructure to data architecture after a DUT, a path close to mine (DUT, then engineering school). He sees data engineers from above: he sets the rules they work within.",
        "learnt": "The first skills he named weren't technical: adaptability, listening and knowing the data world. He also showed me why my networks and telecoms courses matter: knowing the infrastructure helps him choose where to store data (fast or high-capacity storage, cloud or in-house servers) and use as few resources as possible. And about AI: in a regulated sector like banking, the hard part isn't the model, it's deciding what data it can access. I now see infrastructure and security as part of the data engineer's job, not someone else's.",
        "answers": [
          [
            "Day to day",
            "He's in charge of all of La Banque Postale's data architecture: meetings, approving projects, planning roadmaps. He sets the rules and resources needed to build and run business processes."
          ],
          [
            "Skills to build first",
            "Adaptability, listening, and knowing the data world."
          ],
          [
            "Software and infrastructure background",
            "Knowing infrastructure helps him make the right hosting choices (fast or high-capacity storage, outsourced batch jobs, cloud or in-house servers). Knowing software helps him make processing faster while using as few resources as possible."
          ],
          [
            "AI and data architecture",
            "Banks adopt AI more slowly than other sectors. But AI will make users want to do more without IT, which creates security risks. So you need to be very strict about what AI is used for and what data it can see."
          ],
          [
            "Studying abroad in Sheffield",
            "English, a new culture and new ways of working, which made him more adaptable."
          ]
        ],
        "profile": "https://app.myjobglasses.com/professionals/5bd2ab50b52f8733b5d2eeac"
      },
      {
        "who": "Ibrahim Serouis — AI R&D Engineer",
        "company": "Talan, Toulouse (PhD in multimodal AI)",
        "date": "Written exchange on LinkedIn, 1 December 2026",
        "profile": "https://www.linkedin.com/in/ibrahim-serouis/",
        "profileLabel": "LinkedIn profile ↗",
        "why": "He was one of my teachers at the IUT and is now an AI research engineer. He works on the model side of AI, the side next to the job I want, and he has seen students become engineers, so he could tell me what to focus on.",
        "learnt": "His answers showed me the difference between his job and mine. For him, data cleaning and preparation happen at the start of a project, and most of the work after that is about models. A data engineer does the opposite: the data part is the job. This confirms my choice, but it also shows that I need to understand what the people who build models need from the data. About AI, he thinks it makes us more productive if we use it well, but the pressure to go faster creates technical debt that only shows up when something breaks. His tools also showed me what I should learn next: I already use Python and PyTorch for Volley AI, but not yet a cloud platform like Azure, or tools to run models in production like vLLM. His best advice was about learning: be patient, understand the whole problem before giving the first solution that comes to mind, and learn how I learn best. I want to keep that in mind during my three years as an apprentice.",
        "answers": [
          [
            "Day to day",
            "It changes a lot: some days he reads research papers to find gaps or keep up to date, some days he runs experiments, analyses the results and writes code for robustness tests, and some days (at the start and end of the year) are mostly paperwork."
          ],
          [
            "Data versus models",
            "Data cleaning and preparation are done at the very start of a project. After that, most of his research and tasks are about models."
          ],
          [
            "Tools",
            "For experiments: Python, PyTorch with CUDA, JAX, Jupyter, Hugging Face, vLLM and llama.cpp. Mostly NVIDIA GPUs, on local machines. In the cloud: Azure, Microsoft Foundry, Copilot Studio, Google AI Studio and Open WebUI."
          ],
          [
            "How AI is changing his job",
            "He disagrees with the people who think AI will doom humanity. Used well, it makes engineers more effective. But people misunderstand what it can really do today, and the push to be more productive creates technical debt that comes back when problems happen."
          ],
          [
            "What to focus on as an apprentice",
            "Understanding and learning: be patient, look at the whole problem before giving the first solution, learn how to learn, and find out what helps me remember, what keeps me going when I'm stuck, and which habits I can change."
          ]
        ]
      }
    ],
    "interviewGuide": [
      "What does a typical week look like in your role?",
      "Which skills from this job ad really matter day to day — and which ones are nice to have?",
      "How did you get from your studies to this position?",
      "What would you do in my place during the next 12 months?",
      "Who else should I talk to?"
    ],
    "interviewNote": "I first asked several professionals for a video call, but I got no answer, or only negative ones. So I switched to written interviews: a short message with five questions adapted to each person. My teacher allowed LinkedIn as well as My Job Glasses."
  },
  "mobility": [
    {
      "destination": "Japan",
      "code": "JPN",
      "type": "University exchange semester (S9) at a partner university",
      "period": "S9 — autumn 2028",
      "where": "Kyoto University of Advanced Science (KUAS), Kyoto. It has been a Toulouse INP partner since 2020 and has an engineering programme taught in English.",
      "why": "Japan is one of the world leaders in robotics and computer vision, the field of Volley AI. I also grew up with Japanese culture through manga and anime, and it's a chance to study in a very different language and way of working. It's the only long flight I'm willing to take: for a whole university semester, not a short trip.",
      "employer": "AKAWAN builds AI products for aerospace and industrial clients: I would bring back computer-vision and data skills the team can use. The semester has to fit my apprenticeship schedule, so I'll plan it with my apprenticeship supervisor."
    },
    {
      "destination": "Norway",
      "code": "NOR",
      "type": "Exchange semester or a semester-long project at a partner university of N7",
      "period": "Another option for S9 (autumn 2028), to decide with N7 and AKAWAN",
      "where": "NTNU in Trondheim, Norway's main science and technology university (I still need to check it's on N7's partner list)",
      "why": "Almost all of Norway's electricity is renewable, so it's a logical place for data centres, which use a lot of energy. It's also a country that takes the environment seriously, like I try to. I don't want to travel much, to keep my environmental impact low: you can get to Norway from France by train, without flying, and that really matters to me.",
      "employer": "Every company that uses AI, AKAWAN's clients included, will have to think about the energy cost of its data. I would come back knowing how to build data pipelines with that cost in mind."
    },
    {
      "destination": "Canada",
      "code": "CAN",
      "type": "Exchange or internship in Québec, in French or English",
      "period": "After graduation (2029): a long first job or internship, rather than a semester",
      "where": "Montréal or Québec City — Montréal is one of the world's main AI research hubs",
      "why": "Lots of AI research and data companies, in a French-speaking place, so I could work in both my languages from day one. I don't want to travel much, to limit my environmental impact. Canada means a long flight, so it would only make sense for one long stay, never a short trip.",
      "employer": "AKAWAN builds AI products, and many of the methods we use come from Montréal. I would bring back contacts and ways of working from one of the most active AI communities."
    }
  ],
  "passions": [
    {
      "title": "Volleyball",
      "text": "I play several times a week at USRVB, the volleyball club in Ramonville: training on Tuesday and Thursday evenings, and matches some weekends. It's also where Volley AI came from.",
      "says": "A team sport taught me that a point depends on everyone doing their part — and it gave me my first real data problem.",
      "icon": "volleyball"
    },
    {
      "title": "Music",
      "text": "Mostly alternative rock. My favourite band is Le Tigre.",
      "says": "Le Tigre mixes punk energy with a message. I like things that are direct and have something to say, in music and in my work.",
      "icon": "music"
    },
    {
      "title": "Manga, anime, films and series",
      "text": "Jujutsu Kaisen, Chainsaw Man, Naruto and One Piece on the manga side; Arcane, Cyberpunk: Edgerunners and the Spider-Verse films on screen — plus Sherlock and Joker.",
      "says": "Arcane and Spider-Verse showed that animation can still surprise by breaking its own visual rules. That's partly why I wanted a portfolio that doesn't look like everyone else's.",
      "icon": "manga"
    },
    {
      "title": "Magic: The Gathering",
      "text": "I played a lot when I was younger and got back into it in September 2026 — paper only, in the Standard format.",
      "says": "I'd rather build my own deck than copy the best one: test, lose, change, try again. It's the same loop as training a model.",
      "icon": "cards"
    },
    {
      "title": "Consuming less",
      "text": "I try to buy less, and I think about the impact on the planet before I act: when I buy, travel or build something. When I do need something, I go to thrift stores first: most of my clothes are second-hand.",
      "says": "Everything I buy has a cost that the price doesn't show. I like to take a minute to think about it, and I try to ask the same question about the tech I build, AI included.",
      "icon": "secondhand"
    }
  ],
  "civic": {
    "intro": "Two kinds of engagement: helping homeless people, and organising volleyball tournaments for my sport's associations.",
    "hoursDone": "20",
    "hoursRequired": "",
    "activities": [
      {
        "what": "Help for homeless people",
        "when": "2024",
        "hours": "5",
        "role": "Collecting donations and preparing meals distributed to people in need."
      },
      {
        "what": "Volleyball association tournaments (×2)",
        "when": "6 September 2026 and 11 November 2026",
        "hours": "15",
        "role": "Setting up the courts, handling registrations and the snack bar, and helping run the games on the day."
      }
    ],
    "learnt": "Being one of the organisers, not just a player or someone passing by, showed me how much hidden work an event or a food distribution needs. Now I offer to help before anyone asks.",
    "photo": "assets/photos/civic-tournament.jpg",
    "photoTodo": "",
    "photoCaption": "One of the tournaments I helped organise: courts set up on the grass, seen from above."
  },
  "mobilityNote": "About mobility: I don't plan to travel a lot, for ecological reasons. Every trip abroad has to be worth its carbon cost. That's why I'd rather go once for a long time than often for short trips, and why Norway, which I can reach by train, appeals to me.",
  "apprentice": {
    "label": "Apprentice engineer · 2026–2029",
    "summary": "Three years where I study and work at the same time: engineering school at N7, real projects at AKAWAN.",
    "school": {
      "name": "ENSEEIHT",
      "full": "Toulouse INP · N7",
      "role": "Engineering student",
      "detail": "Computer science, networks & telecoms",
      "logo": "assets/logos/n7.png",
      "short": "N7"
    },
    "company": {
      "name": "AKAWAN",
      "full": "IT services · aerospace, defence, industry",
      "role": "Apprentice software engineer",
      "detail": "Since September 2026 · data, apps and AI",
      "logo": "assets/logos/akawan.png",
      "short": "AKAWAN"
    }
  }
};
