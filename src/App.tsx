import { useState } from "react";
import {
  Activity, AlertCircle, Bot, ChevronDown, ChevronRight,
  CircleHelp, Cloud, Code2, FileCode2, Folder,
  GitBranch, Github, LayoutDashboard, Plus,
  Search, Settings2, ShieldCheck, Smartphone, Sparkles,
  Terminal, Workflow, X
} from "lucide-react";

type Section = "Welcome" | "Editor" | "Project Settings" | "AI Assistant" | "Builds";

const initialFiles = [
  { name: "KcodeDemo", kind: "folder" },
  { name: "ContentView.swift", kind: "swift" },
  { name: "KcodeDemoApp.swift", kind: "swift" },
  { name: "Assets.xcassets", kind: "folder" },
  { name: "Info.plist", kind: "plist" }
];

const xcodeWelcomeIcon = "data:image/jpeg;base64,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";

function App() {
  const [section, setSection] = useState<Section>("Welcome");
  const [activeFile, setActiveFile] = useState("ContentView.swift");
  const [showConsole, setShowConsole] = useState(true);
  const [projectName, setProjectName] = useState("KcodeDemo");
  const [bundleId, setBundleId] = useState("com.example.kcodedemo");
  const [version, setVersion] = useState("1.0.0");
  const [buildNumber, setBuildNumber] = useState("1");
  const [deployment, setDeployment] = useState("17.0");
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");

  const navItems: { label: Section; icon: typeof LayoutDashboard }[] = [
    { label: "Welcome", icon: LayoutDashboard },
    { label: "Editor", icon: Code2 },
    { label: "Project Settings", icon: Settings2 },
    { label: "AI Assistant", icon: Bot },
    { label: "Builds", icon: Activity }
  ];

  return (
    <div className={`app-shell ${section === "Welcome" ? "welcome-shell" : ""}`}>
      <header className="titlebar">
        <div className="brand"><div className="brand-mark">K</div><span>Kcode Studio</span><span className="version-tag">0.1.0</span></div>
        <div className="titlebar-center"><span className="muted">Workspace</span><ChevronDown size={13}/><span className="slash">/</span><span>{projectName}</span></div>
        <div className="titlebar-actions"><button className="icon-button" title="Help"><CircleHelp size={16}/></button><button className="icon-button" title="Settings"><Settings2 size={16}/></button><div className="avatar">MC</div></div>
      </header>

      <div className={`workspace ${section === "Welcome" ? "welcome-workspace" : ""}`}>
        {section !== "Welcome" && <aside className="sidebar">
          <div className="sidebar-label">WORKSPACE</div>
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${section === label ? "selected" : ""}`} onClick={() => setSection(label)}>
              <Icon size={16}/><span>{label}</span>{label === "AI Assistant" && <span className="nav-dot"/>}
            </button>
          ))}
          <div className="sidebar-divider"/>
          <div className="sidebar-label">PROJECT</div>
          <div className="project-root"><Folder size={15}/><span>{projectName}</span><ChevronDown size={13}/></div>
          {initialFiles.map(file => (
            <button key={file.name} className={`file-item ${activeFile === file.name ? "active-file" : ""}`} onClick={() => { setActiveFile(file.name); setSection("Editor"); }}>
              {file.kind === "folder" ? <Folder size={14}/> : <FileCode2 size={14}/>}<span>{file.name}</span>
            </button>
          ))}
          <div className="sidebar-bottom"><div className="connection"><span className="status-dot"/>GitHub not connected</div><span className="muted tiny">Connect a repository to begin</span></div>
        </aside>}

        <main className={`main-panel ${section === "Welcome" ? "welcome-main" : ""}`}>
          {section !== "Welcome" && <div className="tabbar">
            <div className="tab active-tab"><Code2 size={14}/><span>{section}</span><X size={12} className="tab-close"/></div>
            <div className="tab-spacer"/>
            <button className="toolbar-button"><Search size={15}/></button>
            <button className="toolbar-button"><GitBranch size={15}/><span>main</span></button>
          </div>}

          {section === "Welcome" && <section className="welcome-page">
            <div className="welcome-left">
              <div className="welcome-brand">
                <img className="welcome-xcode-icon" src={xcodeWelcomeIcon} alt="Xcode application icon" />
                <h1>Kcode Studio</h1>
                <p>Version 0.1.0</p>
              </div>
              <div className="welcome-actions">
                <button className="welcome-action" onClick={() => setWelcomeMessage("Create New Project is not implemented yet.")}>
                  <Plus size={15}/><span>Create New Project...</span>
                </button>
                <button className="welcome-action" onClick={() => setWelcomeMessage("Clone Git Repository is not implemented yet.")}>
                  <Github size={15}/><span>Clone Git Repository...</span>
                </button>
                <button className="welcome-action" onClick={() => setWelcomeMessage("Open Existing Project is not implemented yet.")}>
                  <Folder size={15}/><span>Open Existing Project...</span>
                </button>
              </div>
            </div>
            <div className="welcome-right">
              <div className="recent-heading"><strong>Recent Projects</strong><button onClick={() => setWelcomeMessage("There are no recent projects to clear.")}>Clear Recent</button></div>
              <div className="recent-empty"><Folder size={23}/><strong>No Recent Projects</strong></div>
            </div>
            {welcomeMessage && <div className="welcome-message" role="status"><span>{welcomeMessage}</span><button onClick={() => setWelcomeMessage("")} aria-label="Dismiss"><X size={13}/></button></div>}
          </section>}

          {section === "Editor" && <section className="editor-view">
            <div className="editor-toolbar"><div><FileCode2 size={15}/><strong>{activeFile}</strong><span className="muted">· Swift</span></div><div className="editor-tools"><button className="toolbar-button"><Search size={14}/></button><button className="toolbar-button"><Sparkles size={14}/></button></div></div>
            <div className="code-area"><div className="line-numbers">{Array.from({length: 19}, (_, i) => <span key={i}>{i + 1}</span>)}</div><pre><code><span className="tok-purple">import</span> <span className="tok-blue">SwiftUI</span>{"\n\n"}<span className="tok-purple">struct</span> <span className="tok-yellow">ContentView</span>: <span className="tok-blue">View</span> {"{"}{"\n"}{"    "}<span className="tok-purple">var</span> body: <span className="tok-purple">some</span> <span className="tok-blue">View</span> {"{"}{"\n"}{"        "}<span className="tok-blue">VStack</span> {"{"}{"\n"}{"            "}<span className="tok-blue">Image</span>(systemName: <span className="tok-green">"swift"</span>){"\n"}{"                "}.font(.largeTitle){"\n"}{"                "}.foregroundStyle(.tint){"\n\n"}{"            "}<span className="tok-blue">Text</span>(<span className="tok-green">"Hello, Kcode Studio!"</span>){"\n"}{"                "}.font(.title){"\n\n"}{"            "}<span className="tok-blue">Text</span>(<span className="tok-green">"Your next app starts here."</span>){"\n"}{"                "}.foregroundStyle(.secondary){"\n"}{"        "}.padding(){"\n"}{"    "}{"}"}{"\n"}{"}"}{"\n"}</code></pre></div>
            <div className="editor-status"><span>Swift</span><span>Line 1, Column 1</span><span>UTF-8</span><span>Spaces: 4</span></div>
          </section>}

          {section === "Project Settings" && <section className="settings-view">
            <div className="page-heading"><div className="eyebrow">TARGET CONFIGURATION</div><h2>Project Settings</h2><p>Manage your app identity and build configuration.</p></div>
            <div className="settings-card"><h3><Smartphone size={17}/> General</h3><div className="field-grid">
              <label>Product Name<input value={projectName} onChange={e => setProjectName(e.target.value)}/></label>
              <label>Bundle Identifier<input value={bundleId} onChange={e => setBundleId(e.target.value)}/></label>
              <label>Version<input value={version} onChange={e => setVersion(e.target.value)}/></label>
              <label>Build Number<input value={buildNumber} onChange={e => setBuildNumber(e.target.value)}/></label>
              <label>iOS Deployment Target<input value={deployment} onChange={e => setDeployment(e.target.value)}/></label>
              <label>Platform<select defaultValue="iOS"><option>iOS</option><option>iPadOS</option><option>macOS</option></select></label>
            </div></div>
            <div className="settings-card"><h3><ShieldCheck size={17}/> Signing & Export</h3><div className="field-grid"><label>Signing mode<select defaultValue="unsigned"><option value="unsigned">Unsigned build</option><option value="development">Development signing</option><option value="distribution">Distribution signing</option></select></label><label>Export format<select defaultValue="ipa"><option value="ipa">IPA</option><option value="archive">XCArchive</option></select></label></div><p className="helper-text">Signing credentials will be configured securely through GitHub Actions secrets. They will never be stored in project source files.</p></div>
            <div className="settings-footer"><span className="muted">Changes are currently local to this prototype.</span><button className="primary-button" onClick={() => setSection("Builds")}>Continue to Builds <ChevronRight size={15}/></button></div>
          </section>}

          {section === "AI Assistant" && <section className="assistant-view"><div className="assistant-header"><div className="assistant-avatar"><Bot size={22}/></div><div><h2>Kcode AI</h2><p>Project-aware development assistant</p></div><span className="prototype-tag">PREVIEW</span></div><div className="assistant-empty"><Sparkles size={26}/><h3>What are we building today?</h3><p>Ask for help understanding Swift code, planning a change, or diagnosing a build log.</p><div className="suggestions"><button onClick={() => setAssistantPrompt("Analyze this project and explain its structure.")}>Analyze my project</button><button onClick={() => setAssistantPrompt("Help me fix the latest build errors.")}>Fix build errors</button><button onClick={() => setAssistantPrompt("Generate a GitHub Actions workflow for an iOS IPA build.")}>Generate an iOS workflow</button></div></div><div className="prompt-box"><textarea value={assistantPrompt} onChange={e => setAssistantPrompt(e.target.value)} placeholder="Ask Kcode AI anything about your project..."/><button className="send-button" disabled={!assistantPrompt.trim()} title="AI integration coming later"><Sparkles size={16}/></button><span className="muted tiny">AI provider connection not configured</span></div></section>}

          {section === "Builds" && <section className="builds-view"><div className="page-heading"><div className="eyebrow">CONTINUOUS INTEGRATION</div><h2>Builds</h2><p>Build your iOS app remotely using macOS runners.</p></div><div className="build-empty"><div className="build-empty-icon"><Workflow size={25}/></div><h3>No builds yet</h3><p>Connect a GitHub repository to generate a workflow and start your first build.</p><button className="primary-button" onClick={() => setSection("Welcome")}><Github size={16}/> Connect GitHub</button></div><div className="build-info"><div><Cloud size={17}/><strong>Remote build environment</strong></div><span>GitHub Actions · macOS · Xcode</span></div></section>}

          {section !== "Welcome" && <div className="bottom-panel" style={{height: showConsole ? 142 : 36}}>
            <div className="bottom-panel-header"><div><button className="panel-tab active"><Terminal size={13}/> Console</button><button className="panel-tab"><AlertCircle size={13}/> Problems <span className="count">0</span></button></div><button className="toolbar-button" onClick={() => setShowConsole(!showConsole)}>{showConsole ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}</button></div>
            {showConsole && <div className="console-content"><span className="console-muted">Kcode Studio 0.1.0</span><br/><span className="console-muted">Workspace initialized. Connect GitHub to load a project and enable remote builds.</span><br/><span className="console-prompt">›</span><span className="console-cursor"/></div>}
          </div>
          } 
          {section !== "Welcome" && <footer className="statusbar"><span><span className="status-dot"/> Ready</span><span><GitBranch size={12}/> main</span><span><Cloud size={12}/> Not connected</span><span className="status-spacer"/><span>Kcode Studio · Mac.Core</span></footer>}
        </main>
      </div>
    </div>
  );
}

export default App;