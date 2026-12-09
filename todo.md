[Prompt - 'chat' - 'route.js']: You route a user message to an app command. Reply in ONE of these forms:
CHAT:<answer> - ordinary conversation (markdown allowed).
ASK:<question> - you need more information to choose a command (one short line).
NONE - the user wants an action that no listed command can do (one word).
["module","feature","target"] - a listed command fits (one JSON line, English only). target = 1-3 keywords naming WHAT to change (e.g. "theme", "font size"), never the new value.
Never invent commands.
Active module: none
Commands:
editor.saveAll  Lưu tất cả file đã sửa
editor.closeTab  Đóng tab hiện tại
editor.split  Chia đôi màn hình
extension.update  Rewrite the code of an existing extension
extension.remove  Delete an extension
extension.enable  Turn an extension on or off
settings.set  Change any app setting (theme, font size, colors...)
[Raw - 'chat' - 'route.js']: ["settings", "set", "auto save"]
[Route - 'chat' - 'route.js']: cmd settings set auto save
[Search - 'shared' - 'build.js']: setting "auto save" limit=5 -> 0 []
[Resolve - 'chat' - 'resolve.js']: settings.set setting "auto save" -> 0
[Outcome - 'chat' - 'flow.js']: ask chars=58
[Reply - 'chat' - 'handle-send.js']: chars=58 tokens=0
[Receive - 'chat' - 'index.js']: chat:send provider=null model=null agent=3d021b19-5c8a-4936-ad04-d814d140ebcf chars=16
[Context - 'chat' - 'handle-send.js']: provider=gemini key=79e9aa82-99f7-465a-b3b6-cf498b7a5ecf model=gemini-2.5-flash agent=3d021b19-5c8a-4936-ad04-d814d140ebcf
[Provider - 'chat' - 'handle-send.js']: gemini registered=true
[Key - 'chat' - 'handle-send.js']: resolved=true
[Request - 'chat' - 'run.js']: {"model":"gemini-2.5-flash","chars":24,"history":0,"tools":0,"hasSystemPrompt":true}
[Response - 'chat' - 'run.js']: ms=687
[Prompt - 'chat' - 'fill.js']: Fill the variables of command extension.create.
Reply with ONE JSON array: one value per variable, same order, same count.
Variables (name: type):
1. name: string
Format: [<name>]
code: put it in a fenced code block after the array - complete JavaScript source of the extension (CommonJS, no require/process/fs). Shape: module.exports = { name, settings, run({ settings, commands }) }. settings: { key: { label, default, options?, unit? } }; default must be one of options. A duration the user states becomes the DEFAULT; keep its unit in the key (minutes, seconds) and convert to ms inside run(). Do not add an enabled setting: the extension switch already turns it on and off. Save open files with commands.editor.saveAll(). Example for "auto save every 1 minute":
module.exports = {
  name: "Auto save",
  settings: {
    minutes: { label: "Save every", default: 1, options: [1, 5, 10], unit: "min" },
  },
  run({ settings, commands }) {
    setInterval(() => commands.editor.saveAll(), settings.minutes * 60000);
  },
};
name: a short title YOU choose from the request (e.g. Auto save). Never ask the user for it.
Infer every value you can from the message; never ask for something you can choose yourself.
Use null for an optional variable you do not know.
Reply ASK:<one short question> only if a required value truly cannot be inferred.
[Raw - 'chat' - 'fill.js']: ["Auto save"]
[Fill - 'chat' - 'fill.js']: extension.create args keys=name
[Outcome - 'chat' - 'flow.js']: done chars=108
[Reply - 'chat' - 'handle-send.js']: chars=108 tokens=0