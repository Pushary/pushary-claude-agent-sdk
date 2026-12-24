import { afterEach, describe, expect, it, vi } from 'vitest'
import { pusharyCanUseTool, type PusharyCanUseToolConfig, type PusharyPermissionResult } from './index'

interface Phone {
  answer: string
  asked: number
}

const CONFIG = { apiKey: 'pk_x.sk_y', externalId: 'user_1', timeoutMs: 0 }

const FORCE_PUSH = '{"command":"git push --force origin main"}'

const FORMAT_QUESTION = JSON.stringify({
  questions: [
    {
      question: 'How should I format the output?',
      header: 'Format',
      options: [
        { label: 'Summary', description: 'Brief overview' },
        { label: 'Detailed', description: 'Full explanation' },
      ],
      multiSelect: false,
    },
  ],
})

const connectPhone = (answer: string): Phone => {
  const phone: Phone = { answer, asked: 0 }
  const storedAnswers = new Map<string, string>()
  const answerFor = (idempotencyKey: string): string => {
    const stored = storedAnswers.get(idempotencyKey)
    if (stored) return stored
    phone.asked += 1
    storedAnswers.set(idempotencyKey, phone.answer)
    return phone.answer
  }
  vi.stubGlobal('fetch', async (_url: unknown, init: { readonly body: string }) => {
    const { idempotencyKey, type } = JSON.parse(init.body)
    return Response.json({
      decisionId: 'd1',
      status: 'answered',
      answered: true,
      type,
      value: answerFor(idempotencyKey),
    })
  })
  return phone
}

const permissionRequest = (
  toolName: string,
  inputJson: string,
  config: Partial<PusharyCanUseToolConfig> = {},
  requestId?: string,
): Promise<PusharyPermissionResult> =>
  pusharyCanUseTool({ ...CONFIG, ...config })(toolName, JSON.parse(inputJson), {
    signal: new AbortController().signal,
    toolUseID: `functions.${toolName}:0`,
    requestId,
  })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('pusharyCanUseTool when a model repeats its tool use ids', () => {
  it('does not allow the tool in a second conversation where the person says no', async () => {
    const phone = connectPhone('yes')
    expect((await permissionRequest('Bash', FORCE_PUSH)).behavior).toBe('allow')
    phone.answer = 'no'
    expect((await permissionRequest('Bash', FORCE_PUSH)).behavior).toBe('deny')
    expect(phone.asked).toBe(2)
  })

  it('puts a clarifying question to the person again in a second conversation', async () => {
    const phone = connectPhone('Summary')
    await permissionRequest('AskUserQuestion', FORMAT_QUESTION)
    phone.answer = 'Detailed'
    expect(await permissionRequest('AskUserQuestion', FORMAT_QUESTION)).toMatchObject({
      behavior: 'allow',
      updatedInput: { answers: { 'How should I format the output?': 'Detailed' } },
    })
    expect(phone.asked).toBe(2)
  })

  it('treats a blank session id as no session id', async () => {
    const phone = connectPhone('yes')
    await permissionRequest('Bash', FORCE_PUSH, { sessionId: ' ' })
    phone.answer = 'no'
    expect((await permissionRequest('Bash', FORCE_PUSH, { sessionId: ' ' })).behavior).toBe('deny')
    expect(phone.asked).toBe(2)
  })

  it('reuses the answers when the same session is replayed', async () => {
    const phone = connectPhone('yes')
    await permissionRequest('Bash', FORCE_PUSH, { sessionId: 'session_1' })
    phone.answer = 'no'
    expect((await permissionRequest('Bash', FORCE_PUSH, { sessionId: 'session_1' })).behavior).toBe('allow')
    expect(phone.asked).toBe(1)
  })

  it('accepts a session id that is a number', async () => {
    const phone = connectPhone('yes')
    const sessionId = JSON.parse('42')
    await permissionRequest('Bash', FORCE_PUSH, { sessionId })
    phone.answer = 'no'
    expect((await permissionRequest('Bash', FORCE_PUSH, { sessionId })).behavior).toBe('allow')
    expect(phone.asked).toBe(1)
  })

  it('tells two sessions apart whose ids are objects', async () => {
    const phone = connectPhone('yes')
    await permissionRequest('Bash', FORCE_PUSH, { sessionId: JSON.parse('{"chat":1}') })
    phone.answer = 'no'
    const second = await permissionRequest('Bash', FORCE_PUSH, { sessionId: JSON.parse('{"chat":2}') })
    expect(second.behavior).toBe('deny')
    expect(phone.asked).toBe(2)
  })

  it.each([
    ['Bash', FORCE_PUSH],
    ['AskUserQuestion', FORMAT_QUESTION],
  ])('asks once when Claude Code sends one %s request again', async (toolName, input) => {
    const phone = connectPhone('yes')
    await permissionRequest(toolName, input, {}, 'request_1')
    await permissionRequest(toolName, input, {}, 'request_1')
    expect(phone.asked).toBe(1)
    await permissionRequest(toolName, input, {}, 'request_2')
    expect(phone.asked).toBe(2)
  })

  it('asks once when one permission request is evaluated twice', async () => {
    const phone = connectPhone('yes')
    const gate = pusharyCanUseTool(CONFIG)
    const input = JSON.parse(FORCE_PUSH)
    const options = { signal: new AbortController().signal, toolUseID: 'functions.Bash:0' }
    await gate('Bash', input, options)
    await gate('Bash', input, options)
    expect(phone.asked).toBe(1)
  })
})
