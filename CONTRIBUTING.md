# Contributing to sol-holders

Thanks for looking. sol-holders is a Solana token holder reader, kept small on purpose, and it takes pull requests from anyone.

## The two-minute setup

```bash
git clone https://github.com/blixvip/sol-holders.git
cd sol-holders
npm test          # no install step: there are no dependencies
SOLANA_RPC_URL=<your rpc> node bin/cli.js <mint>
```

Node 22 or newer is the easiest. That is the whole toolchain.

## Picking something to do

1. Look at the [good first issues](https://github.com/blixvip/sol-holders/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22). Each one says which file to touch and where its test goes.
2. Comment "I'll take this" on the issue so two people do not do the same work. If nobody has answered in a day, start anyway.
3. Stuck, or have an idea that is not on the list? Ask in the Discord: **https://discord.gg/grokbot**. Running an idea past us first saves you writing something we cannot merge.

## What a pull request needs

- **A test.** New behaviour gets a case in `test/holders.test.js`. Tests run offline: fake the network, as the existing ones do.
- **No new dependencies.** Zero dependencies is the point of this library. If you think one is unavoidable, open an issue first.
- **No secrets.** Never put an RPC URL with a key in code, tests, or an issue. Errors and logs must not print one either.
- **Small and plain.** One change per pull request. Comments say why, not what.
- `npm test` passes.

## On GitLab

The same code is at https://gitlab.com/blix_vip/sol-holders, and a merge request there is as good as a pull request on GitHub.

- Fork it on GitLab, push a branch, open a merge request against `main`. The rules above are the same.
- The task list lives on GitHub. If your change closes an issue, paste the GitHub issue link in the merge request.
- A merged change lands in both places with you as the author of the commit.

## What you get

- Your name in the release notes of the version your change ships in.
- A say in where it goes next: the roadmap issue and the [Discord](https://discord.gg/grokbot) are where that is decided.

## Bugs

Open an issue with what you ran, what you expected and what happened. For anything that could expose a key or lose funds, do not open a public issue: message a maintainer in the Discord.

By contributing you agree that your work is released under the MIT license of this repository.
