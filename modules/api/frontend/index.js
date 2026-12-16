import "./api-editor-group/manager/api-key-manager.js";
import "../key/chatgpt/frontend/index.js";
import "../key/gemini/frontend/index.js";
import { relayCommandDone } from "@shared/renderer/command-events.js";
relayCommandDone({ module: "api", event: "workbench:credentials-changed" });