interface DocContentProps {
  slug: string;
}

export function DocContent({ slug }: DocContentProps) {
  const content = getDocContent(slug);

  return (
    <div className="prose prose-invert max-w-none">
      <div dangerouslySetInnerHTML={{ __html: content }} />
    </div>
  );
}

/**
 * Documentation bodies, keyed by the slugs defined in lib/docs.ts.
 * Every slug in lib/docs.ts has a real entry here — there is deliberately
 * no generic placeholder/lorem-ipsum fallback. Unknown slugs render a
 * short "not written yet" note (the docs route 404s unknown slugs before
 * this component is reached, so this is only a safety net).
 */
function getDocContent(slug: string): string {
  const contentMap: Record<string, string> = {
    installation: `
      <h1 id="installation">Installation</h1>
      <p>BlackBox runs on macOS, Windows, and Linux. It is currently in alpha, so installers are distributed from the <a href="/download">download page</a> — there are no package-manager packages (Homebrew, winget, apt) yet, and any you find elsewhere are not official.</p>

      <h2 id="macos-installation">macOS</h2>
      <p>BlackBox supports both Intel and Apple Silicon Macs running a recent version of macOS. Download the <code>.dmg</code> from the download page, open it, and drag BlackBox into your Applications folder.</p>

      <h2 id="windows-installation">Windows</h2>
      <p>BlackBox requires Windows 10 or later (64-bit). Download the installer from the download page and follow the installation wizard.</p>

      <h2 id="linux-installation">Linux</h2>
      <p>For Linux we provide an AppImage (works on most distributions) and a <code>.deb</code> package for Debian/Ubuntu-based distributions, both from the download page.</p>

      <h2 id="verifying-installation">Verifying Installation</h2>
      <p>Launch BlackBox from your applications menu. If it opens to the model list, the installation worked. Check the system requirements on the <a href="/download">download page</a> if a model fails to load — most load failures are RAM/VRAM limits, not install problems.</p>
      <p>Next: follow the <a href="/docs/quick-start">Quick Start</a>.</p>
    `,

    "quick-start": `
      <h1 id="quick-start">Quick Start Guide</h1>
      <p>Get up and running with BlackBox in minutes.</p>

      <h2 id="launching-blackbox">Launching BlackBox</h2>
      <p>After installation, launch BlackBox from your applications menu.</p>

      <h2 id="connecting-model">Connecting to a Model</h2>
      <p>BlackBox works with models you already have on your machine, and can download supported open models for you. To connect to a model:</p>
      <ol>
        <li>Click on the "Models" tab in the sidebar</li>
        <li>Select a model from the list, or point BlackBox at a model file on disk</li>
        <li>Click "Connect"</li>
      </ol>
      <p>The first time you use a model it may need to download. This can take several minutes depending on the model size and your internet connection.</p>

      <h2 id="first-prompt">Your First Prompt</h2>
      <p>Once connected to a model, you can start interacting with it:</p>
      <ol>
        <li>Type your prompt in the input field</li>
        <li>Press Enter or click the Send button</li>
        <li>Wait for the model to generate a response</li>
      </ol>

      <h2 id="saving-session">Saving Your Session</h2>
      <p>To save your conversation for later reference:</p>
      <ol>
        <li>Click the "Save" button in the top right corner</li>
        <li>Enter a name for your session</li>
        <li>Click "Save"</li>
      </ol>
      <p>You can access saved sessions from the "History" tab in the sidebar. Everything is stored locally — sessions never leave your machine unless you export them.</p>
    `,

    "basic-concepts": `
      <h1 id="basic-concepts">Basic Concepts</h1>
      <p>Understanding the fundamental concepts of BlackBox will help you get the most out of the platform.</p>

      <h2 id="models">Models</h2>
      <p>Models are the AI engines that power BlackBox. Different models have different capabilities, strengths, and resource requirements. BlackBox runs them locally, on your hardware.</p>
      <p>BlackBox supports various types of models:</p>
      <ul>
        <li><strong>Language Models</strong>: For text generation, summarization, and conversation</li>
        <li><strong>Image Models</strong>: For image generation and editing</li>
        <li><strong>Voice &amp; Music Models</strong>: For synthetic voices, transcription, and audio generation</li>
        <li><strong>Multimodal Models</strong>: Combining text and image understanding</li>
      </ul>

      <h2 id="plugins">Plugins</h2>
      <p>Plugins extend BlackBox's functionality by adding new capabilities or integrating with external services. See <a href="/docs/plugin-architecture">Plugin Architecture</a>.</p>
      <p>Examples of plugins include:</p>
      <ul>
        <li>Web search</li>
        <li>Code execution</li>
        <li>Document analysis</li>
        <li>Data visualization</li>
      </ul>

      <h2 id="sessions">Sessions</h2>
      <p>A session represents a conversation or interaction with a model. Sessions can be saved, shared, and continued later.</p>

      <h2 id="prompts">Prompts</h2>
      <p>Prompts are the inputs you provide to the model. Crafting effective prompts is key to getting the results you want — start with the <a href="/docs/building-a-chatbot">Building a Chatbot</a> tutorial for worked examples.</p>
    `,

    configuration: `
      <h1 id="configuration">Configuration</h1>
      <p>BlackBox keeps its settings in one place so a setup can be backed up, shared, and reproduced.</p>
      <h2 id="where-settings-live">Where Settings Live</h2>
      <p>Settings cover: where models are stored, how much RAM/VRAM a model may use, which plugins are enabled, and the default model for each task type (chat, image, voice, music). Change them from the Settings panel in the app; you do not need to edit files by hand.</p>
      <h2 id="model-directory">Model Directory</h2>
      <p>Point the model directory at the folder where you keep model files. BlackBox scans it on launch and lists every supported model it finds. Use a fast local drive — loading multi-GB models from a network share is slow.</p>
      <h2 id="resource-limits">Resource Limits</h2>
      <p>Set a memory ceiling per model if you run several at once. If a model is terminated unexpectedly, the ceiling (or your machine's actual RAM/VRAM) is the first thing to check — see <a href="/docs/performance-optimization">Performance Optimization</a>.</p>
    `,

    "plugin-architecture": `
      <h1 id="plugin-architecture">Plugin Architecture</h1>
      <p>Plugins are how BlackBox grows beyond the models it ships with. A plugin adds a capability — a new model type, a tool a model can call, or an integration with another app — without changing BlackBox itself.</p>
      <h2 id="how-plugins-work">How Plugins Work</h2>
      <ul>
        <li>A plugin declares what it provides (model, tool, or integration) and what it needs (permissions, resources).</li>
        <li>BlackBox loads plugins in isolation, so a crashing plugin does not take the app — or your session — down with it.</li>
        <li>Models call plugin tools through the <a href="/docs/plugin-api">Plugin API</a>; plugins never get direct access to your sessions or files beyond the permissions they declare.</li>
      </ul>
      <h2 id="next-steps">Next Steps</h2>
      <p>Ready to build one? Start with <a href="/docs/creating-plugins">Creating Plugins</a>.</p>
    `,

    "creating-plugins": `
      <h1 id="creating-plugins">Creating Plugins</h1>
      <p>A minimal plugin is a manifest plus one entry point.</p>
      <h2 id="anatomy">Anatomy of a Plugin</h2>
      <ol>
        <li><strong>Manifest</strong> — name, version, what the plugin provides, and the permissions it needs.</li>
        <li><strong>Entry point</strong> — code that registers the plugin's models or tools with BlackBox at load time.</li>
        <li><strong>Handlers</strong> — the functions BlackBox calls when a model or user invokes the plugin.</li>
      </ol>
      <h2 id="principles">Principles</h2>
      <ul>
        <li>Ask for the minimum permissions you need; users see them before installing.</li>
        <li>Fail gracefully — return an error the model can explain, don't crash.</li>
        <li>Keep state in the plugin's own storage, not in session files.</li>
      </ul>
      <p>When it works locally, see <a href="/docs/publishing">Publishing</a>.</p>
    `,

    "plugin-api": `
      <h1 id="plugin-api">Plugin API</h1>
      <p>The Plugin API is the surface plugins use to talk to BlackBox, and the surface models use to call plugins.</p>
      <h2 id="registering">Registering</h2>
      <p>A plugin registers one or more capabilities at load: a model it can run, a tool a model can call (with a name, description, and input schema), or a background service.</p>
      <h2 id="invocation">Invocation</h2>
      <p>When a model calls a tool, BlackBox validates the arguments against the tool's schema, checks the plugin's declared permissions, then invokes the handler and returns its result to the model. Long-running handlers should report progress rather than block.</p>
      <h2 id="errors">Errors</h2>
      <p>Return structured errors (a short message plus details) so the model — and the user — can understand what went wrong and what to try next.</p>
    `,

    publishing: `
      <h1 id="publishing">Publishing Plugins</h1>
      <p>Publishing makes your plugin installable by other BlackBox users from the public plugin directory.</p>
      <h2 id="before-you-publish">Before You Publish</h2>
      <ul>
        <li>Test against the current BlackBox release, not just your dev build.</li>
        <li>Make sure the manifest's permissions match what the plugin actually uses — mismatches are the most common rejection reason.</li>
        <li>Write a short description that says what the plugin does and what data it touches.</li>
      </ul>
      <h2 id="versioning">Versioning</h2>
      <p>Use semantic versioning. Breaking changes to a tool's input schema need a major version bump, because saved workflows may depend on the old schema.</p>
    `,

    "core-api": `
      <h1 id="core-api">Core API</h1>
      <p>The Core API is how external tools and scripts drive BlackBox itself: list models, start and stop models, and manage sessions.</p>
      <h2 id="concepts">Concepts</h2>
      <ul>
        <li><strong>Models</strong> — list installed models, see which are loaded, load/unload one.</li>
        <li><strong>Sessions</strong> — create, read, and export sessions. Sessions are local data; the API only runs on your machine.</li>
        <li><strong>Plugins</strong> — list installed plugins and their capabilities.</li>
      </ul>
      <p>For generating content, use the <a href="/docs/model-api">Model API</a> on top of a loaded model.</p>
    `,

    "model-api": `
      <h1 id="model-api">Model API</h1>
      <p>The Model API sends work to a loaded model: a chat completion, an image generation, a transcription, or a voice/music generation, depending on the model's type.</p>
      <h2 id="requests">Requests</h2>
      <p>A request names the model, the input (prompt, image, or audio), and generation options such as length or seed where the model supports them. Responses stream back as they are generated, so UIs can render partial output.</p>
      <h2 id="choosing-a-model">Choosing a Model</h2>
      <p>Ask BlackBox which models are installed and loaded first (via the <a href="/docs/core-api">Core API</a>) instead of hard-coding a model name — users choose their own models.</p>
    `,

    "websocket-api": `
      <h1 id="websocket-api">WebSocket API</h1>
      <p>Streaming generation and multi-agent workflows are event-driven, so BlackBox exposes them over a local WebSocket connection.</p>
      <h2 id="events">Events</h2>
      <ul>
        <li><strong>Generation events</strong> — partial output as a model generates, then a final completion event.</li>
        <li><strong>Model events</strong> — a model finished loading, was unloaded, or ran out of resources.</li>
        <li><strong>Agent events</strong> — progress from multi-agent workflows (see <a href="/docs/multi-agent-systems">Multi-Agent Systems</a>).</li>
      </ul>
      <h2 id="locality">Locality</h2>
      <p>The WebSocket server only listens on your machine, for your local apps and plugins. Nothing is exposed to the network by default.</p>
    `,

    "custom-models": `
      <h1 id="custom-models">Custom Models</h1>
      <p>BlackBox is not limited to a built-in catalog: if you have a model file in a supported format, you can run it.</p>
      <h2 id="adding-a-model">Adding a Model</h2>
      <ol>
        <li>Put the model file in your model directory (see <a href="/docs/configuration">Configuration</a>).</li>
        <li>Restart BlackBox, or rescan the model directory from Settings.</li>
        <li>Select the model from the Models tab and click Connect.</li>
      </ol>
      <h2 id="troubleshooting">Troubleshooting</h2>
      <p>If a model does not appear, its format is not supported yet or the file is incomplete. If it appears but fails to load, check RAM/VRAM against the model's size first.</p>
    `,

    "multi-agent-systems": `
      <h1 id="multi-agent-systems">Multi-Agent Systems</h1>
      <p>Some tasks are better split up: one model drafts, another checks, a third formats. BlackBox can coordinate several local models as agents in one workflow.</p>
      <h2 id="how-it-works">How It Works</h2>
      <ul>
        <li>Each agent is a loaded model with a role and instructions.</li>
        <li>Agents pass their output to the next step in the workflow; you can inspect every hand-off.</li>
        <li>Everything still runs locally — multi-agent does not mean cloud.</li>
      </ul>
      <h2 id="when-to-use">When to Use It</h2>
      <p>Multi-agent workflows shine on multi-step work (research → draft → review). For a single question, a single model is faster and uses far less memory.</p>
    `,

    "performance-optimization": `
      <h1 id="performance-optimization">Performance Optimization</h1>
      <p>Local inference speed is mostly hardware and model size. These are the levers that actually move it.</p>
      <h2 id="levers">Levers, in Order of Impact</h2>
      <ul>
        <li><strong>Model size / quantization</strong> — a smaller or more-quantized model is the single biggest speedup, at some quality cost.</li>
        <li><strong>GPU offload</strong> — if you have a compatible GPU, make sure the model is using it rather than CPU only.</li>
        <li><strong>One big model at a time</strong> — unload models you are not using; swapping destroys throughput.</li>
        <li><strong>Context length</strong> — very long sessions cost memory and time on every generation. Start a fresh session for a new task.</li>
      </ul>
    `,

    "security-best-practices": `
      <h1 id="security-best-practices">Security Best Practices</h1>
      <p>BlackBox is local-first, which removes a whole class of cloud risks — but local does not automatically mean safe.</p>
      <h2 id="practices">Practices</h2>
      <ul>
        <li><strong>Plugins are code.</strong> Only install plugins from sources you trust, and read the permissions they request.</li>
        <li><strong>Models are data you execute.</strong> Download models from reputable publishers and verify checksums where provided.</li>
        <li><strong>Sessions are yours.</strong> Session files can contain anything you discussed with a model — treat exports like any other private document.</li>
        <li><strong>Keep BlackBox updated.</strong> Alpha builds fix security issues as well as bugs.</li>
      </ul>
    `,

    "building-a-chatbot": `
      <h1 id="building-a-chatbot">Tutorial: Building a Chatbot</h1>
      <p>The fastest way to learn BlackBox: put a conversational front-end on a local language model.</p>
      <h2 id="steps">Steps</h2>
      <ol>
        <li>Install BlackBox and complete the <a href="/docs/quick-start">Quick Start</a> so you have a language model loaded.</li>
        <li>Create a session and give the model a system prompt describing the chatbot's role and tone.</li>
        <li>Chat with it, adjusting the system prompt until the behaviour is right — small, specific instructions beat long vague ones.</li>
        <li>Save the session as a template so the chatbot can be relaunched with the same setup.</li>
      </ol>
      <h2 id="going-further">Going Further</h2>
      <p>Add tools with a <a href="/docs/creating-plugins">plugin</a>, or split the work across models with <a href="/docs/multi-agent-systems">multi-agent workflows</a>.</p>
    `,

    "image-generation": `
      <h1 id="image-generation">Tutorial: Image Generation</h1>
      <p>Generate images locally with an image model — no uploads, no per-image fees.</p>
      <h2 id="steps">Steps</h2>
      <ol>
        <li>Load an image model from the Models tab.</li>
        <li>Describe the image in the prompt field: subject, style, lighting, and composition all help.</li>
        <li>Generate, then iterate — change one thing at a time so you learn what each phrase does.</li>
        <li>Save the seed of any result you like; the same prompt + seed reproduces the image.</li>
      </ol>
      <p>Slow generations? See <a href="/docs/performance-optimization">Performance Optimization</a> — image models are the most VRAM-hungry of all.</p>
    `,

    "text-analysis": `
      <h1 id="text-analysis">Tutorial: Text Analysis</h1>
      <p>Use a local language model to summarize, classify, and extract information from documents — including sensitive ones you would never paste into a cloud service.</p>
      <h2 id="steps">Steps</h2>
      <ol>
        <li>Load a language model.</li>
        <li>Paste or attach the document in a new session.</li>
        <li>Ask for one thing at a time: a summary, then key dates, then action items. Separate passes are more reliable than one giant ask.</li>
        <li>Spot-check the output against the source, especially names, numbers, and dates.</li>
      </ol>
    `,

    "voice-interfaces": `
      <h1 id="voice-interfaces">Tutorial: Voice Interfaces</h1>
      <p>Combine a transcription model, a language model, and a voice model to talk to BlackBox — and have it talk back — entirely locally.</p>
      <h2 id="pipeline">The Pipeline</h2>
      <ol>
        <li><strong>Listen</strong> — a transcription (speech-to-text) model turns your voice into text.</li>
        <li><strong>Think</strong> — a language model produces the reply, as in the <a href="/docs/building-a-chatbot">chatbot tutorial</a>.</li>
        <li><strong>Speak</strong> — a synthetic-voice model reads the reply aloud.</li>
      </ol>
      <h2 id="tips">Tips</h2>
      <p>Keep replies short — long spoken answers are hard to follow. Ask the language model, in its system prompt, to answer in one or two spoken-style sentences unless asked for more.</p>
    `,
  };

  return (
    contentMap[slug] ||
    `
      <h1 id="documentation">Documentation</h1>
      <p>This page has not been written yet. Head back to the <a href="/docs">documentation index</a> for the pages that are available.</p>
    `
  );
}
