# Security policy

## Supported versions

Security fixes go into the newest release. Please update before reporting, and check whether the problem is still there.

| Version | Supported |
| --- | --- |
| 0.1.x (latest release) | Yes |
| Anything older | No |

## Reporting a vulnerability

**Do not open a public issue for a security problem.** Use GitHub's private reporting instead: on the repository's **Security** tab, choose **Report a vulnerability**. Include what you found, the steps to reproduce it, the version and platform, and what an attacker could do with it.

You can expect an acknowledgement within a week. We will keep you informed while it is fixed and credit you in the release notes, unless you would rather not be named.

## What counts

FormDepth runs on your own computer, so what matters most are the ways something outside it could get in:

- **The engine** binds to 127.0.0.1 (port 8294 from source) and asks every request that changes something for the window's key. Anything that makes it reachable from another computer, or lets a web page you visit call it, is a vulnerability.
- **Agents**: the MCP server (`./formdepth mcp`) and the command line (`./formdepth cli`) doing anything a command's description and its read-only mark do not allow.
- **The agent dock**: its terminal and agent tabs. A tab's key reaching anything but the MCP server, a key outliving its tab, or the window's own key reaching a program's environment or command line.
- **Files**: reading the engine's saved notes in a way that crashes the engine, exhausts memory or writes outside its data folder.
- **Provider keys**: a key for a language model provider reaching a log, a response, a child process's environment, or any address but its own provider's; a key kept in plain text; a key that fails to decrypt being treated as absent or overwritten. Keys are kept in the system keychain, or where there is none in an AES-GCM file readable only by you whose key is kept apart from it, and on Android with a key from the Android Keystore.
- **Android**: the app's engine provider answering an app signed with another key, or the app taking a shared file from anything but a `content:` address.

Bugs that need someone to already control your computer, or to run a modified build, are ordinary bugs: please open an issue for those.

## What FormDepth sends over the network

Nothing on its own. FormDepth has no account, no telemetry and no update check. A model you choose to download is fetched from its publisher at its pinned revision; the Assistant, once you turn it on, and Load Models in Preferences, Providers talk only to the provider you chose there, with its key. When an agent program in the dock is missing, the dock shows the line that installs it; FormDepth never runs that line. A program you start in a tab talks to its own service as it does anywhere. Any other request from FormDepth itself to an address but 127.0.0.1 is a vulnerability.
