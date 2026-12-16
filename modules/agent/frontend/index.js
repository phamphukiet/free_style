import { registry } from "@modules/registry.js";
import botIcon from "lucide-static/icons/bot.svg?raw";
import "./ag-sidebar/index/sidebar.js";
import "./ag-editor-group/index/editor.js";
import { relayCommandDone } from "@shared/renderer/command-events.js";

relayCommandDone({ module: "agent", event: "agents:changed" });
registry.registerActivitybarItem({
  id: "agents",
  icon: botIcon,
  title: "Agents",
});

registry.registerSidebarView("agents", "module-ag-sidebar");
registry.registerEmptyEditorView("agents", "module-ag-editor-group");
