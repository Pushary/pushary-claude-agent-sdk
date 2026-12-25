# @pushary/claude-agent-sdk

Phone approvals for Claude Agent SDK agents. Your agent asks, your user taps Approve or Deny.

Let your users approve your Claude Agent SDK agent's tool calls from their phone. They tap Approve or Deny on a push titled with your product name, and the tool runs only after a yes.

Works with the Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`) in TypeScript. Claude's `AskUserQuestion` questions arrive on the phone as choices.

<p align="center">
  <img src="https://pushary.com/press/readme/builder-approval-light.png" alt="An AI finance agent asks its user on their phone to approve sending $300 to a vendor, with Approve, Deny and Deny with note" width="720" />
</p>

[Try an approval in your browser, no account needed](https://pushary.com/try?utm_source=github&utm_medium=readme&utm_campaign=readme_aeo_dec3&utm_content=pushary-claude-agent-sdk) · [Claude Agent SDK docs](https://pushary.com/docs/agents/build/claude-agent-sdk?utm_source=github&utm_medium=readme&utm_campaign=readme_aeo_dec3&utm_content=pushary-claude-agent-sdk)

## Questions this answers

- **How do I send Claude Agent SDK permission requests to my user's phone?** Pass `pusharyCanUseTool` as `canUseTool`, as shown in [Gate every tool call on a person](#gate-every-tool-call-on-a-person). Each tool call that needs permission becomes a push with Approve and Deny.
- **Do my users need a Pushary account?** No. They install the free Pushary app and open your connect link once. They never sign up or pay.
- **What happens if the user doesn't answer?** Deny, or no answer in time, returns a denial Claude can read, and the tool does not run.
- **Can Pushary call my user if they miss the push?** Yes, with a full-access key, once you turn on calls and they opt in. Pushary phones them, reads the approval and records their spoken yes or no. See [What your customer gets](#what-your-customer-gets).
- **Can I try it before signing up?** Yes. The [browser demo](https://pushary.com/try?utm_source=github&utm_medium=readme&utm_campaign=readme_aeo_dec3&utm_content=pushary-claude-agent-sdk) needs no account. Real phone delivery needs a Pushary Partner plan, from $99 a month.

## What you need

- A Pushary Partner plan, from $99 a month. [Start the trial](https://pushary.com/sign-up?from=agent&plan=partner&utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=partner-start).
- An API key from [Partner onboarding](https://pushary.com/onboarding/partner?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=partner-start).
- Your users install the free Pushary app ([iPhone](https://apps.apple.com/us/app/pushary/id6785677563), [Android](https://play.google.com/store/apps/details?id=com.pushary.app)) and open your connect link once. They never sign up or pay.
- No phone at hand? Test with a [sandbox key](https://pushary.com/docs/agents/embed-testing?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=guide#api-sandbox) in place of the live one. Any plan or trial can make one. A simulator answers right away, with yes or the first option, and nobody gets a notification. Leave out the `connect` call: a sandbox key can't connect a customer.

## What your customer gets

1. They open your connect link once. It shows your product's name and logo and connects their phone.
2. When Claude wants a tool that needs permission, a push notification titled with your product name arrives, such as **Acme needs your approval**. Claude's `AskUserQuestion` questions arrive as choices.
3. They tap Approve or Deny, or pick an answer. Deny, or no answer in time, returns a denial Claude can read, and the tool does not run.

**Miss the push and Pushary calls them.** With a full-access key, turn on calls and confirm your brand name in your Pushary dashboard under **Calls**. A yes-or-no approval your customer leaves unanswered then rings their phone: "Hi Sam, this is Pushary calling for Acme." They answer out loud, and your code gets the answer as if they had tapped it. They opt in first: they turn calls on in the Pushary app and confirm their number on a free test call. A key bound to one customer never places a call. The call rings 2 minutes after the decision opens unless you set another delay. Outside the customer's calling hours (8 to 21 by default) it waits for the next window if the decision is still open then, and past their daily call limit it does not ring. With about 20 seconds of ringing and up to 3 minutes of talk, the decision must stay open, and your code must still take the answer, for at least 6 minutes after it opens. Set `timeoutMs` to that or more: when the wait ends, the question is taken back and no call rings. Partner Launch, Growth and Scale include 30, 300 and 1,000 call minutes a month, metered past that up to a monthly spend cap you set. Calls start once your Partner plan is paid. [How calls work](https://github.com/Pushary/pushary-server#ring-the-end-user-when-nobody-answers)

Pushary hosts the phone delivery, the decision record and the [audit log](https://pushary.com/docs/agents/audit-log?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme). Your app keeps its own sign-in, the Claude Agent SDK session and the tools it runs.

## Install

```bash
npm i @pushary/claude-agent-sdk @anthropic-ai/claude-agent-sdk
export PUSHARY_API_KEY=pk_xxx.xxx
```

## Gate every tool call on a person

```ts
import { query } from '@anthropic-ai/claude-agent-sdk'
import { pusharyCanUseTool } from '@pushary/claude-agent-sdk'

