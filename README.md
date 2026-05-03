<p align="center">
  <h1 align="center">🧠 GraphRAG Atlas</h1>
  <p align="center">
    <strong>AI-Powered Codebase Dependency Mapper, Visualizer & Code Modification Agent</strong>
  </p>
  <p align="center">
    <em>By NeuraWebCrafters</em>
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-0.116-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-8.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Neo4j-Aura-008CC1?style=for-the-badge&logo=neo4j&logoColor=white" alt="Neo4j" />
  <img src="https://img.shields.io/badge/Groq-LLaMA_3.3-F55036?style=for-the-badge&logo=meta&logoColor=white" alt="Groq" />
  <img src="https://img.shields.io/badge/Three.js-3D_Graph-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/TailwindCSS-4.2-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind" />
</p>

---

GraphRAG Atlas is a full-stack application that lets you upload any polyglot codebase (Python, JavaScript, TypeScript, SQL), automatically extracts a unified dependency graph spanning frontend and backend layers, visualizes it in interactive **3D and 2D views**, and provides an **AI-powered chat interface** to query the architecture or request intelligent code modifications via the **Deep Agent**.

---

## 📑 Table of Contents

- [✨ Features](#-features)
- [🏗️ Architecture Overview](#️-architecture-overview)
- [🛠️ Tech Stack](#️-tech-stack)
- [📁 Directory Structure](#-directory-structure)
- [⚙️ How It Works](#️-how-it-works)
- [🔌 API Reference](#-api-reference)
- [🚀 Getting Started](#-getting-started)
- [🔐 Environment Variables](#-environment-variables)
- [🗺️ Frontend Routes](#️-frontend-routes)
- [🧩 Graph Schema](#-graph-schema)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## ✨ Features

| Feature | Description |
|:--------|:------------|
| 📦 **Zip / GitHub Upload** | Upload a `.zip` archive or provide a GitHub URL to ingest a codebase |
| 🔍 **Polyglot Static Analysis** | Regex-based extractors for Python, SQL, JavaScript, JSX, TypeScript, TSX |
| 🕸️ **Unified Dependency Graph** | Cross-links frontend components to backend API routes, ORM models, and database tables |
| 🌐 **3D Interactive Graph** | Force-directed 3D visualization built with Three.js and React Three Fiber |
| 📊 **2D Tiered Flowchart** | Horizontal architecture flowchart using React Flow (xyflow) |
| 💬 **GraphRAG Chat** | Ask natural language questions about the codebase with graph-augmented retrieval |
| 🤖 **Deep Agent** | AI agent that classifies queries, plans code modifications, executes changes, and updates the graph |
| 🎨 **Visual Diff Highlighting** | Modified nodes shown in 🔴 RED, affected/dependent nodes shown in 🟢 GREEN |
| 📝 **Code Viewer** | Click any node in the graph or flowchart to view its source code |
| 💥 **Blast Radius Analysis** | Trace N-hop impact of any entity change across the dependency graph |
| 🚀 **GitHub Push** | Push modified codebase to a GitHub branch directly from the UI |
| 📥 **Codebase Download** | Download the entire updated codebase as a ZIP file |

---

## 🏗️ Architecture Overview

```
                                    +------------------+
                                    |   User Browser   |
                                    +--------+---------+
                                             |
                                    React 19 + Vite 8
                                    (localhost:5173)
                                             |
                         +-------------------+-------------------+
                         |                   |                   |
                   +-----+------+    +-------+-------+    +------+------+
                   |  3D Graph  |    | 2D Flowchart  |    |  Chat UI    |
                   | (Three.js) |    | (React Flow)  |    | + Deep Agent|
                   +-----+------+    +-------+-------+    +------+------+
                         |                   |                   |
                         +-------------------+-------------------+
                                             |
                                      REST API calls
                                             |
                                    +--------+---------+
                                    |  FastAPI Backend  |
                                    |  (localhost:8010) |
                                    +--------+---------+
                                             |
                    +------------------------+------------------------+
                    |              |                |                  |
            +-------+------+ +----+-----+ +--------+-------+ +-------+-------+
            |  Extractors  | | GraphRAG | |  Deep Agent    | | Neo4j Service |
            | (BE + FE)    | | Service  | |  (Classifier   | | (Graph DB +   |
            |              | | (Groq)   | |   + Planner    | |  In-Memory    |
            +--------------+ +----------+ |   + Executor)  | |  Fallback)    |
                                          +----------------+ +---------------+
                                                                     |
                                                            +--------+--------+
                                                            |  Neo4j Aura DB  |
                                                            +-----------------+
```

---

## 🛠️ Tech Stack

### Backend

| Technology | Version | Purpose |
|:-----------|:--------|:--------|
| Python | 3.10+ | Runtime |
| FastAPI | 0.116.1 | REST API framework |
| Uvicorn | 0.35.0 | ASGI server |
| Pydantic | 2.11.7 | Data validation and schemas |
| Neo4j Driver | 5.28.2 | Graph database connectivity |
| OpenAI SDK | 1.109.1 | LLM API client (used with Groq) |
| LangChain | 0.3.27 | AI framework |
| python-dotenv | 1.1.1 | Environment variable management |
| python-multipart | 0.0.20 | File upload handling |
| Groq API | — | LLM inference (LLaMA 3.3 70B) |

### Frontend

| Technology | Version | Purpose |
|:-----------|:--------|:--------|
| React | 19.2.4 | UI framework |
| Vite | 8.0.0 | Build tool and dev server |
| Tailwind CSS | 4.2.1 | Utility-first CSS framework |
| Three.js | 0.183.2 | 3D rendering engine |
| React Three Fiber | 9.5.0 | React renderer for Three.js |
| @react-three/drei | 10.7.7 | Three.js helpers and abstractions |
| @xyflow/react | 12.10.1 | 2D flowchart / node graph library |
| Framer Motion | 12.36.0 | Animation library |
| Radix UI | Various | Accessible UI primitives |
| Lucide React | 0.577.0 | Icon library |
| React Router DOM | 7.13.1 | Client-side routing |

### Infrastructure

| Technology | Purpose |
|:-----------|:--------|
| Neo4j Aura | Cloud-hosted graph database |
| Groq Cloud | LLM inference API (LLaMA 3.3 70B Versatile) |

---

## 📁 Directory Structure

```
GraphRAG_Atlas/
│
├── backend/                          # FastAPI backend
│   ├── main.py                       # App entry point, CORS, service init
│   ├── config.py                     # Settings from .env
│   ├── requirements.txt              # Python dependencies
│   ├── .env                          # Environment variables (not committed)
│   │
│   ├── agents/                       # Static analysis & graph construction
│   │   ├── schemas.py                # Pydantic models (Node, Edge, Graph, etc.)
│   │   ├── backend_extractor.py      # Python/SQL entity extractor
│   │   ├── frontend_extractor.py     # JS/JSX/TS/TSX entity extractor
│   │   └── graph_builder.py          # Merges graphs, cross-layer linking
│   │
│   ├── routers/                      # API route handlers
│   │   ├── upload.py                 # POST /api/upload, /api/upload/github
│   │   ├── graph.py                  # GET /api/graph
│   │   ├── chat.py                   # POST /api/chat
│   │   ├── blast_radius.py           # POST /api/blast-radius
│   │   └── files.py                  # File listing, content, download, push
│   │
│   ├── services/                     # Business logic
│   │   ├── file_processor.py         # Reads zip files & clones GitHub repos
│   │   ├── neo4j_service.py          # Neo4j CRUD + in-memory fallback
│   │   ├── langchain_rag.py          # GraphRAG chat service (Groq LLM)
│   │   ├── codebase_store.py         # In-memory file store
│   │   └── deep_agent.py             # Deep Agent: classifier → planner → executor
│   │
│   └── tests/                        # Test files
│       ├── test_api.py
│       └── test_extractors.py
│
├── frontend/                         # React 19 SPA
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   │
│   └── src/
│       ├── main.jsx                  # React root with TooltipProvider
│       ├── App.jsx                   # Router + UpdateProvider + Routes
│       ├── index.css                 # Global dark theme styles
│       │
│       ├── lib/                      # Shared utilities
│       │   ├── api.js                # API client functions
│       │   ├── utils.js              # cn() utility
│       │   └── UpdateContext.jsx     # React context for highlights
│       │
│       ├── pages/                    # Route pages
│       │   ├── Landing.jsx           # Hero landing page
│       │   ├── Dashboard.jsx         # Overview with graph preview
│       │   ├── Upload.jsx            # Upload zip or GitHub URL
│       │   ├── Graph.jsx             # Full-screen 3D graph
│       │   ├── Flowchart.jsx         # Full-screen 2D flowchart
│       │   ├── Chat.jsx              # Chat interface
│       │   └── BlastRadius.jsx       # Blast radius analysis
│       │
│       └── components/
│           ├── UploadDropzone.jsx    # Drag-and-drop + GitHub URL input
│           ├── BlastRadiusPanel.jsx  # Entity search + hop config
│           ├── chat/                 # Chat UI, CodeViewer, DeepAgent, GitHubPush
│           ├── graph/               # Graph3D, GraphFocus
│           ├── flowchart/           # FlowchartView, FlowchartNode, FlowchartEdge
│           ├── layout/              # AppShell, Sidebar, Topbar
│           └── ui/                  # Radix-based UI primitives
│
└── README.md
```

---

## ⚙️ How It Works

### 1. Codebase Upload & Ingestion

- **Zip Upload** (`POST /api/upload`) — Upload a `.zip` file. The backend extracts all supported files (`.py`, `.sql`, `.js`, `.jsx`, `.ts`, `.tsx`, `.json`, `.md`) into an in-memory file map.
- **GitHub Import** (`POST /api/upload/github`) — Provide a repo URL. The backend performs a shallow clone (`git clone --depth 1`) and reads supported files.

### 2. Static Analysis & Entity Extraction

Two regex-based extractors run over the file map:

**Backend Extractor** (Python/SQL):
| Entity | What It Captures |
|:-------|:-----------------|
| Module | File path, language, line count |
| Function | Name, parameters, async flag, decorators, return type, docstring |
| APIRoute | HTTP method, path, handler function, response type |
| Schema | Pydantic/dataclass models with fields |
| ORMModel | SQLAlchemy models with table name, columns, relationships |
| DBTable | SQL CREATE TABLE with columns and data types |

**Frontend Extractor** (JS/TS/JSX/TSX):
| Entity | What It Captures |
|:-------|:-----------------|
| Module | File path, exports list |
| Component | Function/arrow components with props, state, hooks |
| Hook | Custom hooks with parameters |
| Context | React.createContext providers |
| Function | Exported helper functions |
| APICall | fetch()/axios calls with HTTP method and URL |

### 3. Graph Construction & Cross-Layer Linking

The `graph_builder.py` merges results: deduplicates nodes/edges, **cross-links** frontend `CALLS_API` edges to backend `HANDLES_ROUTE` edges by normalizing API paths, prunes orphan nodes, and removes dangling edges.

### 4. Graph Storage

- **Neo4j Aura** — Primary graph database for persistence.
- **In-Memory Fallback** — If Neo4j credentials are missing or connection fails, the service transparently falls back to an in-memory dictionary.

### 5. Visualization

**3D Interactive Graph** — Custom force-directed physics engine (repulsion, spring attraction, center pull, velocity damping). Nodes are color-coded spheres sized by connection degree.

| Node Type | Color |
|:----------|:------|
| Component | `#38bdf8` Cyan |
| APIRoute | `#34d399` Green |
| Function | `#fb923c` Orange |
| Module | `#c084fc` Purple |
| DBTable | `#facc15` Yellow |
| ORMModel | `#fb7185` Pink |
| Modified (Deep Agent) | `#ef4444` Red |
| Affected (Deep Agent) | `#22c55e` Green |

**2D Tiered Flowchart** — Organizes entities into 6 horizontal tiers:
```
Frontend Components → API Layer → Backend Functions → Modules → ORM → Database
```

### 6. GraphRAG Chat

Natural language questions are answered using the dependency graph as context, sent to **Groq API** (LLaMA 3.3 70B). Responses include highlighted node keys and evidence cards.

### 7. Deep Agent (AI Code Modification)

A multi-stage pipeline:

```
User Query → Query Classifier → Planner Sub-Agent → Code Executor → Orchestrator
                                    (JSON plan)       (per file)     (re-extract,
                                                                      compute RED/GREEN
                                                                      highlights)
```

### 8. Blast Radius Analysis

Given an entity name and number of hops, expands bidirectionally along all edges to find impacted nodes and relationships.

### 9. Code Viewer & GitHub Push

- **Code Viewer** — Click any graph node to view source with line numbers, copy, and diff toggle.
- **GitHub Push** — Push Deep Agent modifications directly to a GitHub branch. Token passed via HTTP header, never stored.
- **Download** — Download the updated codebase as a `.zip` file.

---

## 🔌 API Reference

| Method | Endpoint | Description |
|:-------|:---------|:------------|
| `GET` | `/health` | Health check (neo4j, groq, codebase status) |
| `POST` | `/api/upload` | Upload zip file |
| `POST` | `/api/upload/github` | Import from GitHub URL |
| `GET` | `/api/graph` | Fetch full dependency graph |
| `POST` | `/api/chat` | Chat / Deep Agent query |
| `POST` | `/api/blast-radius` | Blast radius analysis |
| `GET` | `/api/files/list` | List all codebase files |
| `GET` | `/api/files/content/{path}` | Get file content |
| `GET` | `/api/files/modified` | Get modified files list |
| `GET` | `/api/files/download` | Download codebase as ZIP |
| `POST` | `/api/files/push-github` | Push changes to GitHub |

---

## 🚀 Getting Started

### Prerequisites

| Requirement | Minimum Version |
|:------------|:----------------|
| Python | 3.10+ |
| Node.js | 18+ |
| Git | Latest |

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/your-username/GraphRAG_Atlas.git
cd GraphRAG_Atlas
```

### 2️⃣ Backend Setup

```bash
# Navigate to backend
cd backend

# Create and activate virtual environment
python3 -m venv ../venv
source ../venv/bin/activate        # macOS / Linux
# ..\venv\Scripts\activate         # Windows

# Install dependencies
pip install -r requirements.txt

# Create .env file from example and add your credentials
cp .env.example .env
# Edit .env with your Neo4j and Groq API credentials (see Environment Variables)

# Start the server
uvicorn main:app --host 127.0.0.1 --port 8010 --reload
```

> ✅ Backend will be live at **http://127.0.0.1:8010**
> Verify with: `curl http://127.0.0.1:8010/health`

### 3️⃣ Frontend Setup

Open a **new terminal**:

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create .env (optional — defaults to localhost:8010)
echo "VITE_API_BASE_URL=http://127.0.0.1:8010" > .env

# Start dev server
npm run dev
```

> ✅ Frontend will be live at **http://localhost:5173**

### 4️⃣ Use the Application

1. Open **http://localhost:5173** in your browser
2. Navigate to **Upload** → drag-and-drop a `.zip` or paste a GitHub URL
3. Explore:
   - 🌐 **3D Graph** — Interactive force-directed visualization
   - 📊 **2D Flowchart** — Tiered architecture view
   - 💬 **Chat** — Ask about the codebase or request code changes
   - 💥 **Blast Radius** — Analyze change impact

---

## 🔐 Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|:---------|:---------|:--------|:------------|
| `NEO4J_URI` | No | — | Neo4j Aura connection URI. Falls back to in-memory if not set |
| `NEO4J_USERNAME` | No | `neo4j` | Neo4j username |
| `NEO4J_PASSWORD` | No | — | Neo4j password |
| `GROQ_API_KEY` | No | — | Groq API key for LLM chat. Falls back to rule-based answers |
| `GROQ_MODEL` | No | `llama-3.3-70b-versatile` | Groq model name |
| `CORS_ORIGINS` | No | `localhost:5173-5179` | Comma-separated allowed origins |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
|:---------|:---------|:--------|:------------|
| `VITE_API_BASE_URL` | No | `http://127.0.0.1:8010` | Backend API URL |

> **💡 Note:** All environment variables are optional. The app works without Neo4j (in-memory fallback) and without Groq (rule-based chat fallback).

---

## 🗺️ Frontend Routes

| Path | Page | Description |
|:-----|:-----|:------------|
| `/` | Landing | Hero page with feature showcase |
| `/dashboard` | Dashboard | Overview with graph preview + quick actions |
| `/upload` | Upload | Drag-and-drop zip upload or GitHub URL import |
| `/graph` | 3D Graph | Full-screen interactive force-directed graph |
| `/flowchart` | 2D Flowchart | Full-screen tiered architecture flowchart |
| `/chat` | Chat | GraphRAG chat with Deep Agent code modification |
| `/blast-radius` | Blast Radius | Entity impact analysis tool |

---

## 🧩 Graph Schema

### Node Types

| Type | Description |
|:-----|:------------|
| `Module` | A source file (Python, JS, TS, SQL) |
| `Component` | A React component (function or arrow) |
| `Function` | A Python function, custom hook, or exported helper |
| `APIRoute` | An HTTP endpoint (GET, POST, PUT, DELETE) |
| `ORMModel` | A SQLAlchemy / Django ORM model |
| `DBTable` | A database table |
| `DBColumn` | A column in a database table |
| `Schema` | A Pydantic model or dataclass |

### Edge Types

| Type | Description |
|:-----|:------------|
| `DEFINES` | Module defines a Function/Model |
| `EXPORTS` | Module exports a Component/Hook |
| `IMPORTS` | Module imports from another module |
| `RENDERS` | Component renders a child Component |
| `CALLS` | Function calls another Function |
| `CALLS_API` | Frontend calls a backend API route |
| `HANDLES_ROUTE` | API route handled by a Function |
| `SAME_ROUTE` | Links FE and BE representations of the same route |
| `RETURNS_DATA` | Backend route returns data to frontend caller |
| `DEPENDS_ON` | FastAPI Depends() injection |
| `USES_SCHEMA` | Function uses a Pydantic schema |
| `QUERIES_MODEL` | Function references an ORM model |
| `MAPS_TO_TABLE` | ORM model maps to a DB table |
| `HAS_COLUMN` | Table has a column |
| `HAS_RELATIONSHIP` | ORM model has a relationship |
| `USES_HOOK` | Component uses a custom hook |
| `USES_CONTEXT` | Component uses a React context |

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is developed by **NeuraWebCrafters**. All rights reserved.

---

<p align="center">
  <sub>Built with ❤️ by <strong>NeuraWebCrafters</strong> — Crafted with passion.</sub>
</p>
