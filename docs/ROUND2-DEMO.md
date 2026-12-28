# BriefReady · Round 2 demonstration

Team: Human AI. This is an engineering walkthrough, not a claim of personal contribution or a submission.

## Demo workflow

1. Open the GitHub Pages link or the Render deployment. On the latter, a user can select server analysis; local analysis works without an account or key.
2. Load the bakery sample. Verify the website, contact form and budget against the exact original words. The deadline "ASAP" needs clarification.
3. Review the missing form destination, page names and content responsibilities. Choose a client question, record a draft answer, and only apply responses the user has actually confirmed with the client.
4. Reanalyse with the confirmed clarifications. Compare the original message with the appended confirmed answers, not a silently rewritten source.
5. Load the clinic example. Check the two conflicting deadlines, privacy/staff access questions, and incomplete budget.
6. Paste an independent request: "We need a website with a contact form and online booking. Budget INR 35,000. No payment gateway. It should be fast." Payments should not be confirmed; "fast" needs measurable targets.
7. Review the deliverables, edit the draft, copy it or download it. No automatic client communication.

## Architecture for discussion

- Browser: responsive, local-first workspace, explicit source highlighting, human confirmation before revision, editable brief.
- Shared rules engine: deterministic classification, negation and uncertainty checks, exact UTF-16 source offsets, prioritized missing decisions.
- Server: same-origin API, validated input, bounded execution, no persistent storage.
- Optional model: only when configured and explicitly selected. Unverified suggestions must never become confirmed deliverables. No claim of a live model run until one has been tested.

## Development changes from Round 1

- A live rule-based path is used as the reliable no-key baseline instead of requiring a model for every request.
- Confirmed client replies can be reviewed and analysed without altering the original message.
- A server deployment option separates the transport layer from the analysis engine while preserving local operation.

## Potential Round 3 improvements (not implemented claims)

- Evaluate multilingual and domain-specific requests using a labeled dataset; report evidence precision, omissions and error types.
- Improve contradiction and scope-change handling, with an explicit diff and acceptance criteria approval.
- Add an opt-in collaborative brief history with access controls, revision audit logs and a deletion policy.

Always use the actual implementation and confirmed test results in the Round 2 PDF. The participant should review the implementation, explain their real contribution, and follow the event's AI disclosure rules.
