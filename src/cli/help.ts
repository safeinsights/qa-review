interface CommandHelp {
    name: string
    // Also the list of flags the command accepts: `qar` refuses any other (see unknownFlagsMessage).
    usage: string
    summary: string
    details?: string
    // Accepted but left out of usage: a legacy alias, or a flag the command refuses by name
    // with its own message.
    hiddenFlags?: readonly string[]
}

// Every subcommand name, as a union of literals rather than `string`. Derived from
// COMMANDS below (`as const satisfies`, which checks the shape without widening the
// names), so this list stays the single place a command is named. `booleansFor` keys
// its per-command switch sets by this type, which is what stops a typo there from
// silently resolving to "no switches for this command" — the failure mode that made
// `session-signin --password` swallow its value in the first place.
export type CommandName = (typeof COMMANDS)[number]['name']

// One entry per subcommand in bin/qar.ts. Keep this list in sync with the switch
// there — `qar --help` is the discovery path for anyone who doesn't know the flags.
export const COMMANDS = [
    {
        name: 'run',
        usage: 'qar run (--suite <name> | --suite-file <path.ts>) (--env <env> | --pr <n>) [--role <role>] [--data-org <slug>] [--headed] [--json] [--screencast] [--pause-before <steps>]',
        summary: 'Run a suite against an environment or a PR preview.',
        details:
            '--data-org picks the Data Partner a study suite proposes to (openstax, the default, or mars-u). Same as the QAR_DATA_ORG setting.',
    },
    {
        name: 'login',
        usage: 'qar login --role <role> (--env <env> | --pr <n>) [--headed]',
        summary: 'Log in as a role in a one-off browser (not the shared session).',
    },
    {
        name: 'cleanup',
        usage: 'qar cleanup (--env <env> | --pr <n>) (--token <jwt> | --token-file <path>) [--studies <ids>] [--users <ids>] [--invites <ids|emails>]',
        summary: 'Delete test studies/users and revoke open invites via the QA endpoints.',
        hiddenFlags: ['cookie'],
        details: [
            'Needs an ADMIN Clerk session JWT (~60s life). --token-file keeps it out of the',
            'transcript; it takes a bare token or the JSON string evaluate_script saves.',
            'Studies take UUIDs; users and invites UUIDs or emails. An invite email revokes',
            'every open invite to it, in every org: deleting a user leaves its invites behind.',
            'A malformed id is refused before',
            "anything is sent. A 404 counts as already-gone only when it is the route's own",
            '"not found"; an HTML 404 (route missing) is a failure. Failures carry the',
            'server\'s reason in "errors" (a 403 is "not admin" OR "not a qa- account").',
        ].join('\n'),
    },
    {
        name: 'codegen',
        usage: 'qar codegen --trace <path.json> [--out <file.ts>]',
        summary: 'Generate a suite file from a recorded action trace.',
    },
    { name: 'list', usage: 'qar list', summary: 'List available suites and their roles.' },
    {
        name: 'migrate',
        usage: 'qar migrate [--from <path/.env>]',
        summary: 'Import a legacy .env into config/settings.local.json.',
    },
    {
        name: 'request-access',
        usage: 'qar request-access [--name "Your Name"] [--email <addr>]',
        summary: 'Generate a local age identity and open a keyring PR.',
    },
    {
        name: 'access-status',
        usage: 'qar access-status [--json]',
        summary: 'Report the state of your keyring access request.',
        details:
            'States: no-identity, no-branch, branch-no-pr, pr-open, pr-closed, merged-awaiting-rekey, ready.',
    },
    {
        name: 'open-access-pr',
        usage: 'qar open-access-pr',
        summary: 'Open (or report) the pull request for an already-pushed access branch.',
    },
    {
        name: 'rekey',
        usage: 'qar rekey',
        summary: 'Re-encrypt all secrets to the current keyring (reviewer step).',
    },
    {
        name: 'set-secret',
        usage: 'qar set-secret --name <VAR> --value <value>',
        summary: 'Encrypt one secret to every keyring recipient.',
        hiddenFlags: ['key'],
    },
    {
        name: 'get-secret',
        usage: 'qar get-secret --name <VAR> [--force]',
        summary: 'Print one decrypted secret to stdout (the read half of set-secret).',
        hiddenFlags: ['key'],
        details:
            'The var is named with --name, not --key: --key is listed valueless for this\n' +
            'command, so it cannot carry a var name. Passing it is an error, not an alias.\n\n' +
            'Prints the raw value with NO trailing newline, so a PEM survives byte-for-byte:\n' +
            '  qar get-secret --name REVIEWER_RESULTS_PRIVATE_KEY_QA > reviewer-qa.pem\n\n' +
            'Refuses to write to a terminal unless --force is given, so a private key does\n' +
            'not land in scrollback. *.pem is gitignored, but delete the extracted file when\n' +
            "done anyway — it's a live results-decryption key on disk.",
    },
    {
        name: 'sync',
        usage: 'qar sync',
        summary: 'Fast-forward-only git pull (suites + keyring + secrets).',
    },
    {
        name: 'share-work',
        usage: 'qar share-work [--description "what changed"]',
        summary: 'Commit local edits to a branch and open a PR, then return to a synced main.',
        details:
            'The alternative to discarding local edits when sync is skipped. Commits the whole\n' +
            'working copy (gitignored files — your age identity, settings.local.json — are\n' +
            'never staged), pushes, opens a PR, then checks out main and fast-forwards.\n' +
            'If the push fails it stops on the branch rather than stranding unpushed commits.',
    },
    {
        name: 'session',
        usage: 'qar session (--env <env> | --pr <n>)',
        summary: 'Start the long-lived authoring/validation browser session.',
        details:
            'ONLY ONE session may run at a time — they share a single request channel, so a\n' +
            'second would steal `session-*` requests and act on a browser you are not attached\n' +
            "to. Starting a second one now fails with the running session's pid. Stays alive\n" +
            'until SIGTERM/SIGINT.',
    },
    {
        name: 'session-login',
        usage: 'qar session-login --role <admin|researcher|reviewer>',
        summary: "Log the RUNNING session's browser in as a role.",
    },
    {
        name: 'session-signin',
        usage: 'qar session-signin --email <e> [--password <p>]',
        summary: "Sign the session's browser in as any account, stopping at the MFA code step.",
    },
    {
        name: 'session-create-user',
        usage: 'qar session-create-user --role <researcher|reviewer> [--print-mfa-secret]',
        summary: 'Invite + complete signup for a fresh user. Prints {"userId","email"}.',
        details: [
            '--print-mfa-secret also prints the account\'s base32 TOTP secret as "mfaSecret".',
            'That is what lets you sign back IN as the created user later: pair it with',
            '`qar totp --secret <secret>` for a live code (the password is the shared signup',
            'constant). Without the flag the secret is discarded and the account becomes',
            'unreachable once the session ends.',
            '',
            'The secret appears in the session output and any transcript of it, so pass the',
            'flag only when a sign-back-in is actually needed. These are disposable QA/PR',
            'accounts — delete them afterwards with `qar cleanup --users <id>`.',
        ].join('\n'),
    },
    {
        name: 'session-run-suite',
        usage: 'qar session-run-suite --suite <name> --role <role>',
        summary: "Run a whole suite on the running session's streamed browser.",
        details:
            'The session prints the step and result lines (the run --json format) on its ' +
            'stdout, which the GUI reads; this prints {"ok","bundleDir"}. The release run ' +
            'uses it for its baseline, so the baseline shows in the browser pane.',
    },
    {
        name: 'session-create-study',
        usage: 'qar session-create-study',
        summary: 'Submit a full study proposal. Prints {"studyId"}.',
    },
    {
        name: 'mail-inbox',
        usage: 'qar mail-inbox',
        summary: 'Print a fresh mail.tm address.',
    },
    {
        name: 'mail-wait',
        usage: 'qar mail-wait --address <addr>',
        summary: 'Wait for the invite email; print the signup URL.',
    },
    {
        name: 'totp',
        usage: 'qar totp (--secret <base32> | --role <role> [--env <env> | --pr <n>])',
        summary: 'Print the current 6-digit MFA code.',
        details:
            'With --secret, computes the code from a raw base32 seed. With --role, resolves ' +
            "the account's second factor from the settings files (--env defaults to qa).",
    },
    {
        name: 'invite',
        usage: 'qar invite (--role researcher|reviewer | --org <slug>) [--env <env> | --pr <n>] [--email <addr>] [--admin]',
        summary: 'Mint an invite via the QA API. Prints {"inviteUrl","email",…}.',
        details:
            'Returns the invite URL directly — no inbox, no waiting on email. The invited ' +
            'role is implied by the org. A generated address always starts with "qa" (the ' +
            'API refuses anything else). The signup SUITE still uses the real UI + email.',
    },
    {
        name: 'fix-account',
        usage: 'qar fix-account --role <role> [--env <env> | --pr <n>] [--password] [--key] [--yes]',
        summary: 'Reconcile a shared account with settings (password / results key).',
        details:
            'Pushes the password and/or the PUBLIC half of the stored results private key ' +
            'onto the account, fixing drift that would otherwise wrap results to a key we ' +
            "can't unwrap. Naming neither flag pushes both. Org memberships are never " +
            'touched. Prompts before writing unless --yes.',
    },
    {
        name: 'study-state',
        usage: 'qar study-state --study <id> [--env <env> | --pr <n>] [--status <s>] [--job-status <s>] [--result <file>] [--log <file>]',
        summary: "Set a study's status and/or attach results, without an enclave run.",
        details:
            'Reaching "results are back and awaiting review" normally needs a real run ' +
            "(minutes), and on a PR preview can't happen at all — there's no compute " +
            'backend. Files are sent as plaintext and encrypted server-side to the ' +
            'reviewing org, so that org needs a public key enrolled first (see ' +
            "fix-account). Artifacts attach to the study's LATEST job.",
    },
    {
        name: 'jira-comment',
        usage: 'qar jira-comment --issue <KEY> (--body-file <path.md> | --body <text>) [--images a.png,b.png] [--attach a.html,b.json] [--mention <accountId>]',
        summary: 'Post ONE Jira comment with screenshots embedded inline.',
        details:
            'Body is Markdown (headings, bold, lists, links). Use {{image:N}} to place an image ' +
            'inline, {expand:Title}…{expand} for a collapsed block, and {{mention}} (with ' +
            '--mention <accountId>) to @-mention someone so Jira notifies them. --attach uploads ' +
            'other files and appends an "Attachments:" line linking them. The last line is ' +
            'always "Posted by qa-review <version>" (git describe of the repo clone, which in the packaged app can be ahead of the bundled engine).',
    },
    {
        name: 'deployed-release',
        usage: 'qar deployed-release (--env <env> | --pr <n>)',
        summary: 'Print the management-app release an environment runs, from its /about page.',
        details:
            'Prints {"aboutUrl","label","kind":"commit|tag","ref","url","rows"}. "ref" is what ' +
            'to compare a PR merge commit against. Fails when the page has no "Release" row.',
    },
    {
        name: 'jira-delete-comment',
        usage: 'qar jira-delete-comment --issue <KEY> --ids <id1,id2>',
        summary: 'Delete Jira comments (404 = already gone = success).',
    },
    {
        name: 'jira-delete-attachment',
        usage: 'qar jira-delete-attachment --issue <KEY> --ids <id1,id2>',
        summary: "Delete attachments from a card, e.g. a deleted comment's leftover uploads.",
        details:
            'Deleting a comment does not delete the files it uploaded. Ids come from ' +
            'qar jira-attachments. An id that is not on --issue is reported and left alone, ' +
            "since Jira's delete endpoint would otherwise remove it from whatever card holds it.",
    },
    {
        name: 'jira-attachments',
        usage: 'qar jira-attachments --issue <KEY> [--download] [--dir <path>]',
        summary: "List a card's attachments; --download saves the text ones under .tmp/.",
        details:
            'jira_get_issue returns attachment metadata at best, never content. Text ' +
            'attachments (.md/.txt/.csv, or text/* mime) are saved; images are listed only.',
    },
    {
        name: 'jira-create-issue',
        usage: 'qar jira-create-issue --project <KEY> --summary <text> --body-file <path.md> [--type Bug] [--images a.png,b.png] [--link <PARENT>] [--link-type Relates] [--team <ID>]',
        summary:
            'Create a follow-up card with an ADF description, inline screenshots, and a link to its parent.',
        details:
            'Checks the issue type and link type exist before creating anything. The Team ' +
            "is --team, else the --link parent's; a project whose create screen requires " +
            'Team is refused up front when neither gives one. Body is Markdown with ' +
            '{{image:N}} placeholders, like jira-comment. Prints {"key","url"}.',
    },
    {
        name: 'verdict-posted',
        usage: 'qar verdict-posted --issue <KEY> --result <validated|rejected>',
        summary: 'Tell the GUI a verdict was posted, so it hides the Verdict button.',
        details: 'Call right after posting a verdict comment + transition to Jira.',
    },
    {
        name: 'followup-advice',
        usage: 'qar followup-advice --input <path.json>',
        summary: 'Recommend how to route validation FAILs: send back, one card, or multiple cards.',
        details:
            'Input is the results file from results-check (FAIL entries are used), or ' +
            '{"fails":[{"id","severity":"blocker|major|minor","area"}]}. Any blocker → ' +
            'send-back; ≤3 FAILs or one area → one-card; otherwise multiple-cards.',
    },
    {
        name: 'inventory-render',
        usage: 'qar inventory-render --input <path.json> [--output <path.html>]',
        summary: 'Render a validation requirement inventory as a self-contained HTML page.',
        details:
            'Input is {"card","target","lines":[{"id","title","kind":"check|absence|context","text",' +
            '"source":{"type":"card|comment|attachment|figma|observed","ref","url?","page?","frame?",' +
            '"category?"},"conflictWith?"}]}. Default output is the input path with .html. ' +
            'Prints {"output","summary"}.',
    },
    {
        name: 'results-check',
        usage: 'qar results-check --inventory <path.json> --results <path.json> [--env <env>]',
        summary: 'Gate a validation report: every inventory line has one evidenced result.',
        details:
            'Results are {"results":[{"id","result":"PASS|FAIL|CONFLICT|UNCLEAR|NOT TESTED",' +
            '"evidence","severity?","area?","approvedBy?","decision?"}]}. FAIL needs severity and area; ' +
            'NOT TESTED needs approvedBy; a line with source type "observed" can only be a FAIL. ' +
            'Fails listing every gap; prints {"ok","counts"} when clean.' +
            ' With --env production, a line flagged stagingOnly cannot be PASS or FAIL.',
    },
    {
        name: 'plan-lines',
        usage: 'qar plan-lines --input <plan.md> --tag <tag> [--output <path.json>] [--prs <prs.json>] [--security-from <plan.md>]',
        summary: 'Parse the test lines out of a regression plan for results-check.',
        details:
            'Sections must be Summary, Baseline, Changes, Security, Technical appendix in that ' +
            'order; Security may be absent (the public asset has none). Changes holds run ' +
            'groups ("### <n>. <Role> · <no study | study with …>") of lines "- <n>.<n> <title> ' +
            '— <steps> ([PR #<n>](<url>))"; Baseline and Security lines are "- [ID] <title> — ' +
            '<steps>". "(staging only)" at the end marks an active probe or bad input. With ' +
            'prs.json beside the input (or --prs), every PR needs a Changes line and every ' +
            'Changes line needs a PR in the release. --security-from adds the S- lines of a ' +
            'local plan. Default output is plan-lines.json beside the input.',
    },
    {
        name: 'plan-order',
        usage: 'qar plan-order --input <plan.md>',
        summary: "Sort a regression plan's Changes section into run order, in place.",
        details:
            'Groups the checks by role and study stage so one study moves through its ' +
            'lifecycle with the fewest sign-ins, writes the Next steps between groups, ' +
            'renumbers every line and links every PR. A line marked "(ends the study)" ' +
            'runs last or on a new study. Refuses, changing nothing, if Changes holds ' +
            'anything other than run groups, test lines and Next notes.',
    },
    {
        name: 'release-list',
        usage: 'qar release-list',
        summary: 'List management-app release tags, newest first.',
    },
    {
        name: 'release-prs',
        usage: 'qar release-prs --tag <tag>',
        summary:
            'Write the PR set of a release (from the tag compare) to .tmp/release/<tag>/prs.json.',
        details:
            'The set comes from compare/<previous>...<tag>, never from the release body alone: ' +
            'the body is generated and has missed a third of a release. notesMissing lists ' +
            'PRs the body omits. Each PR carries its Jira keys, files, and body.',
    },
    {
        name: 'results-render',
        usage: 'qar results-render --tag <tag> --env <env> --plan <plan-lines.json> --results <results.json> [--page-url <url>]',
        summary: "Render a release run's results as the markdown asset, with secrets redacted.",
        details:
            'Writes regression-results-<env>-<stamp>.md under .tmp/release/<tag>/ with no S- line ' +
            '(management-app is public), plus security-results-<env>.md (local only, never uploaded) ' +
            'when the run has S- results. Prints {"output","asset","securityOutput"}.',
    },
    {
        name: 'release-progress',
        usage: 'qar release-progress --tag <tag> --env <env> (--status | --start | --resume | --line <id> | --step setup|cleanup|report) [--note <text>]',
        summary: 'Tell the GUI what a release run is doing now (the progress panel reads it).',
        details:
            'Writes .tmp/release/<tag>/progress-<env>.json. --status writes nothing: it prints ' +
            '{"total","done","counts","remaining","loggedAt"} for an earlier run. --start begins a ' +
            'new run: it keeps the previous results-<env>.jsonl under a stamped name. --resume ' +
            'keeps the log, so the lines that have a result are skipped. --line names the plan ' +
            'line being tested; --step a step between lines. --note is a short sentence for the panel.',
    },
    {
        name: 'release-result',
        usage: 'qar release-result --tag <tag> --env <env> --id <id> --result PASS|FAIL|"NOT TESTED" --evidence <text> [--severity blocker|major|minor] [--area <area>] [--approved-by <name>]',
        summary: "Append one line's result to .tmp/release/<tag>/results-<env>.jsonl.",
        details:
            'Checks the entry with the results-check rules before it is written: a FAIL needs ' +
            '--severity and --area, a NOT TESTED needs --approved-by. A second result for a line ' +
            'replaces the first. Prints {"id","result","counts"}.',
    },
    {
        name: 'release-confluence',
        usage: 'qar release-confluence --tag <tag> --env <env> [--plan <run-plan-lines.json>] [--results <results.json>]',
        summary: "Publish a release run's results, with screenshots, as a private Confluence page.",
        details:
            'The page goes under the RELEASE_CONFLUENCE_FOLDER folder (config/settings.json): ' +
            'folder → <tag> → "<tag> <env> — <date> run". Each screenshot named in evidence ' +
            '(.tmp/release/<tag>/shots/) is attached and shown inline; the security results are ' +
            'on the page, collapsed. The Jira cards of the PRs with a FAIL get a link to the page. ' +
            'Prints {"url","title","images","linked","linkFailed"}.',
    },
    {
        name: 'release-baseline',
        usage: 'qar release-baseline --tag <tag> --env <env> [--wait <seconds>]',
        summary: "Print the release run's baseline result, waiting for it if asked.",
        details:
            "The GUI runs release-happy-path in the run session's browser and writes " +
            '.tmp/release/<tag>/baseline-<env>.json when it ends. Prints that summary with ' +
            '"done":true, or {"done":false} if it is still running after --wait seconds.',
    },
    {
        name: 'release-results',
        usage: 'qar release-results --tag <tag> --env <env> [--stopped-by <runner>]',
        summary: 'Write results-<env>.json from the run log, in run order.',
        details:
            'Refuses when a line has no result, unless --stopped-by names the runner who stopped ' +
            'the run: each such line is then NOT TESTED, approved by that runner.',
    },
    {
        name: 'release-status',
        usage: 'qar release-status --tag <tag>',
        summary: 'Report the assets on a release, upload rights, and the local plan/results files.',
    },
    {
        name: 'release-download',
        usage: 'qar release-download --tag <tag> [--asset testing-plan.md] [--remote-only] [--force]',
        summary: 'Download one release asset into .tmp/release/<tag>/ (the plan lands as plan.md).',
        details:
            'The asset lands in remote/ first. An existing plan.md that differs from the asset ' +
            '(beyond its local Security section) is not replaced unless --force. --remote-only ' +
            'leaves plan.md alone.',
    },
    {
        name: 'release-upload',
        usage: 'qar release-upload --tag <tag> --file <path> [--as <asset name>]',
        summary:
            'Upload a file under .tmp/release/<tag>/ as a release asset (only testing-plan.md is replaced; other assets are never overwritten).',
        details:
            '--as is testing-plan.md or regression-results-<env>-<YYYYMMDD-HHMM>.md. testing-plan.md ' +
            'is made only from .tmp/release/<tag>/plan.md, uploaded without its Security section; a ' +
            'results asset is only the file of the same name in .tmp/release/<tag>/. Any file that ' +
            'still holds security content (an S-<n> id, a Security heading) is refused, because ' +
            'management-app is public. ' +
            'Prints {"tag","asset","url","stripped"}.',
    },
    {
        name: 'release-saved',
        usage: 'qar release-saved --tag <tag> --asset <name> [--url <url>]',
        summary: 'Tell the GUI a release asset was uploaded (clears the unsaved badge).',
    },
    {
        name: 'release-summary',
        usage: 'qar release-summary --tag <tag> [--input <plan.md>]',
        summary:
            "Write the plan's Summary section into the release description, above the PR table.",
        details:
            'Inserts a <!-- regression-summary --> block before the "------" separator (or replaces the existing block). Nothing else in the description changes. --input must be under .tmp/release/<tag>/, and a Summary with security content is refused.',
    },
    {
        name: 'clock',
        usage: 'qar clock --file <path.json> (--mark <phase> | --report)',
        summary: 'Record validation phase times and print the durations for the report.',
        details:
            '--mark appends a timestamp named by the phase it ends (start, inventory, approved, ' +
            'tested, posted). --report prints "Total 1 h 12 min · inventory 14 min · …".',
    },
] as const satisfies readonly CommandHelp[]

