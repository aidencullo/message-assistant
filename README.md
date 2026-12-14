# Message Assistant

A local prototype for an assistant you can message to get things done. The first action is a blog-post draft with a separate approval step. There is no account setup, network connection, AI model, real messaging, or blog publishing in this prototype.

## Try it

1. Extract the ZIP. Open `index.html` in a regular browser window.
2. Click **Load sample message**, then **Send message**. Or type `Draft a blog post: Your title`, then put the body on the next line.
3. Read the exact preview. **Edit draft** prepares a replacement message. Send it to create a new preview. Older approvals then stop working.
4. **Approve this test post** saves the reviewed title and body to browser storage. **Open local test post** returns a link that only works in that browser at the same address. A draft isn't a published post.
5. Change **Simulate sender** to **Guest** to see the demo reject messages from an unapproved sender. This selector is a test control, not a login or a security boundary for production.

If your browser blocks local scripts or storage for files, run `python3 -m http.server 8765 --bind 127.0.0.1` from the extracted directory, then open `http://127.0.0.1:8765/`. Stop the server with Ctrl+C. Use the same address when reopening a test post. Refreshing the chat clears pending drafts. Test posts stay in browser storage until you clear that site's data. Use sample material or test text you are comfortable keeping on this device.

## Tests and next step

Run `node --test assistant.test.js` (Node 18 or newer, no packages). Tests cover the owner/private chat gate, stale or repeated approval, cancel, exact reviewed content, and a simulated storage failure.

The assistant logic is separate from the local chat and test publisher. A real messaging adapter should verify the provider request and check the sender's stable account ID and private chat ID before handing over text. If a Telegram username works for you, connect a Telegram bot first with test publishing still enabled. Only after testing that path, choose one real blog and whether exact approval should open a pull request or commit directly. Keep credentials on the server, limit them to the selected repo, and only return a live link after verifying deployment. No automatic transcription is connected; audio support can follow text.

## Telegram adapter (local test only)

`telegram-adapter.js` accepts a simulated Telegram webhook secret and update, validates both the actual sender ID and private chat ID, and produces Telegram response payloads. It sends no requests. The mock publisher still does not send any post online. Run `node --test` to check the assistant and adapter together. A live deployment still needs a transport that dispatches validated response payloads, durable storage for the pending draft and approval state, duplicate-update handling, and the user's worker and bot setup. Do not run the local in-memory implementation as a production webhook.
