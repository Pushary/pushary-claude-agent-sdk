# Changelog

## 0.5.3

TypeScript projects that compile to CommonJS now get this package's CommonJS types. Before, `tsc` with `moduleResolution` `node16` or `nodenext` stopped with error TS1479. Use it with `@pushary/server` 2.30.2 or later. No code changes.

## 0.5.2

Security: an earlier yes can no longer approve a new tool call that arrives with the same id. Some models number their tool calls per conversation, for example `Bash:0`, so a second conversation can bring back the same id for the same action. Pushary then returned the stored answer: nobody was asked, and after a yes the tool ran. If your agent uses such a model, upgrade now.

- Affected: `pusharyCanUseTool` without a `sessionId`, in every version up to 0.5.1, when the SDK runs on a model that repeats ids, for example through `ANTHROPIC_BASE_URL`. The person, the tool and the input had to match. Answers to `AskUserQuestion` came back the same way. A stored answer lasts as long as the decision is kept on Partner Launch, Growth and Scale, and 24 hours on other plans.
- Not affected: agents that only use Claude. Claude gives every call a unique id.
- Every call now gets its own question unless you pass a `sessionId`. With SDK 0.3.199 or later, when Claude Code sends one permission request again, the person is still asked once.
- If your app replays a run and the same call comes back, the person is now asked again. Pass `sessionId` to reuse the answers that run already got. Use an id that belongs to that one run, not to the chat or the customer.

## 0.5.1

README: if your customer misses the push, Pushary can call them and take a spoken yes or no, with the call minutes each Partner tier includes. The package description says so too. No code changes.

## 0.5.0

`fallback` option: also ask a backup person (one end user or a team role or member) if the end user has not answered after `afterSeconds`. Whoever answers first decides. Off unless set; a rule's fallback still applies without it. Requires @pushary/server 2.19.0.

## 0.4.0

An agent stopped in Pushary is told it was stopped. Nothing is approved. The run is interrupted. Needs `@pushary/server` 2.7.0.

## 0.3.1

README: what you get after you sign in, plans, and links to the integration's pages. No code changes.

## 0.3.0

Your site's rules are no longer asked by default. Claude's tools have the same names in your own Claude Code, so a rule written for your own sessions, such as one that allows `Bash`, also allowed your users' calls without asking anyone, and a deny rule denied them. Every gated call now goes to a person unless you pass `policy: true`.

A request Pushary refuses or cannot complete no longer throws out of `canUseTool`. No connected phone under `requireReachable`, the wrong plan, a rate limit, an outage and a network error all deny the call, and Claude is told it could not reach a person and not to retry. `requireReachable` now denies at once, as documented.

A call without a tool use id no longer fails on Node 18, which has no global `crypto` by default.

An `AskUserQuestion` that nobody answers in time is taken off the phone before the call is denied, so it cannot be answered after Claude has moved on. If that fails within five seconds, the reason goes to `console.warn` and the question expires on its own. A replay of the same call then denies at once. Approvals still stay on the phone until they expire.

When agents are stopped in Pushary, `AskUserQuestion` denies with `interrupt: true` and Claude is told to end its turn, instead of being told nobody answered. An approval asked during a stop still reads as unanswered.

## 0.2.0

`AskUserQuestion` now reaches the person as a real question. Each of Claude's questions goes to their phone as a choice between its options, with their descriptions, one at a time, and the answers come back keyed by question text, the way the SDK expects. Before, it arrived as an approval of the raw tool input and Claude got no answers.

The phone takes one choice per question, so a multi-select question says "(choose one)". Each question waits up to `timeoutMs`. Cancelling the run stops before the next question. An unanswered question denies, and Claude is told not to assume an answer. A question too long for the phone is denied with a request to ask it in plain text.

Rules on your site are not asked about questions, including a rule that names `AskUserQuestion`. A tool an MCP server happens to name `AskUserQuestion` still goes through the approval gate.

## 0.1.0

First release. `pusharyCanUseTool()` is a Claude Agent SDK `canUseTool` that sends the permission request to a person's phone and returns allow or deny. `connect()` returns the link that connects a user's phone.

Rules on your site answer first when the key can read them. A denial, an expiry, or nobody answering all deny. Cancelling the run stops the wait and denies at once. A question already on the phone stays there until it expires, and its answer is not used.
