import { describe, expect, it } from 'vitest'
import { booleansFor, parseArgs } from '@/cli/args'
import {
    commandHelp,
    commandNames,
    topLevelHelp,
    unknownCommandMessage,
    unknownFlagsMessage,
} from '@/cli/help'

describe('topLevelHelp', () => {
    it('lists every command with a summary', () => {
        const text = topLevelHelp()
        for (const name of commandNames()) {
            expect(text).toContain(name)
        }
    })
})

describe('commandHelp', () => {
    it('returns a usage line for a known command', () => {
        expect(commandHelp('session-login')).toContain('qar session-login --role')
    })

    it('returns null for an unknown command so the caller can error', () => {
        expect(commandHelp('nope')).toBeNull()
    })

    it('warns that only one session may run, since that failure is otherwise silent', () => {
        const text = commandHelp('session') ?? ''
        expect(text).toMatch(/ONLY ONE session/i)
    })
})

describe('--help parsing', () => {
    // The original bug: `help` was not a boolean, so `qar session --help` parsed
    // --help as a key awaiting a value and launched a real session instead.
    it('treats --help as a boolean flag, consuming no following token', () => {
        const { opts } = parseArgs(['--help'], { booleans: ['help'] })
        expect(opts.help).toBe('true')
    })

    it('does not swallow a following argument', () => {
        const { opts } = parseArgs(['--help', '--env', 'qa'], { booleans: ['help'] })
        expect(opts.help).toBe('true')
        expect(opts.env).toBe('qa')
    })
})

describe('unknownCommandMessage', () => {
    it('names the offending command and points at --help', () => {
        const text = unknownCommandMessage('bogus')
        expect(text).toContain('bogus')
        expect(text).toContain('qar --help')
    })
})

describe('unknownFlagsMessage', () => {
    it('names a misspelt flag and lists what the command takes', () => {
        const message = unknownFlagsMessage('cleanup', ['env', 'studys'])
        expect(message).toMatch(/Unknown flag for qar cleanup: --studys/)
        expect(message).toContain('--studies')
        expect(message).toMatch(/Nothing was run/)
    })

    // `session-login --env staging` logged in to whatever env the session was on.
    it('refuses a flag the command does not read', () => {
        expect(unknownFlagsMessage('session-login', ['role', 'env'])).toMatch(/--env/)
    })

    it('accepts every flag in usage, plus --help', () => {
        expect(unknownFlagsMessage('cleanup', ['env', 'token-file', 'studies', 'help'])).toBeNull()
    })

    // Their own messages say why: --cookie is the legacy --token, --key is not --name.
    it('accepts hidden flags so the command can answer them itself', () => {
        expect(unknownFlagsMessage('cleanup', ['cookie'])).toBeNull()
        expect(unknownFlagsMessage('cleanup', ['nope'])).not.toContain('--cookie')
        expect(unknownFlagsMessage('set-secret', ['key'])).toBeNull()
        expect(unknownFlagsMessage('get-secret', ['key'])).toBeNull()
    })

    it('names stray arguments and refuses them', () => {
        const message = unknownFlagsMessage('cleanup', ['env', 'studies'], ['b', '-e'])
        expect(message).toMatch(/Unexpected arguments for qar cleanup: b -e/)
        expect(message).toMatch(/Nothing was run/)
        expect(message).not.toMatch(/Unknown flag/)
    })

    it('names unknown flags and strays together', () => {
        const message = unknownFlagsMessage('cleanup', ['studys'], ['b']) ?? ''
        expect(message).toMatch(/Unknown flag for qar cleanup: --studys/)
        expect(message).toMatch(/Unexpected argument for qar cleanup: b/)
    })

    it('leaves an unknown command to unknownCommandMessage', () => {
        expect(unknownFlagsMessage('nope', ['anything'])).toBeNull()
    })

    // The GUI's Run button sends these; refusing one would break every GUI run.
    it('accepts the flags the GUI run passes', () => {
        const gui = ['json', 'suite', 'role', 'env', 'pr', 'pause-before', 'screencast']
        expect(unknownFlagsMessage('run', gui)).toBeNull()
        expect(unknownFlagsMessage('run', ['suite-file', 'data-org', 'headed'])).toBeNull()
    })

    // A valueless switch the parser knows but usage omits would parse and then be refused.
    it('accepts every switch a command declares', () => {
        for (const name of commandNames()) {
            expect(unknownFlagsMessage(name, booleansFor(name)), name).toBeNull()
        }
    })
})
