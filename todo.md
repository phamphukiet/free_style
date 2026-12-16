[Prompt - 'chat' - 'route.js']: Reply in ONE of these forms:
...
[Raw - 'chat' - 'route.js']: ["api","create","Gemini"]
...
[Prompt - 'chat' - 'fill.js']: Fill the variables of command api.create.
...
[Raw - 'chat' - 'fill.js']: ["gemini", "Gemini API Key", ...]
... các bước còn lại của create
[Prompt - 'chat' - 'route.js']: Reply in ONE of these forms:
...
[Raw - 'chat' - 'route.js']: ASK:<question>Bạn muốn đổi tên các key cụ thể nào và theo quy tắc gì?
[Route - 'chat' - 'route.js']: ask
[Outcome - 'chat' - 'flow.js']: ask chars=65
[Reply - 'chat' - 'handle-send.js']: chars=65 tokens=0
[Receive - 'chat' - 'index.js']: chat:send provider=null model=null agent=3d021b19-5c8a-4936-ad04-d814d140ebcf chars=9
[Context - 'chat' - 'handle-send.js']: provider=gemini key=79e9aa82-99f7-465a-b3b6-cf498b7a5ecf model=gemini-2.5-flash agent=3d021b19-5c8a-4936-ad04-d814d140ebcf
[Provider - 'chat' - 'handle-send.js']: gemini registered=true
[Key - 'chat' - 'handle-send.js']: resolved=true
[Request - 'chat' - 'run.js']: {"model":"gemini-2.5-flash","chars":40,"history":0,"tools":0,"hasSystemPrompt":true}
[Response - 'chat' - 'run.js']: ms=3124
[Prompt - 'chat' - 'route.js']: Reply in ONE of these forms:
CHAT:<answer> - only for questions or small talk. Never use it when the user asks to add, create, build or change a feature or behavior.
ASK:<question> - you need more information (one short line).
NONE - the user wants a feature or behavior and no listed module can do it (e.g. 'auto save when the app closes').
["module","action","target"] - a listed module fits (one JSON line).
action is one of: create, update, remove, enable, set, read.
target is the feature the user names, 1-3 keywords (e.g. "theme", "font size"), never the new value.
Never invent modules or actions.
Modules:
api (API keys of AI providers such as Gemini, ChatGPT,...): create update remove read
editor: saveAll closeTab split
settings: set
agent: create update remove read
Examples: 'Change theme to dark' -> ['settings','set','theme']
[Raw - 'chat' - 'route.js']: NONE
[Route - 'chat' - 'route.js']: none
... còn lại là fallback