export function commandNames(): string[] {
    return COMMANDS.map(c => c.name)
}

// `qar --help` — the command list. Kept short: per-command detail lives behind
// `qar <command> --help`.
export function topLevelHelp(): string {
    const width = Math.max(...COMMANDS.map(c => c.name.length))
    const lines = COMMANDS.map(c => `  ${c.name.padEnd(width)}  ${c.summary}`)
    return [
        'qar — the SafeInsights QA runner CLI.',
        '',
        'Usage: qar <command> [options]',
        '',
        'Commands:',
        ...lines,
        '',
        'Run `qar <command> --help` for the options of a single command.',
    ].join('\n')
}

// Widened back to CommandHelp: `as const` on COMMANDS keeps the names as literals
// (which is what CommandName needs), but it also drops `details` and `hiddenFlags`
// from the entries that omit them, so the union has no such properties to read.
const findCommand = (name: string): CommandHelp | undefined => COMMANDS.find(c => c.name === name)

// `qar <command> --help` — usage line plus any caveats worth knowing before running.
export function commandHelp(name: string): string | null {
    const command = findCommand(name)
    if (!command) return null
    const parts = [command.summary, '', `Usage: ${command.usage}`]
    if (command.details) parts.push('', command.details)
    return parts.join('\n')
}

