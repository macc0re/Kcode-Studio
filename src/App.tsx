import { useState } from "react";
declare global { interface Window { kcode: { createProject: (input: { name: string; bundleId: string; platform: string; interface: string }) => Promise<{ canceled?: boolean; path?: string; error?: string }> } } }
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

const xcodeWelcomeIcon = "data:image/webp;base64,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";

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
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("MyApp");
  const [newBundleId, setNewBundleId] = useState("com.example.myapp");
  const [newProjectPlatform, setNewProjectPlatform] = useState("iOS");
  const [creatingProject, setCreatingProject] = useState(false);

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
                <button className="welcome-action" onClick={() => { setNewProjectName("MyApp"); setNewBundleId("com.example.myapp"); setShowNewProject(true); }}>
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

          {showNewProject && <div className="project-modal-backdrop" role="presentation">
            <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="new-project-title">
              <header className="project-modal-header">
                <div><div className="project-modal-eyebrow">NEW PROJECT</div><h2 id="new-project-title">Choose a template for your new project</h2></div>
                <button className="project-modal-close" onClick={() => setShowNewProject(false)} aria-label="Close"><X size={17}/></button>
              </header>
              <div className="project-modal-body">
                <aside className="template-sidebar">
                  <div className="template-category">Platforms</div>
                  <div className="template-category-item selected"><Smartphone size={15}/> iOS</div>
                  <div className="template-category-item disabled"><Cloud size={15}/> macOS <span>Later</span></div>
                </aside>
                <div className="template-results">
                  <div className="template-section-label">APPLICATION</div>
                  <div className="template-card selected">
                    <div className="template-card-icon"><Smartphone size={25}/></div>
                    <div><strong>App</strong><span>A SwiftUI app with a standard application lifecycle.</span></div>
                    <span className="template-check">✓</span>
                  </div>
                  <div className="template-details">
                    <strong>App</strong>
                    <p>Create an app for iPhone and iPad using SwiftUI. You can add views, assets, and app logic as your project grows.</p>
                    <div className="template-meta"><span>Interface</span><strong>SwiftUI</strong><span>Language</span><strong>Swift</strong></div>
                  </div>
                </div>
              </div>
              <div className="project-options">
                <div className="project-options-title">Project Configuration</div>
                <div className="project-form-grid">
                  <label>Product Name<input value={newProjectName} onChange={e => setNewProjectName(e.target.value)} autoFocus /></label>
                  <label>Organization Identifier<input value={newBundleId} onChange={e => setNewBundleId(e.target.value)} /></label>
                  <label>Platform<select value={newProjectPlatform} onChange={e => setNewProjectPlatform(e.target.value)}><option value="iOS">iOS</option><option value="iPadOS">iPadOS</option></select></label>
                  <label>Interface<select value="SwiftUI" disabled><option>SwiftUI</option></select></label>
                  <label>Language<select value="Swift" disabled><option>Swift</option></select></label>
                </div>
              </div>
              <footer className="project-modal-footer">
                <span>Next, Kcode will ask where to save the project.</span>
                <div><button className="project-cancel" onClick={() => setShowNewProject(false)} disabled={creatingProject}>Cancel</button>
                <button className="project-create" disabled={creatingProject || !newProjectName.trim() || !newBundleId.trim()} onClick={async () => {
                  setCreatingProject(true);
                  const result = await window.kcode.createProject({ name: newProjectName, bundleId: newBundleId, platform: newProjectPlatform, interface: "SwiftUI" });
                  setCreatingProject(false);
                  if (result.canceled) return;
                  if (result.error) { setWelcomeMessage(result.error); return; }
                  if (result.path) { setProjectName(newProjectName); setBundleId(newBundleId); setWelcomeMessage("Created project at " + result.path); setShowNewProject(false); setSection("Editor"); }
                }}>{creatingProject ? "Creating..." : "Next"}</button></div>
              </footer>
            </section>
          </div>}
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