for await (const message of query({
  prompt: 'Refund order 1234',
  options: { canUseTool: pusharyCanUseTool({ externalId: user.id }) },
})) {
  if (message.type === 'result') console.log(message.subtype)
}
```

When the agent wants to run a tool that needs permission, the SDK calls
`canUseTool`. Pushary sends the question to that user's phone and waits. Approve
runs the tool with its input unchanged. Deny, or nobody answering, returns a denial
the model can read, and the tool does not run. Cancelling the run stops the wait and
denies at once. If the agent was already stopped in Pushary, the run is interrupted.

Tools you already allow with `allowedTools` never reach `canUseTool`, so the person
only sees the calls that need them. See the SDK's own
[permissions guide](https://code.claude.com/docs/en/agent-sdk/permissions).

## Connect a user's phone once

```ts
import { connect } from '@pushary/claude-agent-sdk'

const { universalLink } = await connect({ apiKey: process.env.PUSHARY_API_KEY! }, user.id)
```

Show `universalLink` to the signed-in user as a button or QR code. They open it on
their phone once.

## Who answers

`externalId` is your own id for the user. Pass a string to bind every call to one
person, or a function to pick one per call. The function also runs for
`AskUserQuestion`:

```ts
pusharyCanUseTool({ externalId: (toolUse) => ownerOf(toolUse.toolName) })
```

Never take the person from the tool input. The model writes the tool input, so a
prompt injection could send the approval to someone else.

## Clarifying questions

When Claude calls `AskUserQuestion`, the same `canUseTool` puts each question on the
person's phone as a choice between Claude's options, with each option's description,
one question at a time, and returns their picks as the answers. Each question waits up
to `timeoutMs`. If a question goes unanswered, it is taken off the phone before the call
is denied, and Claude is told not to assume an answer. If Pushary cannot take it back
within five seconds, the reason goes to `console.warn` and the question expires on its
own.

The phone takes one choice per question, so a multi-select question says "(choose
one)" and comes back with the one option the person picked. Your rules are not asked
about questions, including a rule that names `AskUserQuestion`, because a question is
not an action. A question too long for the phone is denied, and Claude is told to ask
it in plain text instead.

## Site rules are off unless you turn them on

Claude's tools have the same names in your own Claude Code: `Bash`, `Read`, `Write`,
`WebFetch`. A rule you wrote for your own Claude Code sessions would also answer your
users' calls, so by default every gated call goes to a person.

Set `policy: true` to ask your site's rules first. A rule can then allow a call
without paging anyone, or deny it outright. Only turn it on for a site whose rules
you wrote for this agent. The key from Partner onboarding can use
rules, and so can a bound key. With an agent-scope key, `policy: true` has no effect
and every gated call still goes to a person.

## Options

| Option | What it does |
|---|---|
| `externalId` | The person who answers. Required. |
| `question` | Builds the approval text the person sees. Defaults to the tool name and its input. Not used for `AskUserQuestion`. |
| `sessionId` | Your own id for one run. Pass it to reuse the answers that run already got when you replay it. Without it, every call asks, even when the model repeats a tool call id. Do not use a chat or user id. |
| `timeoutMs` | How long to wait for an answer before denying. Applies to each clarifying question in turn. |
| `expiresInSeconds` | How long the question stays answerable. |
| `requireReachable` | Deny at once when the person has no connected phone. |
| `policy` | Ask your site's rules before a person. Defaults to `false`. |
| `agentName` | Shown on the approval so the person knows which agent is asking. |
| `fallback` | Also ask a backup person if the end user has not answered: `{ externalId, afterSeconds }` or `{ team: { targetKind: 'role', targetRole: 'admin' }, afterSeconds }`. |
| `apiKey` | Defaults to `PUSHARY_API_KEY`. |

## For your own agents

This package asks your users. For Claude agents you run for yourself, you need no package. One `mcpServers` entry connects the SDK to the hosted Pushary MCP server, and the agent's questions reach your own phone. That works on the Agent, Agent Pro or Team plan. The [adapters guide](https://pushary.com/docs/agents/adapters?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme#claude-agent-sdk) has the snippet, and the plans are on the [pricing page](https://pushary.com/pricing?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme).

## Links

- [Human in the loop for the Claude Agent SDK](https://pushary.com/human-in-the-loop-claude-agent-sdk?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme): what your customer sees, with the full example.
- [Claude Agent SDK guide](https://pushary.com/docs/agents/build/claude-agent-sdk?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme) in the Pushary docs.
- [Partner plan](https://pushary.com/partners?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme), from $99 a month.
- [Browser demo](https://pushary.com/try?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-claude-agent-sdk&utm_content=readme) of one approval.
- Other adapters: [Codex app-server](https://github.com/Pushary/pushary-codex-app-server), [OpenAI Agents SDK](https://github.com/Pushary/pushary-openai-agents), [Vercel AI SDK](https://github.com/Pushary/pushary-ai-sdk).

## License

MIT