const usageFlags = (command: CommandHelp): string[] => [
    ...new Set([...command.usage.matchAll(/--([a-z][a-z0-9-]*)/g)].map(m => m[1])),
]

// Every flag reaches its command as a key in a flat map, so a misspelt or misplaced
// one (`--studys`, `session-login --env staging`) used to be dropped without a word
// and the command ran without it. A command takes the flags its usage names, its
// hiddenFlags and the global --help; reading them from usage keeps one list, so a
// flag cannot work while --help leaves it out. `stray` is what parseArgs skipped as
// not a `--flag`: a second value (`--studies a b`) or a single-dash flag (`-e qa`),
// dropped just as silently. Returns null when nothing is wrong, and for an unknown
// command, which has its own message.
export function unknownFlagsMessage(
    name: string,
    given: string[],
    stray: string[] = []
): string | null {
    const command = findCommand(name)
    if (!command) return null
    const documented = usageFlags(command)
    const accepted = [...documented, ...(command.hiddenFlags ?? []), 'help']
    const unknown = given.filter(flag => !accepted.includes(flag))
    if (unknown.length === 0 && stray.length === 0) return null
    const takes = documented.length > 0 ? documented.map(flag => `--${flag}`).join(' ') : 'no flags'
    const problems: string[] = []
    if (unknown.length > 0) {
        const noun = unknown.length === 1 ? 'flag' : 'flags'
        problems.push(
            `Unknown ${noun} for qar ${name}: ${unknown.map(flag => `--${flag}`).join(' ')}`
        )
    }
    if (stray.length > 0) {
        const noun = stray.length === 1 ? 'argument' : 'arguments'
        problems.push(
            `Unexpected ${noun} for qar ${name}: ${stray.join(' ')} ` +
                '(each flag takes one value, and flags start with --)'
        )
    }
    return [
        ...problems,
        `It takes: ${takes}`,
        `Run \`qar ${name} --help\` for details. Nothing was run.`,
    ].join('\n')
}

export function unknownCommandMessage(subcommand: string | undefined): string {
    return (
        `Unknown command "${subcommand ?? ''}".\n\n` +
        `Commands: ${commandNames().join(' | ')}\n` +
        `Run \`qar --help\` for details.`
    )
}
