import { describe, it, expect } from 'vitest'
import { getApiErrorMessage } from './errors'

describe('getApiErrorMessage', () => {
  it('returns detail string from response', () => {
    const err = { response: { data: { detail: 'boom' } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('boom')
  })

  it('returns fallback when no detail', () => {
    expect(getApiErrorMessage({}, 'fallback')).toBe('fallback')
    expect(getApiErrorMessage('not object', 'fallback')).toBe('fallback')
    expect(getApiErrorMessage(null, 'fallback')).toBe('fallback')
  })

  it('extracts msg from array of FastAPI/Pydantic objects', () => {
    const err = {
      response: {
        data: {
          detail: [
            { loc: ['body', 'email'], msg: 'value is not a valid email', type: 'value_error' },
            { loc: ['body', 'password'], msg: 'field required', type: 'missing' },
          ],
        },
      },
    }
    expect(getApiErrorMessage(err, 'fallback')).toBe(
      'value is not a valid email; field required',
    )
  })

  it('skips invalid array elements', () => {
    const err = {
      response: {
        data: {
          detail: [null, 42, { foo: 'bar' }, { msg: 'ok' }, 'plain'],
        },
      },
    }
    expect(getApiErrorMessage(err, 'fallback')).toBe('ok; plain')
  })

  it('returns fallback for empty array', () => {
    const err = { response: { data: { detail: [] } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('fallback')
  })

  it('returns fallback when array has no valid messages', () => {
    const err = { response: { data: { detail: [{ loc: ['x'] }, { type: 'y' }] } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('fallback')
  })

  it('extracts message from object detail', () => {
    const err = { response: { data: { detail: { message: 'something went wrong' } } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('something went wrong')
  })

  it('extracts msg from object detail', () => {
    const err = { response: { data: { detail: { msg: 'bad request' } } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('bad request')
  })

  it('returns fallback for object detail without message/msg', () => {
    const err = { response: { data: { detail: { code: 404, error: 'nope' } } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('fallback')
  })

  it('returns fallback for unknown formats', () => {
    expect(getApiErrorMessage({ response: { data: { detail: 123 } } }, 'fallback')).toBe('fallback')
    expect(getApiErrorMessage({ response: { data: { detail: true } } }, 'fallback')).toBe('fallback')
    expect(getApiErrorMessage({ response: { data: {} } }, 'fallback')).toBe('fallback')
  })
})
